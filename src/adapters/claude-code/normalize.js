/**
 * Convert a Claude Code session's event log into our NormalizedConversation.
 *
 * Claude Code sessions (claude.ai/code/session_…) share the Cowork backend
 * (/v1/code/sessions, see adapters/cowork/api.js) and its event format, but
 * the export is for a coding agent, not an assistant:
 *
 *   default         the conversation only: what the human wrote and what
 *                   Claude answered
 *   includeCommands also what the session did: shell commands with their
 *                   output, file edits as diffs, files read or searched,
 *                   subagent tasks with their reports. For working out
 *                   what a session might have broken.
 *
 * Never exported:
 *   thinking        the server keeps only its signature (`thinking: ""`)
 *   MCP tools       connector and app calls (mcp__server__tool): the app's
 *                   own UI (task list, wrap-up) and outside services, not
 *                   work on the machine
 *   subagent traffic (payload.parent_tool_use_id) — summed up by the
 *                   Agent's own call and report
 *   machinery       system/*, result, rate limits, control requests
 *
 * Human input comes two ways:
 *   source 'client'                      typed on claude.ai
 *   source 'worker', origin.kind 'human' typed in the local app or CLI
 *                                        (a Remote Control "bridge" session)
 * Every other user message from the worker is the session talking to
 * itself, whatever it looks like (seen in Dec 2026 bridge sessions):
 *   isSynthetic, no origin   a skill's instructions, "[Image: source: …]"
 *                            after a pasted picture, the summary that
 *                            continues a compacted session, hook prompts
 *   no origin                slash-command echo (<command-name>/model…)
 *   origin 'task-notification'  a background task finished
 * Pictures the human pastes come inline, as base64 image blocks.
 * <system-reminder> blocks inside a human message are dropped.
 */
