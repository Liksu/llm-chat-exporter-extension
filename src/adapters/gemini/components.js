/**
 * Gemini's UI components in reply text (seen 2026-11). Gemini writes some
 * reply elements as JSX-like tags on lines of their own, between ordinary
 * markdown, and the page draws them as boxes, suggestion chips and charts:
 *
 *   <Callout title="Wiring Tip" type="warning">      → a quote:
 *   Set the programmer to **3.3V** first.               > ⚠️ **Wiring Tip**
 *   </Callout>                                          >
 *                                                       > Set the programmer…
 *
 *   <ElicitationsGroup message="Need more help?">    → the follow-ups it
 *     <Elicitation label="Identify the IC" query="…"/>  suggests (labels as
 *   </ElicitationsGroup>                                the chips show them):
 *                                                       💬 _Need more help?_
 *                                                       - Identify the IC
 *
 *   <TemplateWidget header_title="Revenue" templateName="bar_chart">
 *   ```json                                          → 📊 _Chart (bar_chart):
 *   {"unit": "$", "data": [{"label": "North",           Revenue_ and a table
 *     "value": 48480}]}                                 of its data
 *   ```
 *   </TemplateWidget>
 *
 * Pictures (seen 2026-12) are `<Image …/>` tags, on a line of their own or
 * inside a table cell. The src says where the picture is:
 *
 *   src="image_agent_tag_<N>"               a web photo; the reply's data maps
 *                                           the tag to the photo and its page
 *                                           (ctx.images)  → [![alt](photo)](page)
 *                                           and, on its own line, the caption
 *                                           with the source site
 *   src="image_generation_content/<N>"      a generated picture: it is already
 *                                           an image block of the turn → dropped
 *   src="https://…" or "[https://…](…)"     a picture by URL → ![alt](url)
 *
 * A tag that can't be resolved keeps its caption as text (🖼️ _caption_).
 *
 * Tags inside code blocks are text (a reply can show JSX code). A tag we
 * don't know, or a block that never closes, stays as it is, so the export
 * audit reports it as new markup instead of it being lost.
 */
