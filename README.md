# LLM Chat Exporter

A Chrome extension that exports your conversations from **Claude**, **ChatGPT**, and **Gemini** to a single Markdown file or a ZIP archive — including images, pasted attachments, artifacts, and (optionally) the model's reasoning.

## Features

- **Two formats**
  - **Markdown** — a single `.md` file with images embedded as base64 data-URLs and binary attachments listed at the bottom.
  - **ZIP** — a clean folder structure (`assets/`, `files/`, `artifacts/`) with the Markdown referencing assets by relative path.
- **Supported platforms**
  - [claude.ai](https://claude.ai) — text, images, file uploads, artifacts, thinking blocks, tool calls.
    Claude Code sessions opened on claude.ai (`/code/session_…`): the conversation, plus — with the *commands* option, which takes the place of *reasoning* there — shell commands with their output, file edits as diffs, files read or searched, subagent tasks.
  - [chatgpt.com](https://chatgpt.com) — text, images, file uploads, reasoning.
  - [gemini.google.com](https://gemini.google.com) — text, images, file uploads, thinking, generated images (multi-account `/u/N/` URLs supported).
- **Configurable output**
  - Include or exclude the model's reasoning (thinking + tool calls).
  - Inline pasted text files (`.md`, `.txt`, `.json`, …) into the Markdown body, or keep them as separate attachments.
  - Render Markdown attachments inline (no code fence) so headings and lists keep their formatting.
- **No accounts, no servers** — all extraction happens locally in your browser.

## Install

### From the Chrome Web Store

*Coming soon.*

### From source (developer mode)

1. Clone or download this repo.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the project root (the folder with `manifest.json`).
4. Pin the extension to the toolbar for quick access.

## Usage

1. Open a conversation on **claude.ai** or **chatgpt.com**.
2. Click the extension icon.
3. Pick **Markdown** or **ZIP**, toggle options if needed, and hit **Export**.
4. The file is saved through the browser's normal download flow.

The extension auto-detects which platform you're on. Defaults can be changed on the **Options** page (right-click the extension icon → *Options*, or the gear icon in the popup).

## Privacy

The extension reads conversation data **only on the active tab** and **only when you click Export**. One exception: chatgpt.com doesn't save the side panels you open by clicking a highlighted name, so the extension keeps a copy of each one in that tab's memory until the tab is reloaded or closed (see [PRIVACY.md](PRIVACY.md)). Nothing is sent anywhere — there is no analytics, no telemetry, no remote server. The only storage used is `chrome.storage.sync` for your option preferences.

Required permissions:

| Permission | Why |
|---|---|
| `activeTab` | Read the current chat tab when you trigger an export. |
| `storage` | Persist your default-format and toggle preferences. |
| `declarativeNetRequestWithHostAccess` | Rewrite CORS response headers from Google's asset CDNs (`lh*.googleusercontent.com`, `lh*.google.com`) for the extension's own requests (never the page's), so it can embed Gemini-generated images and uploaded files into the export. |
| Host access to `claude.ai`, `chatgpt.com`, `gemini.google.com` | Run the content scripts that read conversation data. |
| Host access to `*.googleusercontent.com`, `*.usercontent.google.com`, `lh1.google.com`–`lh7.google.com` | Fetch Gemini-uploaded files and inline / generated images via the extension's service worker (these CDNs are not the chat origin and would otherwise be blocked by CORS). |

## Project layout

```
manifest.json
src/
  popup/        Popup UI (the dropdown when you click the icon)
  options/      Options page
  background/   Service worker — proxies cross-origin asset fetches and
                installs the DNR rule that fixes CORS on Google's asset CDNs
  core/         Shared logic: Markdown rendering, ZIP packing, downloads
  adapters/
    claude/    Claude.ai-specific extraction & normalization
    cowork/    Claude Cowork sessions (also the API client Claude Code uses)
    claude-code/  Claude Code sessions on claude.ai/code
    chatgpt/   ChatGPT-specific extraction & normalization
    gemini/    Gemini-specific extraction & normalization (batchexecute RPC)
  icons/
  vendor/      fflate (ZIP)
```

The two adapters produce a common **NormalizedConversation** shape that the shared `core/markdown.js` and `core/zip.js` consume.

## Development

No build step. Edit the source, then click the **Reload** button on `chrome://extensions` for the extension card.

To package a release ZIP for the store, zip the project root (excluding `.git`, the source PSD, and any local notes).

## Contributing

Issues and PRs are welcome. If you want to add support for another LLM (Gemini, Mistral, etc.), the cleanest path is adding a new adapter under `src/adapters/<name>/` that produces a `NormalizedConversation` — the rendering and ZIP layers are reusable.

## License

MIT
