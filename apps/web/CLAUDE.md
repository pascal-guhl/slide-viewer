# Web app rules

Folders in src/app: state (NgRx), slide-list, viewer (page and input), loader, renderer
(WebGPU, tile.wgsl), shared/ui. Tokens live in src/styles.

## State
- NgRx Store is the only source for catalog, selection, camera, viewport, tile status, errors.
- State and actions survive JSON.parse(JSON.stringify(x)) unchanged. No Map, Set, Date, Error,
  ImageBitmap or GPU objects.
- Derive with selectors. Never store what a selector can compute.
- At most one camera action per animation frame.
- Every evicted texture is reported back to the store.
- Components dispatch actions and read with selectSignal. No subscribe in components.

## TypeScript and Angular
- strict, no any, `type` instead of `interface`, readonly data.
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

## User interface
- Placeholder after 150 ms. Content on screen stays during a reload.
- Errors say what happened and offer a retry. Aborted requests are not errors.
- Colours, spacing and target sizes come from tokens. No colour literals in components.
- Text contrast 7:1, visible focus, targets of 44 x 44 px, reduced motion respected.