(function () {
  const ns = (self.__exporter = self.__exporter || {});
  const { fenceFor } = ns.utils;
  const tools = ns.claudeTools;

  const isObject = (v) => v !== null && typeof v === 'object';
  const str = (v) => (typeof v === 'string' ? v : '');

  const toIso = (s) => {
    if (typeof s !== 'string' || !s) return undefined;
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
  };

  /** Injected context the UI never shows as the human's words. */
  const REMINDER_RE = /<system-reminder>[\s\S]*?<\/system-reminder>/g;
  const ENVELOPE_RE = /^\s*<(?:system-reminder|command-name|command-message|command-args|local-command-[\w-]+|task-notification|user-prompt-submit-hook)\b/;
  const INTERRUPT_RE = /^\s*\[Request interrupted by user[^\]]*\]\s*$/;

  const humanText = (content) => {
    const parts = typeof content === 'string'
      ? [content]
      : Array.isArray(content)
        ? content.filter((b) => isObject(b) && b.type === 'text').map((b) => str(b.text))
        : [];
    return parts
      .map((t) => t.replace(REMINDER_RE, '').trim())
      .filter((t) => t && !ENVELOPE_RE.test(t) && !INTERRUPT_RE.test(t))
      .join('\n\n')
      .trim();
  };

  /** Pasted images: `{type:'image', source:{type:'base64', media_type, data}}`. */
  const base64ToBytes = (b64) => {
    try {
      const bin = atob(String(b64).replace(/\s+/g, ''));
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    } catch (_) {
      return new Uint8Array(0);
    }
  };

  /** tool_result content: a string or an array of {type:'text'} blocks. */
  const toolResultText = (content) => {
    if (typeof content === 'string') return content;
    if (Array.isArray(content)) {
      return content
        .map((c) => (isObject(c) && typeof c.text === 'string' ? c.text : ''))
        .filter(Boolean)
        .join('\n\n');
    }
    return '';
  };

  // ---- command rendering -----------------------------------------------

  /** Inline code that survives backticks inside. */
  const code = (s) => {
    const t = String(s).replace(/\s*\n\s*/g, ' ');
    if (!t.includes('`')) return `\`${t}\``;
    const fence = fenceFor(t).slice(1);
    return `${fence} ${t} ${fence}`;
  };

  const fenced = (text, lang = '') => {
    const fence = fenceFor(text);
    return `${fence}${lang}\n${text}\n${fence}`;
  };

  const details = (summary, body) => `<details><summary>${summary}</summary>\n\n${body}\n\n</details>`;

  /** Long output keeps its head; the rest is counted, not dropped silently. */
  const clip = (text, maxLines, maxChars) => {
    // Windows commands answer with CRLF.
    const s = String(text).replace(/\r\n?/g, '\n').replace(/\s+$/, '');
    const lines = s.split('\n');
    let head = lines.slice(0, maxLines).join('\n');
    if (head.length > maxChars) head = head.slice(0, maxChars);
    if (head.length >= s.length) return s;
    const rest = lines.length - head.split('\n').length;
    return `${head}\n… (${rest > 0 ? `${rest} more line${rest === 1 ? '' : 's'}` : 'cut'})`;
  };
  const OUTPUT = [60, 6000];
  const CONTENT = [200, 20000];

  const LANG_BY_EXT = {
    js: 'js', mjs: 'js', cjs: 'js', ts: 'ts', tsx: 'tsx', jsx: 'jsx', json: 'json', md: 'markdown',
    py: 'python', rb: 'ruby', go: 'go', rs: 'rust', java: 'java', kt: 'kotlin', cs: 'csharp',
    c: 'c', h: 'c', cpp: 'cpp', hpp: 'cpp', sh: 'bash', ps1: 'powershell', psm1: 'powershell',
    html: 'html', css: 'css', scss: 'scss', yml: 'yaml', yaml: 'yaml', toml: 'toml', xml: 'xml',
    sql: 'sql', php: 'php', swift: 'swift',
  };
  const langOf = (path) => LANG_BY_EXT[String(path).toLowerCase().split('.').pop()] || '';

  /** `- old` / `+ new` lines of one replacement. */
  const diffOf = (oldStr, newStr) => {
    const minus = str(oldStr) ? str(oldStr).split('\n').map((l) => `-${l}`) : [];
    const plus = str(newStr) ? str(newStr).split('\n').map((l) => `+${l}`) : [];
    return fenced([...minus, ...plus].join('\n'), 'diff');
  };

  /** A short, single-line hint of what an unknown tool was called with. */
  const firstStringArg = (input) => {
    for (const v of Object.values(input)) {
      if (typeof v === 'string' && v.trim()) {
        const one = v.trim().replace(/\s*\n\s*/g, ' ');
        return one.length > 100 ? `${one.slice(0, 100)}…` : one;
      }
    }
    return '';
  };

  /**
   * One tool call as a `command` block. `result` is filled in when the
   * tool_result arrives; `md` is built once the whole log is read.
   */
  const commandBlock = (name, input) => ({ kind: 'command', name, input, result: null, isError: false, md: '' });

  const renderCommand = (b) => {
    const name = b.name;
    const input = isObject(b.input) ? b.input : {};
    const out = [];
    const errorNote = () => {
      if (!b.isError || !b.result) return;
      const first = b.result.trim().split('\n')[0];
      out.push(`> ⚠️ ${first.length > 200 ? `${first.slice(0, 200)}…` : first}`);
    };

    switch (name) {
      case 'Bash':
      case 'PowerShell': {
        const desc = str(input.description).trim();
        out.push(`**${name}**${desc ? ` — ${desc}` : ''}`);
        out.push(fenced(str(input.command), name === 'Bash' ? 'bash' : 'powershell'));
        if (b.result && b.result.trim()) {
          out.push(details(b.isError ? 'Output (error)' : 'Output', fenced(clip(b.result, ...OUTPUT))));
        }
        break;
      }
      case 'Edit': {
        out.push(`**Edit** ${code(str(input.file_path))}${input.replace_all === true ? ' · all occurrences' : ''}`);
        out.push(diffOf(input.old_string, input.new_string));
        errorNote();
        break;
      }
      case 'MultiEdit': {
        out.push(`**Edit** ${code(str(input.file_path))}`);
        for (const e of Array.isArray(input.edits) ? input.edits : []) {
          if (isObject(e)) out.push(diffOf(e.old_string, e.new_string));
        }
        errorNote();
        break;
      }
      case 'Write': {
        const path = str(input.file_path);
        const content = str(input.content);
        const n = content ? content.replace(/\n$/, '').split('\n').length : 0;
        out.push(`**Write** ${code(path)} · ${n} line${n === 1 ? '' : 's'}`);
        if (content) out.push(details('Content', fenced(clip(content, ...CONTENT), langOf(path))));
        errorNote();
        break;
      }
      case 'NotebookEdit': {
        out.push(`**NotebookEdit** ${code(str(input.notebook_path))}`);
        if (str(input.new_source)) out.push(fenced(str(input.new_source)));
        errorNote();
        break;
      }
      case 'Read': {
        const from = Number(input.offset);
        const count = Number(input.limit);
        const range = Number.isFinite(from) && from > 0
          ? ` · lines ${from}–${Number.isFinite(count) && count > 0 ? from + count - 1 : '…'}`
          : '';
        out.push(`**Read** ${code(str(input.file_path))}${range}`);
        errorNote();
        break;
      }
      case 'Grep':
      case 'Glob': {
        const where = str(input.path) ? ` in ${code(str(input.path))}` : '';
        const glob = name === 'Grep' && str(input.glob) ? ` (${code(str(input.glob))})` : '';
        out.push(`**${name}** ${code(str(input.pattern))}${where}${glob}`);
        errorNote();
        break;
      }
      case 'WebSearch':
        out.push(`**WebSearch** ${code(str(input.query))}`);
        break;
      case 'WebFetch':
        out.push(`**WebFetch** <${str(input.url)}>`);
        break;
      case 'Agent':
      case 'Task': {
        const desc = str(input.description).trim() || str(input.subagent_type) || 'subagent';
        out.push(`**Agent** — ${desc}`);
        if (str(input.prompt).trim()) out.push(details('Task', fenced(str(input.prompt).trim())));
        if (b.result && b.result.trim()) {
          out.push(details(b.isError ? 'Report (error)' : 'Report', fenced(clip(b.result, ...CONTENT))));
        }
        break;
      }
      default: {
        const hint = firstStringArg(input);
        out.push(`**${name}**${hint ? ` ${code(hint)}` : ''}`);
        errorNote();
      }
    }
    return out.join('\n\n');
  };

  /** Session machinery, not work: loading tool definitions. */
  const HIDDEN_TOOLS = new Set(['ToolSearch']);

  /** Shown with the human's reply instead of as a command. */
  const cleanAnswerText = (raw) => String(raw || '')
    .trim()
    // "User has answered your questions: …" and "Your questions have been answered: …"
    .replace(/^(?:the )?user (?:has )?answered[^:]*:\s*/i, '')
    .replace(/^your questions? (?:have|has) been answered[^:]*:\s*/i, '')
    .replace(/\s*Read the answers carefully[\s\S]*$/i, '')
    .replace(/\.?\s*You can now continue[\s\S]*$/i, '')
    .trim();

  // ---- the log -----------------------------------------------------------

  /**
   * @param {object} session  session metadata (unwrapped by coworkApi)
   * @param {Array}  events   full event log, ascending by sequence_num
   * @param {{includeCommands?: boolean}} [options]
   */
  const normalize = (session, events, options) => {
    const includeCommands = !!(options && options.includeCommands);
    const list = Array.isArray(events) ? events : [];

    const turns = [];
    const imageRefs = [];
    const commandsById = new Map(); // tool_use_id -> command block
    const askIds = new Set();
    const seenUuids = new Set();
    let lastHumanText = null;

    let current = null;
    const flush = () => {
      if (current && (current.blocks.length || current.attachments.length)) turns.push(current);
      current = null;
    };
    const turn = (role, createdAt) => {
      if (!current || current.role !== role) {
        flush();
        current = { role, createdAt, blocks: [], attachments: [] };
      }
      return current;
    };

    const addUploads = (files, createdAt) => {
      if (!Array.isArray(files)) return;
      for (const f of files) {
        if (!isObject(f)) continue;
        const fileName = str(f.file_name).trim() || 'file.bin';
        const fileUuid = str(f.file_uuid) || null;
        if (f.is_image === true || /\.(png|jpe?g|gif|webp)$/i.test(fileName)) {
          const block = { kind: 'image', mime: 'image/png', name: fileName, bytes: new Uint8Array(0) };
          turn('human', createdAt).blocks.push(block);
          imageRefs.push({ block, ref: { url: null, fileUuid, mime: block.mime } });
        } else {
          turn('human', createdAt).attachments.push({
            category: 'binary', fileName, mime: 'application/octet-stream', fileUuid, isImage: false,
          });
        }
      }
    };

    const isHumanEvent = (e, p) => {
      if (e.source === 'client') return true;
      return isObject(p.origin) && p.origin.kind === 'human' && p.isSynthetic !== true;
    };

    for (const e of list) {
      if (!isObject(e)) continue;
      const p = isObject(e.payload) ? e.payload : {};
      if (p.parent_tool_use_id) continue;
      const msg = isObject(p.message) ? p.message : null;
      if (!msg) continue;
      const createdAt = toIso(e.created_at);
      const content = msg.content;

      if (e.event_type === 'user') {
        const blocks = Array.isArray(content) ? content : [];

        // Tool results: attach to their call; AskUserQuestion is the human.
        for (const b of blocks) {
          if (!isObject(b) || b.type !== 'tool_result') continue;
          const text = toolResultText(b.content);
          if (askIds.has(b.tool_use_id)) {
            const answer = cleanAnswerText(text);
            if (answer && b.is_error !== true) {
              turn('human', createdAt).blocks.push({ kind: 'text', text: `**Answered:** ${answer}` });
            }
            continue;
          }
          const cmd = commandsById.get(b.tool_use_id);
          if (cmd) {
            cmd.result = text;
            cmd.isError = b.is_error === true;
          }
        }

        // A tool's answer is never the human's message, whatever rides along.
        if (blocks.some((b) => isObject(b) && b.type === 'tool_result')) continue;
        if (!isHumanEvent(e, p)) continue;
        if (p.uuid && seenUuids.has(p.uuid)) continue;
        if (p.uuid) seenUuids.add(p.uuid);

        const text = humanText(content);
        const images = blocks.filter((b) => isObject(b) && b.type === 'image' && isObject(b.source) && b.source.type === 'base64');
        // The same words relayed twice (client, then worker, with no reply
        // in between) are one message.
        if (text && text === lastHumanText && !images.length) continue;
        if (text) lastHumanText = text;
        // In the message's own order: a pasted picture usually comes first.
        let imageNo = 0;
        for (const b of typeof content === 'string' ? [{ type: 'text', text: content }] : blocks) {
          if (!isObject(b)) continue;
          if (b.type === 'text') {
            const t = humanText([b]);
            if (t) turn('human', createdAt).blocks.push({ kind: 'text', text: t });
          } else if (images.includes(b)) {
            const mime = str(b.source.media_type) || 'image/png';
            imageNo++;
            turn('human', createdAt).blocks.push({
              kind: 'image', mime, name: `image-${imageNo}.${(mime.split('/')[1] || 'png').replace('jpeg', 'jpg')}`,
              bytes: base64ToBytes(b.source.data),
            });
          }
        }
        addUploads(p.file_attachments, createdAt);
        continue;
      }

      if (e.event_type === 'assistant' && Array.isArray(content)) {
        // Claude acted in between: the same words again are a new message.
        lastHumanText = null;
        for (const b of content) {
          if (!isObject(b)) continue;
          if (b.type === 'text') {
            const text = str(b.text).trim();
            if (text) turn('assistant', createdAt).blocks.push({ kind: 'text', text });
            continue;
          }
          if (b.type !== 'tool_use') continue; // thinking, server tools (advisor…)
          const name = str(b.name) || 'tool';
          if (tools.split(name).server) continue; // MCP / connector tools
          if (HIDDEN_TOOLS.has(name)) continue;
          if (name === 'AskUserQuestion') {
            askIds.add(b.id);
            continue;
          }
          if (!includeCommands) continue;
          const cmd = commandBlock(name, isObject(b.input) ? b.input : {});
          if (b.id) commandsById.set(b.id, cmd);
          turn('assistant', createdAt).blocks.push(cmd);
        }
      }
      // Everything else (system/*, result, rate_limit_event, control_*) is
      // session machinery.
    }
    flush();

    for (const t of turns) {
      for (const b of t.blocks) if (b.kind === 'command') b.md = renderCommand(b);
    }

    const binaryAttachments = turns.flatMap((t) => t.attachments.filter((a) => a.fileUuid));
    const conversation = {
      title: (session && str(session.title)) || 'Claude Code session',
      sourceLLM: 'claude-code',
      model: session && isObject(session.config) ? session.config.model : undefined,
      createdAt: toIso(session && session.created_at),
      updatedAt: toIso(session && (session.updated_at || session.last_event_at)),
      turns,
      artifacts: [],
    };
    return { conversation, imageRefs, binaryAttachments };
  };

  ns.claudeCodeNormalize = { normalize, renderCommand };
})();
