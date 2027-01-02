# Slide viewer

Angular 22 viewer for tiled microscope slides, drawn with WebGPU. A small Fastify API
signs all S3 requests. Code, comments and docs are in English.

| Before you change ... | Read |
|---|---|
| apps/web | apps/web/CLAUDE.md |
| apps/api | apps/api/CLAUDE.md |
| e2e | e2e/CLAUDE.md |

## Architecture
- Workspaces share code only through packages: pyramid has the math of the tiles, api-contract the
  addresses and status codes of the API and the type of a slide. Pure functions, no I/O, no
  framework.
- architecture/slide-viewer.c4 shows how the parts connect. If a change departs from it, say so in
  your summary.

## Commands
- `npm run dev`: web app and API together. Ports come from WEB_PORT (4200) and API_PORT (3000).
- `npm run check`: format, lint, types, unit tests and the LikeC4 model. The pre-commit hook
  runs it too.
- `npm run build`: everything into dist/. `npm run e2e`: Playwright, port from E2E_PORT (4321).

## Working rules
- Ask until the requirements are clear. Say so if there is a better solution.
- One topic per branch. Commits: `type(scope): short description` with feat, fix, refactor,
  test, style, docs or chore. Commit in small steps.
- Never push, never deploy and never open or merge a pull request. The maintainer does that.
- Stage by path. No rebase, no reset --hard, no --no-verify.
- A result has a test count. "Green" without a number is not a result.
- A failing test gets its cause fixed and stays enabled.
- Test behaviour at the lowest layer that can catch the bug. No snapshots.
- Unit tests are `*.test.ts` beside the code and import from vitest. `*.spec.ts` belongs to
  Playwright, so replace the one that `ng generate` creates.
- TypeScript stays at 6.0.x. Angular 22.3 does not accept 7.
- packages/pyramid, the store model, tile.wgsl and s3-client.ts are the core. Name every
  change to them in your summary, with the reason and the test that covers it.

## TypeScript
- strict, no any, `type` instead of `interface`, readonly data.
- Names are spelled out: `rows`, not `r`. Only the tile coordinates z, x, y, px and py stay short.
- A fixed set of values is an `as const` object with a derived type. `enum` does not compile here.

  ```ts
  export const LOAD_STATUS = { LOADING: 'loading', READY: 'ready', FAILED: 'failed' } as const;
  export type LoadStatus = (typeof LOAD_STATUS)[keyof typeof LOAD_STATUS];
  ```

- No hard-coded strings in logic: a string that code compares or needs twice is a named constant
  in the folder that owns it. So are limits, delays and other tuning numbers. ESLint checks
  numbers and compared strings, except in tests.
- Fixed UI text stays in the template. There is one language and no translation layer.

## Secrets
- S3 keys live in .env locally and in secret files on the server. Never print, log or
  commit them. Only `npm run dev` and `npm run test:contract` need them.
- This repository is public: no credentials, no slide data, no third-party documents.

## Data format
- M = ceil(log2(max(width, height))), scale = 2^(M - z). Level size = ceil(size / scale),
  columns = ceil(level width / T), rows likewise. T, P, F and f come from slide.json
  (tileSize, pageTiles, number of focusLevelsUm, position of 0 in it), never from the code.
- Slots run column by column: ((x % P) * r + (y % P)) * F + f. r is the row count of the page.
- A tile ends at the next present offset, not at the next slot. The extra word at the end of
  the index is the length of the last present tile. 0xffffffff means absent.
- `regions` marks where all focus planes exist. The nominal plane is complete.
  Never filter visible tiles by regions.
- Tiles at the right and bottom edge are smaller than T pixels. Level sizes are rounded up,
  so cut tile rectangles at the edge of the slide.
