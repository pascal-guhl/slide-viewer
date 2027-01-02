import type { Slide } from '@slide-viewer/api-contract';
import { NOMINAL_FOCUS_UM } from '../slides.constants.ts';
import { SUPPORTED } from './catalog.constants.ts';
import type { Manifest } from './catalog.types.ts';

/** Takes only the fields that the web app gets. Throws if the viewer cannot show the slide. */
export const toSlide = (id: string, revision: string, manifest: Manifest): Slide => {
  const { version, codec, width, height, tileSize, pageTiles, focusLevelsUm } = manifest;
  const { VERSION, CODEC } = SUPPORTED;
  if (version !== VERSION) throw new Error(`version is ${version}, not ${VERSION}`);
  if (codec !== CODEC) throw new Error(`codec is ${codec}, not ${CODEC}`);
  const { pixelsPerMicron, sourceOptics } = manifest;
  const { magnification, immersionType } = sourceOptics;
  const fields = { width, height, tileSize, pageTiles, focusLevelsUm, pixelsPerMicron };
  const needed = { ...fields, magnification, immersionType };
  const missing = Object.entries(needed).find(([, value]) => !value);
  if (missing) throw new Error(`${missing[0]} is missing`);
  if (!focusLevelsUm.includes(NOMINAL_FOCUS_UM)) {
    throw new Error('focusLevelsUm has no nominal level');
  }
  const objective = { magnification, immersion: immersionType };
  return { id, name: id, revision, ...fields, objective };
};
