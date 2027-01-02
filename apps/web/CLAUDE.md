# Web app rules

## Architecture
Data flows one way: a page dispatches an action, the store changes, loader and renderer follow
selectors and report back with actions. Both packages are open to every folder.

| Folder in src/app | Owns | May import |
|---|---|---|
| state | actions, reducers, selectors, the effect that loads the catalog | no other folder |
| loader | tile requests: order, limit, retry, abort | state, TileTextures from renderer |
| renderer | WebGPU device, textures, tile.wgsl | state |
| slide-list, viewer | one page each: layout, input, canvas | every folder but the other page |
| shared/ui | buttons, messages, placeholder | no other folder |

Inside these folders, "Files and folders" in the root CLAUDE.md applies. So each part of the state
has its own: state/camera holds camera.actions.ts, camera.reducer.ts and camera.selectors.ts with
their types, constants and tests.

## State
- NgRx Store is the only source for catalog, selection, camera, viewport, tile status, errors.
- State and actions survive JSON.parse(JSON.stringify(x)) unchanged. No Map, Set, Date, Error,
  ImageBitmap or GPU objects.
- Actions are events and say what happened: `panned`, `tilesLoaded`, not `setCamera`.
- Derive with selectors. Never store what a selector can compute.
- At most one camera action per animation frame.
- Every evicted texture is reported back to the store.

## Components
- A page is smart: it binds the state to fields, dispatches actions and passes values down as inputs.

  ```ts
  readonly slides = this.store.selectSignal(selectSlides);
  ```

- A component in a ui folder is dumb: input() in, output() out, no Store, loader or renderer.
  shared/ui serves both pages, slide-list/ui and viewer/ui one page each.
- A button is the native element with an attribute, `button[app-button]`. A wrapper element would
  not pass on disabled, type or aria-label.
- Template and styles are separate .html and .scss files. Stylelint does not see inline styles.
- Templates reference names only.
- Zoneless and OnPush are the default: write neither `standalone` nor `changeDetection`.
- inject() instead of constructor parameters.

## Signals and RxJS
- Components use signals: no subscribe, no async pipe. To dispatch when an input changes, pass a
  function: `store.dispatch(() => slideOpened({ id: this.id() }))`.
- effect() only touches the DOM.
- Loader and renderer subscribe to store.select() with takeUntilDestroyed(). It emits inside the
  dispatch, so a pan is drawn in the same frame. An effect() runs after the paint.
- Tile requests are a queue. switchMap would cancel tiles that are still visible, mergeMap none.

## WebGPU
- Create textures and buffers once and reuse them. No read-back while drawing.
- Draw only when something changed, at most once per frame.
- Close every ImageBitmap: after the upload, or unused when its request was aborted. An abort does
  not stop the decoding.
- Sample edge tiles only up to half a texel before their edge.
- Compute positions relative to the camera in doubles, then pass float32.
- Handle a missing adapter and device.lost.

## Styles
- Global styles go into two folders of src/styles, a 7-1 structure cut down to this app. base holds
  the reset, the tokens on :root and element defaults. utils holds breakpoints and mixins, which
  produce no CSS of their own.
- main.scss only lists the files in base with `@use`. A component loads utils at most: with base,
  every component would ship that CSS again.
- BEM, the block is the component: .slide-card, .slide-card__title, .slide-card--selected. Nest for
  states and elements (&:hover, &__title), not to repeat the template.
- A block on the host element, such as a button, is styled with :host and :host(.button--quiet).
  Its own .button selector never matches the host.
- Colours, spacing and target sizes come from the tokens. Colour literals appear only there.
- Controls move only on :active. Hover changes their colours.

## User interface
- Placeholder after 150 ms. Content on screen stays during a reload.
- Errors say what happened and offer a retry. Aborted requests are not errors.
- The browser console shows real errors only, so no aborted requests and no missing tiles.
- Text contrast 7:1, visible focus, usable by keyboard alone, targets of 44 x 44 px, reduced
  motion respected.
