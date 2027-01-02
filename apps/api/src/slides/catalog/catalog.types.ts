import type { Slide } from '@slide-viewer/api-contract';
import type { SlideGeometry } from '@slide-viewer/pyramid';

/** The fields of slide.json that the API needs. */
export type Manifest = SlideGeometry & {
  readonly version: number;
  readonly codec: string;
  readonly pixelsPerMicron: number;
  readonly sourceOptics: { readonly magnification: number; readonly immersionType: string };
};

export type Catalog = {
  /** Asks the storage every time, so a new slide shows up without a restart. */
  readonly list: () => Promise<readonly Slide[]>;
  /** Looks in the last list. Only the first call asks the storage. */
  readonly find: (id: string, revision: string) => Promise<Slide | undefined>;
};
