# Tile pyramid

Plan for `packages/pyramid`. An agent proposed it before there was any code, and I approved it. The
last section says what changed after the review. The plan is not updated after the merge.

## Goal

The API and the viewer need the same math: which tiles are in view, how large they are and where
their bytes lie. One package of pure functions does it for both, without network, browser or
dependencies. So the rules of the slide format can be tested with plain numbers.

## Decisions

| Decision | Reason | Trade-off |
|---|---|---|
| Zoom counts device pixels per image pixel. The size of the window stays in CSS pixels. | 100 % is one image pixel per screen pixel on every display. | The viewer has to multiply pointer distances by `devicePixelRatio`. |
| `byteRange` returns null only for a tile that is absent in the index. A slot outside the file throws. | A broken index must not look like an empty area of the slide. | Callers have to expect an error as well as null. |
| `visibleTiles` returns only tiles of the one level that suits the zoom, in no particular order. | What to load first is up to the loader and can change without touching the math. | The loader has to add the order and the coarser tiles itself. |

## Tests

- Slot and pixel size of nine tiles from both slides. The example from the slide format, level 10
  tile (3, 1), is not enough. It is the last tile of its page and keeps its slot even when rows and
  columns are mixed up.
- A made-up slide with another tile size, page size and number of focus levels, so none of these
  numbers can be fixed in the code.
- Made-up index files: absent tiles, the last tile, an empty page, a slot outside the file, an odd
  start in the buffer.
- Tiles and focus levels that do not exist.
- The level for 100 %, 50 %, a bit more than 50 % and both limits.
- The window: small, with pixel ratio 2, zoomed out, at the edge of the slide, around the whole slide
  and without a size.

Real index files are not covered here. `npm run test:contract` will compare start and length of the
nine tiles with the storage.

## Changed after the review

One agent review covered all of the code. A second one covered only the three places that the writing
agent was least sure about. I decided on each finding.

| Finding | Decision |
|---|---|
| For a tile that does not exist, `slotOf` returned the slot of another one. The viewer would have shown the wrong image without an error. | Fixed in [968d604](https://github.com/pascal-guhl/slide-viewer/commit/968d604). `pageOf` and `slotOf` throw. |
| Every index file of a single word counted as an empty page, a broken one as well. | Fixed in [5b180a3](https://github.com/pascal-guhl/slide-viewer/commit/5b180a3). Only the word `0xffffffff` does. |
| `byteRange` does not notice when the last word of an index is missing. | Not changed. Node already reports a transfer that stops early, so only a file that is broken in the storage could get there. |
