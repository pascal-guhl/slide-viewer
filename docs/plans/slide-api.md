# Slide API

Plan for the list of the slides and their tiles in `apps/api`. An agent proposed it after a trial
outside this repository, and I approved it before the first commit. The last two sections say what
changed after the review. The plan is not updated after the merge.

## Goal

The viewer gets a list of all slides, and every tile as a single AVIF file, from the same address as
the page. The key stays in the API. The math comes from `packages/pyramid`.

## Decisions

| Decision | Reason | Trade-off |
|---|---|---|
| The API looks for slides in the storage whenever the viewer asks for the list. | A new slide shows up without a restart. | About nine small requests each time. |
| It loads the index of a page once and keeps only start and length of the tiles in the nominal focus level. | An index has up to 130 KB, but only 10 KB of it are needed. Both slides together take about 6 MB of memory. | Other focus levels would need the files again. |
| If the storage fails, the answer is 503, for the list as well. | The viewer can tell a failure from a missing tile and ask again. | If one `slide.json` cannot be loaded, the whole list fails. |
| The AWS SDK repeats failed requests, with three attempts in all. After five seconds per request the API gives up. | This needs no code of our own. Without a limit the SDK would wait forever for a storage that says nothing. | The SDK repeats after every 5xx, not only after 503. The first tile after a start needs five requests in a row, so the worst case is 25 seconds. |
| If a setting is missing, the API does not start and names it. | The mistake shows up at the start, not with the first tile. | Without `.env`, `npm run dev` only gives you the web app. |
| The unit tests talk to a small server that answers like S3, not to a fake client. | A fake client would leave out the one file that knows the key. | The server only knows the few requests that the API sends. |
| Caddy opens a new connection to the API for every request. | The old version ends once all its connections are closed. Caddy kept some open, so Docker had to kill the old version after ten seconds, and the site did not answer for that long. | Every request takes about 0.2 ms longer. |

## Tests

- The list: more than one page, folders without `slide.json`, another version or codec, a missing
  field, a broken file, a storage that fails halfway.
- Tiles: the right focus level, the last tile of a page, absent tiles, an empty page, broken files,
  wrong coordinates, unknown slides.
- The storage: repeated requests, the time limit, at most 64 requests at a time, merged and cancelled
  requests, no key in the log or in an answer.
- 53 deliberate mistakes in the code. The tests found 52. The last one is a setting for uploads,
  which this API never does.
- Many requests, again with a server that answers like S3: 1296 tiles arrived complete, and 4000
  cancelled requests left no error in the log. During five version changes with three visitors none
  of 8283 answers got lost, and the longest one took 1.1 seconds.

`npm run test:contract` checks the list and compares start, length and pixel size of nine tiles with
the real storage. It needs the key, so it runs by hand and not in the pull request.

## Changed after the review

An agent review covered the code up to
[2076689](https://github.com/pascal-guhl/slide-viewer/commit/2076689), a second one the fixes. I
decided on each finding.

| Finding | Decision |
|---|---|
| The objective was missing in the list, because `slide.json` keeps it in `sourceOptics`. `npm run test:contract` found this, not the review. | Fixed in [9c21edd](https://github.com/pascal-guhl/slide-viewer/commit/9c21edd). |
| If a file in the storage was cut short or its index was wrong, the API sent half a tile or 204, and browsers would have kept that for a year. | Fixed in [3a55938](https://github.com/pascal-guhl/slide-viewer/commit/3a55938). The answer is 500. |
| If a connection was still open, the old version ran on until Docker killed it. | Fixed in [f0e3c77](https://github.com/pascal-guhl/slide-viewer/commit/f0e3c77). Closing idle connections in the API was not enough, because Caddy also keeps connections that never carried a request. |
| A slide with a missing field was in the list, but none of its tiles worked. Without the slash at the end of `S3_PREFIX` the list was empty. The log said nothing in both cases. | Fixed in [562412c](https://github.com/pascal-guhl/slide-viewer/commit/562412c) and [66decf9](https://github.com/pascal-guhl/slide-viewer/commit/66decf9). The slide is left out, and the log names the field. The API adds the slash. |
| `npm run deploy` said "Online" even with a wrong key. | Fixed in [ec320a1](https://github.com/pascal-guhl/slide-viewer/commit/ec320a1). It asks for the list as well. |
| The routes used the S3 client directly. An address in the test storage was written twice. | Fixed in [daa760e](https://github.com/pascal-guhl/slide-viewer/commit/daa760e) and [367e4fe](https://github.com/pascal-guhl/slide-viewer/commit/367e4fe). |
| The API rules promised too much about retries and did not say where the 503 comes from. The plan did not say that the five seconds are per request. | Fixed in [796e8a1](https://github.com/pascal-guhl/slide-viewer/commit/796e8a1), [9bcda1b](https://github.com/pascal-guhl/slide-viewer/commit/9bcda1b) and [58eb73e](https://github.com/pascal-guhl/slide-viewer/commit/58eb73e), text only. |
| A slide with two valid revisions is in the list twice. | The API stays as it is, because this does not happen in the real storage. `npm run test:contract` would report it ([9b64973](https://github.com/pascal-guhl/slide-viewer/commit/9b64973)). |
| The memory of the API grows by up to 5 MB with every revision that someone looks at. | Not changed. Every deploy starts the API again, and new revisions are rare. |
| If you go back to a version without the list, the deploy script reports a failure although that version runs. | Not changed. This only concerns versions from before this plan. |
| One wrong entry in an index makes all tiles of its page answer 500. | Not changed. Nobody can tell which entry is the wrong one. None of the 637 index files in the storage has one. |
| If a file ends before the tile starts, the answer is 503 instead of 500. | Not changed. Browsers do not store it, and the log shows the reason. |
| No test notices if someone takes `keepalive off` out of the Caddyfile. | Not changed. The problem only shows up sometimes, so a test would not be reliable. |
| A slide without an objective is left out, although its tiles could be shown. | Not changed. Both slides have one. |

## A new structure before the merge

After both reviews I asked for a structure that can stay as it is when the web app comes:

- Every topic has a folder. Types, fixed values, test data and test helpers lie in files of their own.
- `packages/api-contract` has the addresses, the status codes and the type of a slide. The web app and
  the browser tests will use the same ones.
- Fixed values with a meaning have a name. Only `app.ts` and the routes know Fastify, only
  `s3-client.ts` knows the AWS SDK.
- A test takes addresses and made-up data from one place, and spells out what it expects.
- `CLAUDE.md` has the rules, and ESLint checks most of them.

[These changes](https://github.com/pascal-guhl/slide-viewer/compare/3cb039a...54ffb57) leave the
answers of the API as they were. The old and the new version answered 1567 requests in the same way
and asked the storage for the same files. 70 more deliberate mistakes showed two gaps in the tests:
the time limit for the list and the message for a missing tile. Both have a test now.

Two agent reviews of this part had 14 findings. One was important: after a change of the log, the API
would have ended as soon as nobody read it any more
([ec758f2](https://github.com/pascal-guhl/slide-viewer/commit/ec758f2)).
One stays as it is: the health status lies in the shared package, although only the API needs it so
far. The others are fixed.
