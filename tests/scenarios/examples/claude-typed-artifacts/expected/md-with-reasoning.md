# Typed artifacts

_Source: Claude_  
_Model: claude-sonnet-5-5_  
_Created: 2026-12-01T10:00:00Z_  
_Updated: 2026-12-01T10:00:00Z_  

## Human

Make a launch board, a tracker and a small page.

---

## Assistant

**Tool call: `mcp__claude-artifacts__create_from_type`**

```json
{
  "slug": "type-board",
  "title": "Launch plan"
}
```

📄 **Launch plan** — made on claude.ai: [open](https://claude.ai/artifact/Examplebbb1)

**Tool result**

```
{"authorship_notice":"<artifact-content-authored-by-others/>","content":{"kept_in":"database"},"slug":"00000000-0000-0000-0000-00000000bbb1","title":"Launch plan","type":{"slug":"type-database"},"url":"https://claude.ai/artifact/Examplebbb1","version":"1-a"}
<untrusted-document-0000>type instructions</untrusted-document-0000>
```

**Tool call: `mcp__claude-artifacts__db_write`**

```json
{
  "slug": "00000000-0000-0000-0000-00000000bbb1",
  "ops": [
    {
      "op": "set",
      "path": "board/meta",
      "data": {
        "title": "Launch plan",
        "order": [
          "e1",
          "e2",
          "e3",
          "e4",
          "e5",
          "e6",
          "e7",
          "e8"
        ],
        "v": 1
      }
    },
    {
      "op": "set",
      "path": "elements/e1",
      "data": {
        "type": "text",
        "size": "title",
        "text": "Card launch",
        "x": 0,
        "y": 0
      }
    },
    {
      "op": "set",
      "path": "elements/e2",
      "data": {
        "type": "container",
        "text": "Week 2",
        "x": 320,
        "y": 100,
        "w": 280,
        "h": 300
      }
    },
    {
      "op": "set",
      "path": "elements/e3",
      "data": {
        "type": "container",
        "text": "Week 1",
        "x": 0,
        "y": 100,
        "w": 280,
        "h": 300
      }
    },
    {
      "op": "set",
      "path": "elements/e4",
      "data": {
        "type": "shape",
        "kind": "rounded",
        "text": "Design card",
        "x": 20,
        "y": 120,
        "w": 240,
        "h": 60
      }
    },
    {
      "op": "set",
      "path": "elements/e5",
      "data": {
        "type": "text",
        "text": "- Pick the reward\n- Print a proof",
        "x": 20,
        "y": 200,
        "w": 240,
        "h": 60
      }
    },
    {
      "op": "set",
      "path": "elements/e6",
      "data": {
        "type": "shape",
        "text": "Train staff",
        "x": 340,
        "y": 120,
        "w": 240,
        "h": 60
      }
    },
    {
      "op": "set",
      "path": "elements/e7",
      "data": {
        "type": "arrow",
        "from": "e4",
        "to": "e6",
        "text": "then"
      }
    },
    {
      "op": "set",
      "path": "elements/e8",
      "data": {
        "type": "shape",
        "text": "Old idea",
        "x": 700,
        "y": 120,
        "w": 100,
        "h": 60
      }
    }
  ]
}
```

**Tool result**

```
{"results":[{"version":1},{"version":1},{"version":1},{"version":1},{"version":1},{"version":1},{"version":1},{"version":1},{"version":1}],"slug":"00000000-0000-0000-0000-00000000bbb1","url":"https://claude.ai/artifact/Examplebbb1"}
```

🧩 [Launch plan.md](#artifact-db-00000000-0000-0000-0000-00000000bbb1) · [online](https://claude.ai/artifact/Examplebbb1)

**Tool call: `mcp__claude-artifacts__db_write`**

```json
{
  "slug": "00000000-0000-0000-0000-00000000bbb1",
  "ops": [
    {
      "op": "delete",
      "path": "elements/e8",
      "ifVersion": 1
    },
    {
      "op": "update",
      "path": "elements/e6",
      "data": {
        "text": "Train the team"
      },
      "ifVersion": 1
    },
    {
      "op": "update",
      "path": "elements/e4",
      "data": {
        "text": "Refused change"
      },
      "ifVersion": 0
    }
  ]
}
```

**Tool result**

```
{"results":[{},{"version":2},{"error":"version conflict"}],"slug":"00000000-0000-0000-0000-00000000bbb1"}
```

**Tool call: `mcp__claude-artifacts__db_str_replace`**

```json
{
  "slug": "00000000-0000-0000-0000-00000000bbb1",
  "path": "elements/e1",
  "field": "text",
  "old_str": "Card",
  "new_str": "Loyalty card",
  "replace_all": false
}
```

**Tool result**

```
{"version":2}
```

**Tool call: `mcp__claude-artifacts__create_from_type`**

```json
{
  "slug": "type-tracker",
  "title": "Account tracker"
}
```

📄 **Account tracker** — made on claude.ai: [open](https://claude.ai/artifact/Exampleccc1)

**Tool result**

```
{"authorship_notice":"<artifact-content-authored-by-others/>","content":{"kept_in":"database"},"slug":"00000000-0000-0000-0000-00000000ccc1","title":"Account tracker","type":{"slug":"type-database"},"url":"https://claude.ai/artifact/Exampleccc1","version":"1-a"}
<untrusted-document-0000>type instructions</untrusted-document-0000>
```

**Tool call: `mcp__claude-artifacts__db_write`**

```json
{
  "slug": "00000000-0000-0000-0000-00000000ccc1",
  "ops": [
    {
      "op": "set",
      "path": "accounts/acme",
      "data": {
        "name": "Acme",
        "stage": "Trial"
      }
    }
  ]
}
```

**Tool result**

```
{"results":[{"version":1}],"slug":"00000000-0000-0000-0000-00000000ccc1","url":"https://claude.ai/artifact/Exampleccc1"}
```

🧩 [Account tracker.json](#artifact-db-00000000-0000-0000-0000-00000000ccc1) · [online](https://claude.ai/artifact/Exampleccc1)

**Tool call: `Write`**

```json
{
  "file_path": "/home/claude/page/index.html",
  "content": "<html><head><title>Promo page</title></head><body>Hi</body></html>"
}
```

**Tool result**

```
File created successfully at: /home/claude/page/index.html
```

**Tool call: `mcp__claude-artifacts__publish_files`**

```json
{
  "title": "Promo page",
  "files": [
    {
      "as": "notes.py",
      "path": "/home/claude/page/notes.py"
    }
  ]
}
```

**Tool result**

```
publish_files failed (HTTP 400): files[0].as "notes.py": its extension is not one this tool can serve. Nothing was published.
```

**Tool call: `mcp__claude-artifacts__publish_files`**

```json
{
  "title": "Promo page",
  "files": [
    {
      "as": "index.html",
      "path": "/home/claude/page/index.html"
    }
  ]
}
```

**Tool result**

```
{"slug":"00000000-0000-0000-0000-00000000ddd1","url":"https://claude.ai/artifact/ExampleDdd1","history":["1-a"]}
```

🧩 [index.html](#artifact-artifact-home-claude-page-index-html) · [online](https://claude.ai/artifact/ExampleDdd1)

The board, the tracker and the page are ready.

---

## Artifacts

### <a id="artifact-db-00000000-0000-0000-0000-00000000bbb1"></a>Launch plan.md

```markdown
# Launch plan

_Claude Whiteboard: [open on claude.ai](https://claude.ai/artifact/Examplebbb1)_

**Loyalty card launch**

## Week 1

- Design card
  - Pick the reward
  - Print a proof

## Week 2

- Train the team

## Connections

- Design card → Train the team (then)

```

### <a id="artifact-db-00000000-0000-0000-0000-00000000ccc1"></a>Account tracker.json

```json
{
  "accounts/acme": {
    "name": "Acme",
    "stage": "Trial"
  }
}

```

### <a id="artifact-artifact-home-claude-page-index-html"></a>index.html

```html
<html><head><title>Promo page</title></head><body>Hi</body></html>
```
