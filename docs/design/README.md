# docs/design

Images for the design documents. Edit the sources in `src/`, then regenerate the PNGs from the repository root:

```bash
python3 docs/design/src/er_diagram.py      # rebuild er-diagram.svg from the field list
node docs/design/src/render.js             # all PNGs (needs Playwright with Chromium)
node docs/design/src/render.js wf-03       # just one
```

| File | Gantt | Used in |
|---|---|---|
| `architecture.png` | 2.3 | [architecture.md](../architecture.md) |
| `er-diagram.png` | 2.3 | [database-schema.md](../database-schema.md) |
| `user-flows.png`, `wf-01` … `wf-08` | 2.4 | [wireframes.md](../wireframes.md) |

Wireframes use placeholder names (Customer A, Staff A, $0,000) only, never data from the register.

`er_diagram.py` writes `src/er-diagram.svg`; the other SVGs and the wireframe HTML are edited by hand.
