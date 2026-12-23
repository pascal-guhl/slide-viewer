# Web app rules

Folders in src/app: state (NgRx), slide-list, viewer (page and input), loader, renderer
(WebGPU, tile.wgsl), shared/ui.

## State
- NgRx Store is the only source for catalog, selection, camera, viewport, tile status, errors.
- State and actions survive JSON.parse(JSON.stringify(x)) unchanged. No Map, Set, Date, Error,
  ImageBitmap or GPU objects.
- Derive with selectors. Never store what a selector can compute.
- At most one camera action per animation frame.
- Every evicted texture is reported back to the store.
- Components dispatch actions and read with selectSignal. No subscribe in components.

## Angular
- Zoneless and OnPush are the default: write neither `standalone` nor `changeDetection`.
- inject() instead of constructor parameters. Templates reference names only.
- Subscriptions in services end with takeUntilDestroyed().

## WebGPU
- Create textures and buffers once and reuse them. No read-back while drawing.
- Draw only when something changed, at most once per frame.
- Close every ImageBitmap after the upload.
- Sample edge tiles only up to half a texel before their edge.
- Compute positions relative to the camera in doubles, then pass float32.
- Handle a missing adapter and device.lost.

## Styles
- Global styles go into two folders of src/styles, a 7-1 structure cut down to this app. base holds
  the reset, the tokens on :root and element defaults. utils holds breakpoints and mixins, which
  produce no CSS of their own.
- main.scss only lists the files in base with `@use`. A component loads utils at most: with base,
  every component would ship that CSS again.
- Component styles sit in the component's own .scss file. Stylelint does not see inline styles.
- BEM, the block is the component: .slide-card, .slide-card__title, .slide-card--selected. Nest for
  states and elements (&:hover, &__title), not to repeat the template.
- Colours, spacing and target sizes come from the tokens. Colour literals appear only there.
- Controls move only on :active. Hover changes their colours.

## User interface
- Placeholder after 150 ms. Content on screen stays during a reload.
- Errors say what happened and offer a retry. Aborted requests are not errors.
- The browser console shows real errors only, so no aborted requests and no missing tiles.
- Text contrast 7:1, visible focus, usable by keyboard alone, targets of 44 x 44 px, reduced
  motion respected.
