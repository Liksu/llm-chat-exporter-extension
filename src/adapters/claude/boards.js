/**
 * claude.ai typed artifacts whose content lives in the artifact's own
 * database (create_from_type → content.kept_in "database", Dec 2026):
 * Claude Whiteboards, and any custom type that keeps its content there.
 *
 * The chat has the writes:
 *
 *   mcp__claude-artifacts__db_write  {slug, ops:[{op:'set'|'update'|'delete',
 *                                     path, data, ifVersion}]}
 *                                    result {results:[{version}|{error}…], slug, url}
 *   mcp__claude-artifacts__db_str_replace  {slug, path, field, old_str,
 *                                     new_str, replace_all}
 *
 * Replaying them gives the documents Claude wrote. A Whiteboard keeps
 * `board/meta` ({title, order}) and `elements/<id>` documents:
 *
 *   text       {text, size, x, y}
 *   container  {text, x, y, w, h}          a column / section
 *   shape      {text, kind, x, y, w, h}     a box
 *   arrow      {from, to, text?}
 *   image …    (a drawing; only its text, if any, is kept)
 *
 * The board becomes markdown in reading order: loose items, then each
 * container (top to bottom, left to right) with the items inside it, then
 * the arrows as "A → B". Any other type's documents are kept as JSON.
 * Changes people make on the page are not in the chat.
 */
