/** The fields that the API passes on as they are. */
export const FIELDS = {
  width: 512,
  height: 256,
  tileSize: 256,
  pageTiles: 2,
  focusLevelsUm: [-0.5, 0, 0.5],
  pixelsPerMicron: 8,
};

/** A slide.json with the field names of the real ones. */
export function manifest(changes = {}): string {
  return JSON.stringify({
    version: 2,
    codec: 'avif',
    ...FIELDS,
    regions: [],
    sourceOptics: { magnification: 60, numericalAperture: 0.8, immersionType: 'Air' },
    ...changes,
  });
}
