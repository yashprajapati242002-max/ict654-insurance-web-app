# docs/design

Images for the design documents. Edit the sources in `src/`, then regenerate the PNGs from the repository root:

```bash
python3 docs/design/src/er_diagram.py      # rebuild er-diagram.svg from the field list
node docs/design/src/render.js             # architecture, ER diagram, user flows (needs Playwright with Chromium)
```

| File | Gantt | Used in |
|---|---|---|
| `architecture.png` | 2.3 | [architecture.md](../architecture.md) |
| `er-diagram.png` | 2.3 | [database-schema.md](../database-schema.md) |
| `user-flows.png`, `wf-01` … `wf-08` (screenshots) | 2.4 | [wireframes.md](../wireframes.md) |

The `wf-*.png` screens are high-fidelity design prototypes on the fake register (1600 px wide); `screens/` holds the Leads and Import prototype pages in React and Tailwind. `build-*.png` are screenshots of the running build. `risk-heatmap.png` and `burnup.png` come from `docs/pm/charts.py`. No real customer data appears anywhere.

`er_diagram.py` writes `src/er-diagram.svg`; the other SVGs are edited by hand.
