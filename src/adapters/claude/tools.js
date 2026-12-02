/**
 * claude.ai tool names, old and new.
 *
 * claude.ai has spelled the same tool three ways over time:
 *
 *   show_widget                    bare
 *   visualize:show_widget          `server:tool` (until Nov 2026)
 *   mcp__visualize__show_widget    `mcp__server__tool` (Dec 2026)
 *
 * Old chats keep the spelling they were written with, so the adapter has to
 * recognize every one of them (see CLAUDE.md). split() takes a name apart;
 * is() matches one tool:
 *
 *   is(name, 'show_widget')                     any spelling, any server
 *   is(name, 'update', ['Claude_Docs'])         only that server's `update`
 *   is(name, 'weather_fetch', ['', 'widgets'])  bare, or the widgets server
 *
 * Give `servers` for generic names (update, batch, weather_fetch…): a
 * connector the user added may have a tool with the same short name. The
 * sandbox's own tools (view, Write, Edit, create_file, Artifact…) are not
 * namespaced at all and are still compared by their exact name.
 */
(function () {
  const ns = (self.__exporter = self.__exporter || {});

  const MCP_RE = /^mcp__(.+?)__(.+)$/;
  const COLON_RE = /^([^:\s]+):(.+)$/;

  /** 'mcp__visualize__show_widget' → { server: 'visualize', short: 'show_widget' }. */
  const split = (name) => {
    const s = typeof name === 'string' ? name : '';
    const m = MCP_RE.exec(s) || COLON_RE.exec(s);
    return m ? { server: m[1], short: m[2] } : { server: '', short: s };
  };

  const short = (name) => split(name).short;

  /**
   * @param {string} name             the tool name as the API gives it
   * @param {string|string[]} shorts  short name(s) to match
   * @param {string[]} [servers]      allowed servers ('' = bare name); any when omitted
   */
  const is = (name, shorts, servers) => {
    const t = split(name);
    const list = Array.isArray(shorts) ? shorts : [shorts];
    if (!list.includes(t.short)) return false;
    return !servers || servers.includes(t.server);
  };

  ns.claudeTools = { split, short, is };
})();