(function () {
  const ns = (self.__exporter = self.__exporter || {});

  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const str = (v) => (typeof v === 'string' ? v.trim() : '');
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

  const createDatabases = () => {
    const dbs = new Map(); // slug → {docs: Map path → data, art, url}

    const applyOps = (db, ops, results) => {
      ops.forEach((o, i) => {
        if (!isObject(o)) return;
        const r = Array.isArray(results) ? results[i] : null;
        if (isObject(r) && (r.error || r.conflict)) return; // refused by the server
        const path = str(o.path);
        if (!path) return;
        const op = str(o.op);
        if (op === 'set') db.docs.set(path, clone(o.data));
        else if (op === 'update') {
          const old = db.docs.get(path);
          db.docs.set(path, isObject(old) && isObject(o.data) ? { ...old, ...clone(o.data) } : clone(o.data));
        } else if (op === 'delete') db.docs.delete(path);
      });
    };

    const strReplace = (db, input) => {
      const path = str(input.path);
      const doc = db.docs.get(path);
      const field = str(input.field);
      if (!isObject(doc) || !field || typeof doc[field] !== 'string' || typeof input.old_str !== 'string' || !input.old_str) return;
      const next = typeof input.new_str === 'string' ? input.new_str : '';
      doc[field] = input.replace_all === true ? doc[field].split(input.old_str).join(next) : doc[field].replace(input.old_str, () => next);
    };

    // -- Whiteboard ---------------------------------------------------------

    const isBoard = (db) => db.docs.has('board/meta') || [...db.docs.keys()].some((k) => /^elements\//.test(k));

    const textOf = (e) => str(e.text) || str(e.label) || str(e.title) || str(e.alt) || str(e.caption);
    const BULLET_RE = /^[-*•]\s+/;
    const linesOf = (e) => (textOf(e) || (str(e.type) === 'image' ? '_(drawing)_' : '')).split('\n').map((l) => l.trim()).filter(Boolean);
    /** A text element that is itself a bulleted list ("- a\n- b"). */
    const isList = (lines) => lines.length > 0 && lines.every((l) => BULLET_RE.test(l));
    /**
     * Items of one container as a markdown list: a box is an item; a
     * bulleted text right after it becomes its sub-items.
     */
    const listOf = (els) => {
      const out = [];
      let lastBox = false;
      for (const e of els) {
        const lines = linesOf(e);
        if (!lines.length) continue;
        if (isList(lines)) {
          const pad = lastBox ? '  ' : '';
          out.push(...lines.map((l) => `${pad}- ${l.replace(BULLET_RE, '')}`));
        } else {
          out.push(`- ${lines[0]}`, ...lines.slice(1).map((l) => `  ${l}`));
          lastBox = true;
        }
      }
      return out;
    };
    const readingOrder = (a, b) => num(a.data.y) - num(b.data.y) || num(a.data.x) - num(b.data.x);

    const boardMarkdown = (db, title, url) => {
      const meta = isObject(db.docs.get('board/meta')) ? db.docs.get('board/meta') : {};
      const els = [...db.docs]
        .filter(([k, v]) => /^elements\//.test(k) && isObject(v))
        .map(([k, data]) => ({ id: k.slice('elements/'.length), data }));
      const byId = new Map(els.map((e) => [e.id, e]));
      const containers = els.filter((e) => /^(container|section|frame|group)$/.test(str(e.data.type))).sort(readingOrder);
      const arrows = els.filter((e) => /^(arrow|line|connector)$/.test(str(e.data.type)));
      const items = els.filter((e) => !containers.includes(e) && !arrows.includes(e));

      const inside = (e, c) => {
        const cx = num(e.data.x) + num(e.data.w) / 2;
        const cy = num(e.data.y) + num(e.data.h) / 2;
        const d = c.data;
        return cx >= num(d.x) && cx <= num(d.x) + num(d.w) && cy >= num(d.y) && cy <= num(d.y) + num(d.h);
      };
      const area = (c) => num(c.data.w) * num(c.data.h);
      const home = new Map(); // item id → container id (the smallest that holds it)
      for (const e of items) {
        const c = containers.filter((k) => inside(e, k)).sort((a, b) => area(a) - area(b))[0];
        if (c) home.set(e.id, c.id);
      }

      const out = [`# ${str(meta.title) || title || 'Whiteboard'}`, ''];
      if (url) out.push(`_Claude Whiteboard: [open on claude.ai](${url})_`, '');
      // Loose items: titles and boxes in bold, bulleted texts as lists.
      for (const e of items.filter((x) => !home.has(x.id)).sort(readingOrder)) {
        const lines = linesOf(e.data);
        if (!lines.length) continue;
        if (isList(lines)) out.push(...lines.map((l) => `- ${l.replace(BULLET_RE, '')}`), '');
        else if (str(e.data.size) === 'title' || str(e.data.type) === 'shape') out.push(`**${lines.join(' ')}**`, '');
        else out.push(lines.join('\n'), '');
      }
      for (const c of containers) {
        out.push(`## ${textOf(c.data).replace(/\s+/g, ' ') || 'Section'}`, '');
        const kids = listOf(items.filter((x) => home.get(x.id) === c.id).sort(readingOrder).map((x) => x.data));
        if (kids.length) out.push(...kids, '');
      }
      const name = (id) => {
        const e = byId.get(str(id));
        return e ? textOf(e.data).replace(/\s+/g, ' ') || str(id) : str(id);
      };
      const links = arrows
        .filter((a) => str(a.data.from) && str(a.data.to))
        .map((a) => `- ${name(a.data.from)} → ${name(a.data.to)}${textOf(a.data) ? ` (${textOf(a.data)})` : ''}`);
      if (links.length) out.push('## Connections', '', ...links, '');
      return out.join('\n').trimEnd() + '\n';
    };

    /**
     * Apply one db_write / db_str_replace call. `info` is the
     * create_from_type info for the artifact (title, url), if the chat has
     * it. Returns the artifact when this call gave it content for the first
     * time, else null.
     */
    const apply = (name, input, resultText, info, makeArtifact) => {
      if (!isObject(input)) return null;
      const res = ns.claudeSheets.firstJsonObject(resultText);
      const slug = str(input.slug) || (isObject(res) ? str(res.slug) : '');
      if (!slug) return null;
      if (!dbs.has(slug)) dbs.set(slug, { docs: new Map(), art: null, url: '' });
      const db = dbs.get(slug);
      const short = ns.claudeTools.short(name);
      if (short === 'db_write') {
        if (!isObject(res) || !Array.isArray(input.ops)) return null; // not applied
        applyOps(db, input.ops, res.results);
        if (str(res.url)) db.url = str(res.url);
      } else if (short === 'db_str_replace') {
        if (isObject(res) && res.error) return null;
        strReplace(db, input);
      } else {
        return null;
      }
      if (!db.docs.size) return null;
      const title = (info && info.title) || (isObject(db.docs.get('board/meta')) && str(db.docs.get('board/meta').title)) || 'Artifact';
      const url = (info && info.url) || db.url;
      const made = !db.art;
      if (made) db.art = makeArtifact(`db:${slug}`);
      db.art.title = title;
      if (url && !db.art.url) db.art.url = url;
      if (isBoard(db)) {
        db.art.language = 'markdown';
        db.art.fileName = `${ns.utils.sanitizeFilename(title)}.md`;
        db.art.content = boardMarkdown(db, title, url);
      } else {
        db.art.language = 'json';
        db.art.fileName = `${ns.utils.sanitizeFilename(title)}.json`;
        db.art.content = JSON.stringify(Object.fromEntries(db.docs), null, 2) + '\n';
      }
      return made ? db.art : null;
    };

    return { apply };
  };

  const isDbCall = (name) => ns.claudeTools.is(name, ['db_write', 'db_str_replace'], ['claude-artifacts', 'artifacts']);

  ns.claudeBoards = { createDatabases, isDbCall };
})();