(function () {
  const ns = (self.__exporter = self.__exporter || {});

  const OPEN_TAG_RE = /^\s*<([A-Z][A-Za-z]*)((?:\s+[A-Za-z_][\w-]*\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>\s*$/;
  const ATTR_RE = /([A-Za-z_][\w-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  const ENTITIES = { quot: '"', apos: "'", '#39': "'", amp: '&', lt: '<', gt: '>' };

  const decode = (s) => s.replace(/&(quot|apos|#39|amp|lt|gt);/g, (m, e) => ENTITIES[e]);

  /** `<Name …>` / `<Name …/>` alone on a line → {name, attrs, selfClosing}, else null. */
  const openTag = (line) => {
    const m = OPEN_TAG_RE.exec(line);
    if (!m) return null;
    const attrs = {};
    for (const a of m[2].matchAll(ATTR_RE)) attrs[a[1]] = decode(a[2] ?? a[3]);
    return { name: m[1], attrs, selfClosing: m[3] === '/' };
  };

  const closeTag = (line, name) => new RegExp(`^\\s*</${name}>\\s*$`).test(line);

  /** Fence marker (``` / ~~~ run) opening a code block on this line, else null. */
  const fenceOpen = (line) => {
    const m = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    return m ? m[1] : null;
  };
  const fenceCloses = (line, marker) =>
    new RegExp(`^ {0,3}${marker[0] === '`' ? '`' : '~'}{${marker.length},}\\s*$`).test(line);

  const oneLine = (s) => String(s).replace(/\s+/g, ' ').trim();

  /** Markdown text as a quote: `> ` on every line, a bare `>` on blank ones. */
  const quoteLines = (text) =>
    text
      .split('\n')
      .map((l) => (l.trim() ? `> ${l}` : '>'))
      .join('\n');

  /** Blank lines off both ends of a block's body. */
  const trimBlank = (lines) => {
    let a = 0;
    let b = lines.length;
    while (a < b && !lines[a].trim()) a++;
    while (b > a && !lines[b - 1].trim()) b--;
    return lines.slice(a, b);
  };

  const CALLOUT_ICONS = {
    warning: '⚠️',
    caution: '⚠️',
    danger: '⛔',
    error: '⛔',
    tip: '💡',
    note: '📝',
    success: '✅',
    info: 'ℹ️',
  };

  const callout = (attrs, body) => {
    const icon = CALLOUT_ICONS[String(attrs.type || '').toLowerCase()] || 'ℹ️';
    const title = attrs.title ? ` **${oneLine(attrs.title)}**` : '';
    const text = trimBlank(body).join('\n');
    return quoteLines(text ? `${icon}${title}\n\n${text}` : `${icon}${title}`);
  };

  const elicitations = (attrs, items) => {
    const labels = items.map((t) => oneLine(t.attrs.label || t.attrs.query || '')).filter(Boolean);
    const lines = [];
    if (attrs.message) lines.push(`💬 _${oneLine(attrs.message)}_`, '');
    lines.push(...labels.map((l) => `- ${l}`));
    return lines.join('\n').trim();
  };

  /**
   * A chart → its data as a table, like the ChatGPT adapter's charts: one
   * row per data point, a column per field, values with the unit ($ before,
   * others after). Without parsable data the JSON stays under the caption.
   */
  const chart = (attrs, body) => {
    const raw = trimBlank(body).join('\n');
    const json = /^(`{3,}|~{3,})[^\n]*\n([\s\S]*?)\n\1\s*$/.exec(raw);
    let spec = null;
    try {
      spec = JSON.parse(json ? json[2] : raw);
    } catch (_) {
      /* keep the body as it is */
    }
    const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
    const title = attrs.header_title || (isObject(spec) && (spec.title || (isObject(spec.labels) && spec.labels.title))) || '';
    const kind = attrs.templateName ? ` (${attrs.templateName})` : '';
    const caption = `📊 _Chart${kind}${title ? `: ${oneLine(title)}` : ''}_`;
    const data = isObject(spec) && Array.isArray(spec.data) ? spec.data.filter(isObject) : [];
    if (!data.length) return raw ? `${caption}\n\n${raw}` : caption;

    const keys = [...new Set(data.flatMap(Object.keys))].filter((k) => data.some((d) => !isObject(d[k])));
    if (keys.includes('label')) keys.unshift(...keys.splice(keys.indexOf('label'), 1));
    const unit = typeof spec.unit === 'string' ? spec.unit : '';
    const withUnit = (v) => {
      if (typeof v !== 'number' || !unit) return v;
      if (/^\p{Sc}$/u.test(unit)) return `${unit}${v}`;
      return unit === '%' ? `${v}%` : `${v} ${unit}`;
    };
    const cell = (v) => (v == null ? '' : oneLine(String(v)).replace(/\|/g, '\\|'));
    const rows = data.map((d) => keys.map((k) => cell(k === 'label' ? d[k] : withUnit(d[k]))));
    return [
      caption,
      '',
      `| ${keys.map(cell).join(' | ')} |`,
      `|${keys.map(() => '---').join('|')}|`,
      ...rows.map((r) => `| ${r.join(' | ')} |`),
    ].join('\n');
  };

  // ---- <Image …/> ------------------------------------------------------- //

  const IMAGE_TAG_RE = /<Image((?:\s+[A-Za-z_][\w-]*\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*\/?>/g;
  const IMAGE_LINE_RE = new RegExp(`^\\s*${IMAGE_TAG_RE.source}\\s*$`);
  const AGENT_TAG_RE =/(?:^|\/)(image_agent_tag_\d+)$/;
  const GENERATED_RE = /(?:^|\/)image_generation_content\/\d+$/;

  const imageAttrs = (s) => {
    const attrs = {};
    for (const a of s.matchAll(ATTR_RE)) attrs[a[1]] = decode(a[2] ?? a[3]);
    return attrs;
  };

  /** The src as a plain string: a markdown link `[url](url)` around it unwrapped. */
  const plainSrc = (src) => {
    const s = String(src || '').trim();
    const link = /^\[([^\]]*)\]\(([^)\s]+)\)$/.exec(s);
    return link ? link[2] : s;
  };

  // Alt text and captions go inside [] and may sit in a table cell.
  const inlineText = (s) => oneLine(s).replace(/([[\]|])/g, '\\$1');

  /**
   * One <Image> tag → markdown. `alone`: the tag is the whole line, so a
   * caption line may follow; in a table cell the picture stays one line.
   * Returns null for a tag to drop (generated pictures).
   */
  const image = (attrs, ctx, alone) => {
    const src = plainSrc(attrs.src);
    const label = attrs.caption || attrs.alt || '';
    const alt = inlineText(attrs.alt || attrs.caption || 'image');
    const withCaption = (md, site, page) => {
      if (!alone || !label) return md;
      const source = site ? (page ? ` — [${inlineText(site)}](${page})` : ` — ${inlineText(site)}`) : '';
      return `${md}\n_${inlineText(label)}${source}_`;
    };
    if (GENERATED_RE.test(src)) return null;
    const tag = AGENT_TAG_RE.exec(src);
    const web = tag && ctx.images && ctx.images.get(tag[1]);
    if (web) {
      const pic = `![${alt}](${web.url})`;
      return withCaption(web.page ? `[${pic}](${web.page})` : pic, web.site, web.page);
    }
    if (!tag && /^https?:\/\/\S+$/.test(src)) return withCaption(`![${alt}](${src})`);
    return label ? `🖼️ _${inlineText(label)}_` : '🖼️';
  };

  /** Every <Image> tag on a (non-code) line replaced; null = the line held only dropped tags. */
  const renderImages = (line, ctx) => {
    if (!line.includes('<Image')) return line;
    const alone = IMAGE_LINE_RE.test(line);
    let dropped = false;
    const out = line.replace(IMAGE_TAG_RE, (m, attrs) => {
      const md = image(imageAttrs(attrs), ctx, alone);
      if (md === null) {
        dropped = true;
        return '';
      }
      return md;
    });
    return dropped && !out.trim() ? null : out;
  };

  // ---- cards (card_content/<N>) ----------------------------------------- //

  const cellText = (v) => (v == null ? '' : oneLine(String(v)).replace(/\|/g, '\\|'));
  const joinParts = (...parts) => parts.filter((p) => p && String(p).trim()).join(' ');
  const amount = (o) => (o && typeof o === 'object' ? joinParts(o.chance, o.type) : cellText(o));
  const windText = (o) => (o && typeof o === 'object' ? joinParts(o.speed, o.from_direction) : cellText(o));

  /** `s` with the brackets still open at its end closed; null when it ends inside a string. */
  const closeBrackets = (s) => {
    const open = [];
    let inString = false;
    let escaped = false;
    for (const ch of s) {
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inString = false;
      } else if (ch === '"') inString = true;
      else if (ch === '{') open.push('}');
      else if (ch === '[') open.push(']');
      else if (ch === '}' || ch === ']') open.pop();
    }
    return inString ? null : s + open.reverse().join('');
  };

  /**
   * JSON.parse, also for card JSON Gemini cut short (seen: 20000 chars
   * ending in "{..."): what is there up to the last whole object or array.
   * undefined when nothing parses.
   */
  const parseCutJson = (s) => {
    try {
      return JSON.parse(s);
    } catch (_) {
      /* cut short? */
    }
    let end = s.length;
    for (let tries = 0; tries < 200; tries++) {
      end = Math.max(s.lastIndexOf('}', end - 1), s.lastIndexOf(']', end - 1));
      if (end < 0) return undefined;
      const closed = closeBrackets(s.slice(0, end + 1));
      if (closed === null) continue;
      try {
        return JSON.parse(closed);
      } catch (_) {
        /* an earlier cut */
      }
    }
    return undefined;
  };

  /**
   * Google Weather card (seen 2026-12): current conditions and a daily
   * forecast (the hourly strip is left out: dozens of rows).
   */
  const weatherCard = (spec) => {
    const cur = spec.current_conditions || {};
    const now = cur.current_weather_conditions || {};
    const place = cur.forecast_location || (spec.daily_forecasts || {}).forecast_location || '';
    const sourceTitle = cur.source_title || 'Google Weather';
    const source = cur.source_url ? `[${sourceTitle}](${cur.source_url})` : sourceTitle;
    const out = [`🌤️ **Weather${place ? `: ${oneLine(place)}` : ''}** — ${source}`];
    const nowParts = [
      [now.temperature, now.condition].filter((p) => p && String(p).trim()).join(', '),
      now.wind && `wind ${windText(now.wind)}`,
      now.humidity && `humidity ${now.humidity}`,
      now.precipitation && `precipitation ${amount(now.precipitation)}`,
    ].filter((p) => p && String(p).trim());
    if (nowParts.length) out.push('', `Now: ${nowParts.join(' · ')}`);
    const days = ((spec.daily_forecasts || {}).daily_weather_forecasts || []).filter((d) => d && typeof d === 'object');
    if (days.length) {
      out.push(
        '',
        '| Day | Conditions | High | Low | Precipitation | Wind |',
        '|---|---|---|---|---|---|',
        ...days.map((d) =>
          `| ${[d.forecast_day, d.day_time_condition, d.high_temperature, d.low_temperature, amount(d.day_time_precipitation), windText(d.wind)]
            .map(cellText).join(' | ')} |`),
      );
    }
    return out.join('\n');
  };

  /**
   * A card the reply shows at a `card_content/<N>` placeholder, from its
   * JSON. A card of a kind we don't know keeps its data as JSON, so it
   * isn't lost; '' when there is nothing to show.
   */
  const card = (json) => {
    const spec = parseCutJson(String(json || ''));
    if (spec === undefined) {
      return String(json || '').trim() ? `🗂️ _Card_\n\n\`\`\`\n${String(json).trim()}\n\`\`\`` : '';
    }
    if (!spec || typeof spec !== 'object') return '';
    if (spec.current_conditions || spec.daily_forecasts) return weatherCard(spec);
    return `🗂️ _Card_\n\n\`\`\`json\n${JSON.stringify(spec, null, 2)}\n\`\`\``;
  };

  /** Lines with their <Image> tags rendered, except inside code blocks. */
  const imagesOutsideCode = (lines, ctx) => {
    const out = [];
    let fence = null;
    for (const line of lines) {
      if (fence) {
        if (fenceCloses(line, fence)) fence = null;
        out.push(line);
        continue;
      }
      fence = fenceOpen(line);
      const rendered = fence ? line : renderImages(line, ctx);
      if (rendered !== null) out.push(rendered);
    }
    return out;
  };

  /**
   * Blocks: how each component's body ends and what it becomes.
   *   end(line) → true on the line that closes the block (consumed)
   *   take(line) → false on a line that can't be inside it: the block ends
   *               before that line (Gemini sometimes doesn't close a group)
   */
  const BLOCKS = {
    Callout: { render: callout },
    TemplateWidget: { render: chart },
    ElicitationsGroup: {
      // Seen: a group "closed" by a second bare `<ElicitationsGroup>`.
      end: (line) => closeTag(line, 'ElicitationsGroup') || /^\s*<ElicitationsGroup>\s*$/.test(line),
      take: (line) => !line.trim() || (openTag(line) || {}).name === 'Elicitation',
      render: (attrs, body) => elicitations(attrs, body.map(openTag).filter((t) => t && t.name === 'Elicitation')),
      unclosedOk: true,
    },
  };

  /**
   * The body lines of the block opened at lines[start], and where the text
   * resumes; null when the block never closes (and may not stay open).
   */
  const readBlock = (lines, start, name, spec) => {
    const end = spec.end || ((line) => closeTag(line, name));
    const body = [];
    let fence = null;
    for (let i = start + 1; i < lines.length; i++) {
      const line = lines[i];
      if (fence) {
        if (fenceCloses(line, fence)) fence = null;
        body.push(line);
        continue;
      }
      if (end(line)) return { body, next: i + 1 };
      if (spec.take && !spec.take(line)) return spec.unclosedOk ? { body, next: i } : null;
      fence = fenceOpen(line);
      body.push(line);
    }
    return spec.unclosedOk ? { body, next: lines.length } : null;
  };

  /**
   * Reply markdown with the components above turned into markdown.
   * ctx.images: Map of image_agent_tag_<N> → {url, page, site} (normalize.js).
   */
  const render = (text, ctx = {}) => {
    const src = String(text || '');
    if (!/^\s*<[A-Z]/m.test(src) && !src.includes('<Image')) return src;
    const lines = src.split('\n');
    const out = [];
    let fence = null;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (fence) {
        if (fenceCloses(line, fence)) fence = null;
        out.push(line);
        continue;
      }
      const tag = openTag(line);
      const spec = tag && !tag.selfClosing && BLOCKS[tag.name];
      const block = spec && readBlock(lines, i, tag.name, spec);
      if (!block) {
        fence = fenceOpen(line);
        const rendered = fence ? line : renderImages(line, ctx);
        if (rendered !== null) out.push(rendered);
        continue;
      }
      // Its own paragraph: a blank line before and after.
      if (out.length && out[out.length - 1].trim()) out.push('');
      out.push(spec.render(tag.attrs, imagesOutsideCode(block.body, ctx)));
      if (block.next < lines.length && lines[block.next].trim()) out.push('');
      i = block.next - 1;
    }
    return out.join('\n');
  };

  ns.geminiComponents = { render, card };
})();
