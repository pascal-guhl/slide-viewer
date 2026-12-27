const FOCUS_LEVELS = 25;
const NOMINAL_LEVEL = 12;

// The focus distances are invented. Only their number and the position of 0 matter.
const TILING = {
  tileSize: 256,
  pageTiles: 36,
  focusLevelsUm: Array.from({ length: FOCUS_LEVELS }, (_, index) => index - NOMINAL_LEVEL),
};

export const RATPAW = { name: 'RatPaw', width: 237824, height: 130048, ...TILING };
export const MALARIA = { name: 'Malaria', width: 69376, height: 55808, ...TILING };
