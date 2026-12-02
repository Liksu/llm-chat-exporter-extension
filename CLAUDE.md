# LLM Chat Exporter — notes for Claude

## Old and new formats are both supported

Providers change their private APIs and reply markup without notice, but chats
written in the old format stay in people's history and get exported again. So
an adapter fix **widens** what it recognizes; it never replaces the old shape
with the new one.

- Tool names: match every known spelling of a tool, e.g. `show_widget`,
  `visualize:show_widget` and `mcp__visualize__show_widget`. Use the adapter's
  short-name helper instead of comparing raw names.
- Payloads: when a tool's result changes shape (e.g. `web_search` structured
  results → `WebSearch` plain text), parse both.
- Tests: every format fix gets a test for the old shape and one for the new
  shape. Existing golden outputs stay as they are; change one only on purpose,
  as an improvement, and say so in the commit message.
- Live checks: the re-export tasks of a live day (`tests/live/TASK.md`) are old
  chats in old formats — run `collect` over them as well as over new chats.
