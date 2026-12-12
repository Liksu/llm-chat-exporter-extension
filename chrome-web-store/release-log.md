# LLM Chat Exporter — Release Log

## v0.7.61 — 2026-12-11

Claude
• New: Claude Code sessions you open on claude.ai (claude.ai/code/…) can be exported, including sessions started in the Claude desktop app and shown on claude.ai.
• By default the export is the conversation: your messages, the pictures you pasted, and Claude's replies. The session's own service messages (skill instructions, context summaries, slash-command output) are left out.
• On these pages the "reasoning" option is called "commands". It adds what the session did: shell commands with their output, file edits as diffs, files read or searched, and subagent tasks with their reports.
• Claude's thinking and connector (MCP) calls are never included.

## v0.7.60 — 2026-12-05

Claude
• Fixed: diagrams and other drawings Claude makes in a reply were missing from the export after claude.ai renamed its tools in December. They are exported again, in old and new chats.
• Web searches list what they found as links (page title and address) instead of raw data.
• Photos Claude finds with image search are in the export as pictures, each linking to its page.
• Claude Sheets are exported as a table per sheet and a CSV file per sheet that keeps the formulas.
• Whiteboards are exported as a readable outline: the boxes in reading order, grouped as on the board, and the arrows between them. Other items Claude builds from a template are exported with all their data, and pages or decks it publishes are exported as files, each with a link to open it on claude.ai.

ChatGPT
• Files behind Download buttons in interactive answers are downloaded and linked, like any file ChatGPT makes.
• Small apps ChatGPT builds right in a reply are exported as their title and HTML code.
• When ChatGPT rewrites a file later in the chat, the export has its latest version.
• Tables in interactive answers are exported as tables.

Gemini
• Photos Gemini shows in its answers, also inside tables, are exported as pictures linking to the page they came from, with their caption and the site's name.
• Weather cards are exported with the current conditions and the daily forecast as a table.
• Fixed: a picture Gemini made could be exported twice.

## v0.7.57 — 2026-11-06

ChatGPT
• Fixed: in a row of picture cards, each card's picture, name and caption ran together on one line. They now stay on separate lines, as in the chat.
• Side panels you opened by clicking a highlighted name (a person, place, case or product) are added under the answer as a quote, with their sources. ChatGPT writes a panel only when you open it and doesn't save it with the chat, so the export has the panels opened in this tab since it was last loaded; they are kept in the tab's memory only and never leave your browser. A panel you closed before it finished writing is exported as far as it got, marked as cut off.
• Fixed: GPT-6 interactive answers no longer leak raw code into the export. Forms and questionnaires, checklists, sliders, calculators and other little apps ChatGPT builds in a reply are exported as text, showing them as they first appear: options with the selected one marked, checkboxes, values and computed totals.
• Quizzes (questions, options, the right answer folded), flashcards (both sides of every card), pronunciation cards, stock quotes, NBA scores, restaurant booking times (with booking links), ratings and picture groups are now in the export as text.
• Citations to an uploaded file show the file name and the lines or page.
• Deep Research reports keep their sources again: inline links like the chips in the chat and a numbered Sources list at the end.
• Anything new ChatGPT may add later falls back to ChatGPT's own plain-text version of the answer instead of raw tags.
• Files ChatGPT no longer serves (expired uploads) are no longer reported on the extension's Errors page; the export still marks them as unavailable.

Claude
• Fixed: chats started by a scheduled task failed to export with "404". They now export like any chat, including pictures you attached to your messages.

Gemini
• Fixed: with the extension on, attaching files to a Gemini message failed ("Couldn't upload"). The extension now only touches its own requests for pictures and files, never Gemini's.
• Documents Gemini opens in the side panel (Canvas) are exported as files with their own names and types (report.md, index.html, parser.py), linked where the chat showed them, and no longer labelled as a Deep Research result.
• Slide decks are exported as an HTML file, and quizzes as questions with their options, the right answer ticked and the explanations.
• The Deep Research plan is exported as its list of steps.
• Warning boxes, suggested follow-up questions and charts (as a table of their numbers) are exported as text instead of raw tags.

All chats
• Fixed: in ZIP exports, links to files whose names have spaces or parentheses didn't open. They now do.

## v0.7.50 — 2026-10-14

ChatGPT
• Fixed: a table row broke apart when a cell had colored text.
• Charts are now exported as tables of their numbers, and drawings ChatGPT makes (SVG) are kept as pictures, cleaned of anything that could run code.

