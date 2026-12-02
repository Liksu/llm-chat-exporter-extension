# Budget sheet

_Source: Claude_  
_Model: claude-sonnet-5-5_  
_Created: 2026-12-01T10:00:00Z_  
_Updated: 2026-12-01T10:00:00Z_  

## Human

Make a small budget spreadsheet.

---

## Assistant

**Tool call: `mcp__claude-artifacts__create_from_type`**

```json
{
  "slug": "type-sheets-0001",
  "title": "Budget Tracker"
}
```

📄 **Budget Tracker** — made on claude.ai: [open](https://claude.ai/artifact/ExampleSheet0001)

**Tool result**

```
{"authorship_notice":"<artifact-content-authored-by-others/>","content":{"kept_in":"claude_docs"},"slug":"00000000-0000-0000-0000-00000000aaa1","title":"Budget Tracker","type":{"slug":"type-sheets-0001","target":null,"current":"1"},"url":"https://claude.ai/artifact/ExampleSheet0001","version":"1-a","workbook_node_id":"node-0001"}
<untrusted-document-0000># Claude Sheets
The cells are not in this artifact's files.
</untrusted-document-0000>
```

**Tool call: `mcp__Claude_Docs__update`**

```json
{
  "container": {
    "id": "00000000-0000-0000-0000-00000000aaa1",
    "kind": "project"
  },
  "engine": "workbook",
  "ref": {
    "id": "node-0001",
    "object": "node"
  },
  "payload": "{\"base\":1,\"edits\":[{\"kind\":\"setTimeZone\",\"timeZone\":\"Europe/Kyiv\"},{\"kind\":\"writeCells\",\"sheet\":\"Sheet1\",\"topLeft\":\"A1\",\"rows\":[[\"Item\",\"Monthly cost\",\"Notes\"],[\"Stamp cards\",30,\"Print run, \\\"500 cards\\\"\"],[\"POS add-on\",45,\"Line one\\nline two\"]]},{\"kind\":\"formatCells\",\"sheet\":\"Sheet1\",\"ranges\":[\"A1:C1\"],\"format\":{\"bold\":true}}]}"
}
```

🧩 [Budget Tracker.md](#artifact-sheet-00000000-0000-0000-0000-00000000aaa1) · [online](https://claude.ai/artifact/ExampleSheet0001)

**Tool result**

```
{"verdict":"allow","rev":2,"replayed":false,"data":{"revision":2}}
```

**Tool call: `mcp__Claude_Docs__update`**

```json
{
  "container": {
    "id": "00000000-0000-0000-0000-00000000aaa1",
    "kind": "project"
  },
  "engine": "workbook",
  "ref": {
    "id": "node-0001",
    "object": "node"
  },
  "payload": {
    "base": 2,
    "edits": [
      {
        "kind": "renameSheet",
        "sheet": "Sheet1",
        "name": "Budget"
      },
      {
        "kind": "writeCells",
        "sheet": "Budget",
        "topLeft": "A4",
        "rows": [
          [
            "Total",
            "=SUM(B2:B3)",
            null
          ]
        ]
      },
      {
        "kind": "addSheet",
        "name": "Notes"
      },
      {
        "kind": "writeCells",
        "sheet": "Notes",
        "topLeft": "A1",
        "rows": [
          [
            "Review monthly"
          ]
        ]
      },
      {
        "kind": "sortRange",
        "sheet": "Notes",
        "range": "A1:A1"
      }
    ]
  }
}
```

**Tool result**

```
{"verdict":"allow","rev":3,"replayed":false,"data":{"revision":3}}
```

**Tool call: `mcp__Claude_Docs__read`**

```json
{
  "container": {
    "id": "00000000-0000-0000-0000-00000000aaa1",
    "kind": "project"
  },
  "engine": "workbook",
  "ref": {
    "id": "node-0001",
    "object": "node"
  },
  "payload": {
    "kind": "readCells",
    "range": "A1:C4",
    "sheet": "Budget"
  }
}
```

**Tool result**

```
{"verdict":"allow","value":{"revision":3,"sheet":"Budget","range":"A1:C4","rows":{"1":["Item","Monthly cost","Notes"],"2":["Stamp cards",30,"Print run, \"500 cards\""],"3":["POS add-on",45,"Line one\nline two"],"4":["Total",{"formula":"=SUM(B2:B3)","value":75},null]}}}
```

The budget is in the sheet: two items and a total.

---

## Artifacts

### <a id="artifact-sheet-00000000-0000-0000-0000-00000000aaa1"></a>Budget Tracker.md

```markdown
# Budget Tracker

_Claude Sheets: [open on claude.ai](https://claude.ai/artifact/ExampleSheet0001)_

## Budget

| Item | Monthly cost | Notes |
|---|---|---|
| Stamp cards | 30 | Print run, "500 cards" |
| POS add-on | 45 | Line one<br>line two |
| Total | 75 |  |

## Notes

| Review monthly |
|---|

_Rebuilt from Claude's edits; some could not be replayed (sortRange), so the sheet on claude.ai may differ._

```

### <a id="artifact-sheet-00000000-0000-0000-0000-00000000aaa1-budget"></a>Budget Tracker - Budget.csv

```csv
Item,Monthly cost,Notes
Stamp cards,30,"Print run, ""500 cards"""
POS add-on,45,"Line one
line two"
Total,=SUM(B2:B3),

```

### <a id="artifact-sheet-00000000-0000-0000-0000-00000000aaa1-notes"></a>Budget Tracker - Notes.csv

```csv
Review monthly

```
