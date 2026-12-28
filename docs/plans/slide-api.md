# Slide API

Plan for the list of the slides and their tiles in `apps/api`. An agent proposed it after a trial
outside this repository, and I approved it before the first commit.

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
