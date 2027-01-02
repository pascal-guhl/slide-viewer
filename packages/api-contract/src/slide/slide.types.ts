import type { SlideGeometry } from '@slide-viewer/pyramid';

/** A slide in the answer to API_ROUTE.SLIDES. */
export type Slide = SlideGeometry & {
  readonly id: string;
  readonly name: string;
  readonly revision: string;
  readonly pixelsPerMicron: number;
  readonly objective: { readonly magnification: number; readonly immersion: string };
};
