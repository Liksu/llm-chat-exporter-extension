/**
 * claude.ai typed artifacts made with `create_from_type` (Dec 2026) and
 * Claude Sheets.
 *
 * Typed artifacts. `mcp__claude-artifacts__create_from_type` makes an
 * artifact from a type (Sheets, Whiteboard, a custom type…). Its result is
 * one JSON object, followed by the type's instructions:
 *
 *   {slug, title, url, content: {kept_in: 'claude_docs' | 'database' | 'files'},
 *    type: {slug}, workbook_node_id?, …}
 *
 * `slug` is the artifact's id; the chat shows a card for it where it was
 * made. The content is written by later calls; the chat has nothing else.
 *
 * Sheets. A sheet's cells live in the Claude Docs service ("workbook"
 * engine). The chat has the calls that wrote them:
 *
 *   mcp__Claude_Docs__update  {container:{id: <slug>}, engine:'workbook',
 *                              payload:{base, edits:[…]}}   result {rev}
 *   mcp__Claude_Docs__read    {…, payload:{kind:'readCells', range, sheet}}
 *                              result {value:{revision, sheet, range, rows}}
 *
 * Replaying the edits gives the cells Claude wrote (writeCells,
 * renameSheet, add/delete sheet, clear); formatting edits don't change
 * content. A later read overrides the cells it covers: it has formula
 * values and dates, and any edit people made on the page before it. Edits
 * made on the page after Claude's last read are not in the chat.
 */