## v0.7.49 — 2026-10-12

All chats
• Fixed: in ZIP exports, uploaded images with the same name (for example several "image.png") all showed the last one. Each now links to its own file.

ChatGPT
• Pictures ChatGPT shows above its answers (a headline image or a row of photos) are now in the export, each linking to the page it came from.
• Places in answers (shops, drop-off points, bakeries) keep their name, address and website; a map becomes a list of its places with Google Maps links.
• Message drafts ChatGPT writes for you to copy are exported as a text block, ready to copy, instead of raw tags.
• When you reply to a selected part of an answer, the selection is shown as a quote above your message instead of "Selected text" headings.

Claude
• Cards Claude shows in its replies are now in the export as text: charts (as a table), quizzes (answers folded), recipes, product comparisons, maps of places (with notes, ratings and photos) and weather forecasts.
• Documents Claude writes in Claude Docs are exported as Markdown files in /artifacts, with all later edits.
• Slide decks: every slide is exported, not just the first file.

## v0.7.43 — 2026-10-10

ChatGPT
• Sources now appear right in the text, like the source chips in the chat (site name, with the page title on hover) — also in older answers, where they used to be dropped.
• Tiles and repeated blocks from the new ChatGPT interface (for example a pin-out grid) are exported as a readable list instead of template code.

Claude
• Web-search answers show their sources right in the text. Research reports keep numbered references and a Sources list.

## v0.7.42 — 2026-10-08

All chats
• New "link" option: the export starts with a link back to the chat (on by default; can be set per AI on the Options page).

Claude
• Text files Claude creates for you (reports, code, CSV…) are exported as separate files in /artifacts, whatever the inline options are.

ChatGPT
• Answers from the new ChatGPT interface (cards, source chips, product names, pictures) are exported as clean Markdown: links, numbered sources with a Sources list, and the pictures shown in the chat, instead of raw tags.
• Charts and pictures ChatGPT generates in its sandbox are embedded in Markdown exports when "Inline images" is on.
• Images ChatGPT only looked at while working are no longer added as attachments.

## v0.7.39 — 2026-10-01

Claude
• Fixed images appearing twice in exports.
• Your uploaded images are now exported in original quality (ZIP), named by their real format.
• Artifacts made with Claude's new artifact pages are exported in their latest version, with a link to the online page.
• Files Claude created and then edited are exported in their final version; files Claude sends you are always included.
• Research reports and web-search answers keep their sources: numbered references plus a Sources list.
• Thinking summaries are included with "Include reasoning".
• Drawings and diagrams Claude renders in the chat are saved as SVG/HTML files.
• Dictated messages are marked with 🎙️, support notices are kept, and images that fail to download are clearly marked.
• Claude Docs documents are linked from the export (their content isn't exported yet).

ChatGPT
• Charts drawn by Python code are now exported as images.

Gemini
• Deep Research reports are now exported, with numbered source links and a Sources list.
• Export file names no longer end with "- Google Gemini".

## v0.7.37 — 2026-08-03

Add support for the Claude Cowork

## v0.7.36 — 2026-06-15

ChatGPT Deep Research and other Apps SDK reports are now included in exports

## v0.7.34 — 2026-06-12

ChatGPT canvas and sandbox-generated files are now included in exports

## v0.7.30 — 2026-05-12

Options page now lets you set per-LLM defaults
Added 'Inline images' toggle in the popup - turn it off to skip image downloads and get a fast, text-only export
ChatGPT voice-mode messages now export with the transcribed text
Added support for message dates
Fixed Claude artifacts, text blocks and multi-choice questions in exports. Also fixed some other reasoning items

## v0.7.15 — 2026-05-10

• Added support for gemini.google.com — text, images, file uploads, thinking, and AI-generated images (Nano Banana / Imagen).
• ChatGPT: cleaner exports of chats that use file search or image generation — no more leaked tool boilerplate or missing pictures.
• ChatGPT: fixed an issue where attached files would fail to download with a 403 error.

## v0.6.3 — 2026-05-06

• Claude.ai and ChatGPT.com support.
• Two export formats:
  – Markdown — single .md file with images embedded as base64.
  – ZIP — folder layout with assets / files / artifacts and the .md referencing them.
• Toggles: include reasoning, inline pasted text files, render Markdown attachments inline.
• Options page for setting defaults.
• No accounts, no telemetry — extraction runs locally in the browser.
