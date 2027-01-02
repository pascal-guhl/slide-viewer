import type { Slide } from '@slide-viewer/api-contract';
import type { SlideGeometry } from '@slide-viewer/pyramid';

const VERSION = 2;
const CODEC = 'avif';

/** The fields of slide.json that the API needs. */
export type Manifest = SlideGeometry & {
  readonly version: number;
  readonly codec: string;
  readonly pixelsPerMicron: number;
  readonly sourceOptics: { readonly magnification: number; readonly immersionType: string };
};

/** Takes only the fields that the web app gets. Throws if the viewer cannot show the slide. */
export const toSlide = (id: string, revision: string, manifest: Manifest): Slide => {
  const { version, codec, width, height, tileSize, pageTiles, focusLevelsUm } = manifest;
  if (version !== VERSION) throw new Error(`version is ${version}, not ${VERSION}`);
  if (codec !== CODEC) throw new Error(`codec is ${codec}, not ${CODEC}`);
  const { pixelsPerMicron, sourceOptics } = manifest;
  const { magnification, immersionType } = sourceOptics;
  const fields = { width, height, tileSize, pageTiles, focusLevelsUm, pixelsPerMicron };
  for (const [name, value] of Object.entries({ ...fields, magnification, immersionType })) {
    if (!value) throw new Error(`${name} is missing`);
  }
  if (!focusLevelsUm.includes(0)) throw new Error('focusLevelsUm has no nominal level');
  const objective = { magnification, immersion: immersionType };
  return { id, name: id, revision, ...fields, objective };
};