(function () {
  const ns = (self.__exporter = self.__exporter || {});

  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const str = (v) => (typeof v === 'string' ? v.trim() : '');

  /** The first JSON object in a text (the rest may be other text). */
  const firstJsonObject = (text) => {
    if (typeof text !== 'string') return null;
    const start = text.indexOf('{');
    if (start < 0) return null;
    let depth = 0;
    let inStr = false;
    for (let i = start; i < text.length; i++) {
      const c = text[i];
      if (inStr) {
        if (c === '\\') i++;
        else if (c === '"') inStr = false;
      } else if (c === '"') inStr = true;
      else if (c === '{') depth++;
      else if (c === '}' && --depth === 0) {
        try {
          return JSON.parse(text.slice(start, i + 1));
        } catch (_) {
          return null;
        }
      }
    }
    return null;
  };
  const parseMaybe = (v) => {
    if (typeof v !== 'string') return v;
    try {
      return JSON.parse(v);
    } catch (_) {
      return null;
    }
  };

  /** `create_from_type` result → {id, title, url, keptIn, typeSlug} or null. */
  const typedCreated = (resultText) => {
    const o = firstJsonObject(resultText);
    if (!isObject(o) || !str(o.slug)) return null;
    return {
      id: str(o.slug),
      title: str(o.title),
      url: str(o.url),
      keptIn: isObject(o.content) ? str(o.content.kept_in) : '',
      typeSlug: isObject(o.type) ? str(o.type.slug) : '',
    };
  };

  // -- Cells ------------------------------------------------------------------

  const colIndex = (letters) => [...letters.toUpperCase()].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
  const colName = (i) => {
    let s = '';
    for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
    return s;
  };
  /** 'B3' → {r: 2, c: 1}. */
  const cellRef = (ref) => {
    const m = /^([A-Za-z]+)(\d+)$/.exec(str(ref));
    return m ? { r: Number(m[2]) - 1, c: colIndex(m[1]) } : null;
  };
  /** 'A1:F9' → {r0, c0, r1, c1}; a single cell works too. */
  const rangeRef = (range) => {
    const [a, b] = str(range).split(':');
    const p = cellRef(a);
    const q = b ? cellRef(b) : p;
    return p && q ? { r0: Math.min(p.r, q.r), c0: Math.min(p.c, q.c), r1: Math.max(p.r, q.r), c1: Math.max(p.c, q.c) } : null;
  };

  /** Edits that only change looks or layout, never what a cell holds. */
  const FORMAT_EDITS = new Set([
    'setTimeZone', 'formatCells', 'setCellTable', 'makeDropdown', 'setColumnWidths', 'setRowHeights',
    'fitColumns', 'fitRows', 'freezeRows', 'freezeColumns', 'mergeCells', 'unmergeCells', 'setNumberFormat',
    'conditionalFormat', 'setSheetColor', 'hideColumns', 'hideRows', 'showColumns', 'showRows',
  ]);

  const createSheets = () => {
    const books = new Map(); // id → {sheets: Map name → Map 'r,c' → cell, rev, skipped:Set, art}

    const book = (id) => {
      if (!books.has(id)) books.set(id, { sheets: new Map(), rev: 0, skipped: new Set(), art: null });
      return books.get(id);
    };
    const sheet = (b, name) => {
      const key = str(name) || 'Sheet1';
      if (!b.sheets.has(key)) b.sheets.set(key, new Map());
      return b.sheets.get(key);
    };
    const clear = (cells, rg) => {
      if (!rg) return;
      for (const k of [...cells.keys()]) {
        const [r, c] = k.split(',').map(Number);
        if (r >= rg.r0 && r <= rg.r1 && c >= rg.c0 && c <= rg.c1) cells.delete(k);
      }
    };

    const applyEdit = (b, e) => {
      if (!isObject(e)) return;
      const kind = str(e.kind);
      if (kind === 'writeCells') {
        const at = cellRef(e.topLeft) || { r: 0, c: 0 };
        const cells = sheet(b, e.sheet);
        (Array.isArray(e.rows) ? e.rows : []).forEach((row, i) => {
          (Array.isArray(row) ? row : []).forEach((v, j) => {
            const k = `${at.r + i},${at.c + j}`;
            if (v === null || v === undefined || v === '') cells.delete(k);
            else cells.set(k, v);
          });
        });
      } else if (kind === 'renameSheet') {
        const from = str(e.sheet);
        const to = str(e.name);
        if (!to || from === to) return;
        // Keep the sheet's place in the tab order.
        const entries = [...b.sheets.entries()];
        const at = entries.findIndex(([n]) => n === from);
        if (at < 0) b.sheets.set(to, new Map());
        else {
          entries[at] = [to, entries[at][1]];
          b.sheets = new Map(entries);
        }
      } else if (kind === 'addSheet' || kind === 'createSheet' || kind === 'insertSheet') {
        sheet(b, e.name || e.sheet);
      } else if (kind === 'deleteSheet' || kind === 'removeSheet') {
        b.sheets.delete(str(e.sheet || e.name));
      } else if (kind === 'clearCells' || kind === 'clearRange' || kind === 'clearContents') {
        const cells = sheet(b, e.sheet);
        for (const r of Array.isArray(e.ranges) ? e.ranges : [e.range]) clear(cells, rangeRef(r));
      } else if (kind && !FORMAT_EDITS.has(kind)) {
        b.skipped.add(kind);
      }
    };

    /** A readCells result: what the sheet held at that revision. */
    const applyRead = (b, value) => {
      if (!isObject(value) || !isObject(value.rows)) return;
      if (typeof value.revision === 'number' && value.revision < b.rev) return;
      const rg = rangeRef(value.range);
      if (!rg) return;
      const cells = sheet(b, value.sheet);
      clear(cells, rg);
      for (const [rowNo, row] of Object.entries(value.rows)) {
        const r = Number(rowNo) - 1;
        if (!Number.isInteger(r) || !Array.isArray(row)) continue;
        row.forEach((v, j) => {
          if (v !== null && v !== undefined && v !== '') cells.set(`${r},${rg.c0 + j}`, v);
        });
      }
    };

    /** What a reader sees in a cell. */
    const shown = (v) => {
      if (isObject(v)) {
        if (v.value !== undefined && v.value !== null) return shown(v.value);
        if (str(v.date)) return str(v.date);
        if (str(v.formula)) return str(v.formula);
        if (str(v.text)) return str(v.text);
        return '';
      }
      if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6);
      if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
      return typeof v === 'string' ? v : '';
    };
    /** What a CSV keeps: the formula when there is one (Excel recomputes it). */
    const kept = (v) => (isObject(v) && str(v.formula) ? str(v.formula) : shown(v));

    const grid = (cells, fn) => {
      let rows = 0;
      let cols = 0;
      for (const k of cells.keys()) {
        const [r, c] = k.split(',').map(Number);
        rows = Math.max(rows, r + 1);
        cols = Math.max(cols, c + 1);
      }
      return Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (__, c) => fn(cells.get(`${r},${c}`))));
    };

    const mdCell = (s) => String(s).replace(/\r?\n/g, '<br>').replace(/\|/g, '\\|');
    const toMarkdown = (b, title, url) => {
      const out = [`# ${title || 'Sheet'}`, ''];
      if (url) out.push(`_Claude Sheets: [open on claude.ai](${url})_`, '');
      for (const [name, cells] of b.sheets) {
        out.push(`## ${name}`, '');
        const g = grid(cells, shown);
        if (!g.length) {
          out.push('_(empty)_', '');
          continue;
        }
        const width = g[0].length;
        out.push(`| ${g[0].map(mdCell).join(' | ')} |`, `|${Array.from({ length: width }, () => '---').join('|')}|`);
        for (const row of g.slice(1)) out.push(`| ${row.map(mdCell).join(' | ')} |`);
        out.push('');
      }
      if (b.skipped.size) {
        out.push(`_Rebuilt from Claude's edits; some could not be replayed (${[...b.skipped].join(', ')}), so the sheet on claude.ai may differ._`, '');
      }
      return out.join('\n').trimEnd() + '\n';
    };
    const csvCell = (s) => (/[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
    const toCsv = (cells) => grid(cells, kept).map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';

    /**
     * Apply one Claude Docs call on a workbook. `info` is the typed-artifact
     * info from create_from_type (title, url), when the chat has it.
     * `makeArtifact(id)` makes an artifact, `dropArtifact(id)` removes one.
     * Returns the workbook's main artifact when this call gave it content
     * for the first time, else null.
     */
    const apply = (name, input, resultText, info, makeArtifact, dropArtifact) => {
      if (!isObject(input) || str(input.engine) !== 'workbook') return null;
      const container = isObject(input.container) ? input.container : {};
      const id = str(container.id);
      if (!id) return null;
      const b = book(id);
      const res = firstJsonObject(resultText);
      const short = ns.claudeTools.short(name);
      const payload = parseMaybe(input.payload);
      if (short === 'update') {
        if (isObject(res) && res.verdict && res.verdict !== 'allow') return null;
        for (const e of isObject(payload) && Array.isArray(payload.edits) ? payload.edits : []) applyEdit(b, e);
        const rev = isObject(res) ? (typeof res.rev === 'number' ? res.rev : isObject(res.data) ? res.data.revision : null) : null;
        if (typeof rev === 'number') b.rev = Math.max(b.rev, rev);
      } else if (short === 'read') {
        if (isObject(res)) applyRead(b, res.value);
      } else {
        return null;
      }
      if (![...b.sheets.values()].some((c) => c.size)) return null;
      const title = (info && info.title) || 'Sheet';
      const url = (info && info.url) || '';
      const made = !b.art;
      if (made) b.art = makeArtifact(`sheet:${id}`);
      b.art.title = title;
      b.art.url = b.art.url || url || undefined;
      b.art.language = 'markdown';
      b.art.fileName = `${ns.utils.sanitizeFilename(title)}.md`;
      b.art.content = toMarkdown(b, title, url);
      // One CSV per sheet next to it; refreshed as the sheet changes, and
      // dropped when its sheet is renamed or deleted.
      b.csv = b.csv || new Map();
      for (const [sheetName, a] of [...b.csv]) {
        if (!b.sheets.has(sheetName)) {
          dropArtifact(a.id);
          b.csv.delete(sheetName);
        }
      }
      for (const [sheetName, cells] of b.sheets) {
        if (!b.csv.has(sheetName)) b.csv.set(sheetName, makeArtifact(`sheet:${id}:${sheetName}`));
        const a = b.csv.get(sheetName);
        a.title = `${title} - ${sheetName}`;
        a.language = 'csv';
        a.mime = 'text/csv';
        a.fileName = `${ns.utils.sanitizeFilename(`${title} - ${sheetName}`)}.csv`;
        a.content = toCsv(cells);
      }
      return made ? b.art : null;
    };

    return { apply };
  };

  /** Claude Docs calls on a workbook (Claude Sheets). */
  const isSheetsCall = (name, input) =>
    ns.claudeTools.is(name, ['update', 'read'], ['Claude_Docs']) && isObject(input) && str(input.engine) === 'workbook';

  ns.claudeSheets = { typedCreated, createSheets, isSheetsCall, firstJsonObject };
})();
