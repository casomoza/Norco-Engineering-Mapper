# Starter Program Planner (Public, Read-only)

This is a **no-login** starter web app that renders a term-by-term program map and GE **“Choose 1”** blocks.

## What it does
- Loads `data/bundle.json`.
- Renders terms and course cards.
- For GE placeholders (e.g., `RCCD_GE_3`, `RCCD_GE_4`, `RCCD_GE_6`), shows:
  - **Available** options in a searchable dropdown (local course code + title)
  - **Not yet available** options (collapsed by default, preview 5), alphabetized within each GE area, plus a Counseling message.
- Selections are **temporary** and reset on refresh.

## Run locally
Some browsers block `fetch()` when you open `index.html` directly.

### Python
```bash
cd starter_web_app
python -m http.server 8000
```
Open: http://localhost:8000

### VS Code
Use the “Live Server” extension.

## Deploy
Upload the `starter_web_app` folder to any static host (Azure Static Web Apps, GitHub Pages, etc.).

## Updating data
Replace files in `starter_web_app/data/` with a new export (same filenames).
