/**
 * ChatGPT generative UI -- layout components (the vocabulary mirrors
 * OpenAI's ChatKit widgets):
 *
 *   <box gap={2}> <row> <col> <grid columns={2}> <grid-item> <card> <text>
 *   <label> <form> <list> …   containers: their content stays, de-indented
 *                             so it isn't read as a code block; a grid → a
 *                             list (one item per tile)
 *   <caption> <badge> <title> inline formatting (_…_, _(…)_, **…**)
 *   <icon name="…"/>          arrow icons stay as ↓ → (the edges of the
 *                             little flow diagrams the model draws); other
 *                             icons are decoration
 *   <divider/>                a rule
 *   <image src alt/>          the picture
 *   <WritingBlock>…</…>       a draft to copy and send as is (a card with a
 *                             copy button) → a ```text block
 */
(function () {
  const ns = (self.__exporter = self.__exporter || {});
  const g = (ns.chatgptGenui = ns.chatgptGenui || {});
  const { register } = g.registry;
  const { linkText } = g.util;

  register(
    ['box', 'row', 'col', 'grid-item', 'card', 'text', 'markdown', 'list', 'list-item', 'list-view', 'list-view-item', 'label', 'form'],
    { kind: 'block' }
  );
  register('grid', { kind: 'block', list: true });

  register('caption', { kind: 'wrap', wrap: (s) => `_${s}_` });
  register('badge', { kind: 'wrap', wrap: (s) => `_(${s})_` });
  register('title', { kind: 'wrap', wrap: (s) => `**${s}**` });

  // <table><table-row><table-cell>…</table-cell>…</table-row>…</table>
  // (Dec 2026: a stops table with a photo, a description with a link, the
  // time) → a markdown table, its first row the header. A cell's lines
  // (title, text, link) are joined with <br>, as for Claude's sheets; its
  // pictures and links stay in it. Cells and rows travel up to their
  // container between private markers.
  const CELL = '\u0001';
  const ROW = '\u0002';
  const cellText = (s) =>
    s
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .join('<br>')
      .replace(/\\?\|/g, '\\|');
  const between = (s, mark) => {
    const parts = s.split(mark);
    return parts.filter((_, i) => i % 2 === 1);
  };
  register(['table-cell', 'TableCell'], {
    kind: 'collect',
    render: (a, inner, ctx) => {
      const text = cellText(inner.replace(/[\u0001\u0002]/g, ''));
      return ctx.parent('table-row') || ctx.parent('TableRow') ? `${CELL}${text}${CELL}` : text;
    },
  });
  register(['table-row', 'TableRow'], {
    kind: 'collect',
    render: (a, inner, ctx) => {
      const cells = between(inner, CELL);
      if (ctx.parent('table') || ctx.parent('Table')) return `${ROW}${cells.join(CELL)}${ROW}`;
      return cells.filter(Boolean).join(' — ');
    },
  });
  register(['table', 'Table'], {
    kind: 'collect',
    render: (a, inner) => {
      const rows = between(inner, ROW).map((r) => r.split(CELL));
      if (!rows.length) return '';
      const width = Math.max(...rows.map((r) => r.length));
      const line = (r) => `| ${[...r, ...Array(width - r.length).fill('')].join(' | ')} |`.replace(/ {2,}\|/g, ' |');
      const [head, ...body] = rows;
      return `\n\n${[line(head), `|${'---|'.repeat(width)}`, ...body.map(line)].join('\n')}\n\n`;
    },
  });

  register(['spacer', 'Spacer'], { kind: 'drop' });
  register('WritingBlock', { kind: 'draft' });

  const ARROWS = { 'arrow-down': '↓', 'arrow-up': '↑', 'arrow-right': '→', 'arrow-left': '←' };
  register(['icon', 'Icon'], { kind: 'leaf', render: (a) => ARROWS[a.name] || '' });
  register(['divider', 'Divider'], { kind: 'leaf', render: () => '\n\n---\n\n' });
  register(['image', 'Image'], {
    kind: 'leaf',
    render: (a) => (typeof a.src === 'string' && a.src ? `![${linkText(a.alt || '')}](${a.src})` : ''),
  });
})();
