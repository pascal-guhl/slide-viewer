# Slide viewer

**Live:** https://playgroundp.de (tested in ...)
**Architecture:** https://playgroundp.de/architecture/

Explore two microscope slides in the browser, from overview to full resolution.
Drawn with WebGPU, state in NgRx Store.

## Run it locally

You need Node.js 24.15 or a later 24 release, on macOS or Linux. On Windows use WSL. The API also
needs access to the slides: copy `.env.example` to `.env` and fill it in. Without it, only the web
app starts.

```sh
npm ci
npm run dev
```

Then open http://localhost:4200.

| Command | What it does |
|---|---|
| `npm run dev` | Web app on port 4200 and API on port 3000, both follow your changes |
| `npm run check` | Format, lint, types, unit tests and the architecture model |
| `npm test -w apps/web` | Unit tests of one folder, also `apps/api` and the two in `packages` |
| `npm run test:contract` | Checks the API with the real storage, needs `.env` |
| `npm run build` | Web app, API and architecture site, everything into `dist/` |
| `npm run e2e` | Browser tests. Run `npx playwright install --with-deps chromium` once before |
| `npm run arch` | Live preview of the architecture site on port 5173 |
| `npm run deploy` | Puts the newest commit of `main` online, needs access to the server |

`WEB_PORT`, `API_PORT` and `E2E_PORT` (4321) change the ports, for example
`WEB_PORT=4300 API_PORT=3100 npm run dev`.

## Decisions

## Measurements

| Measure | Value | Setup |
|---|---|---|

## Use of coding agents

Tools:
How to see it in the history: commits by agents carry a Co-Authored-By line.

### Written by hand

### Agent-generated, closely supervised or substantially rewritten

| Part | How I checked it | What I changed |
|---|---|---|

### Accepted with little or no human review

### One change an agent proposed

- Change:
- Proposal:
- How I checked it:
- What I saw:
- Kept, corrected, rejected:

## Limits
