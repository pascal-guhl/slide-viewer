import type { TileId } from '@slide-viewer/pyramid';
import { API_ROUTE } from './routes.constants.ts';
import type { Slide } from '../slide/slide.types.ts';

/** The address of a tile: API_ROUTE.TILE with the values in place of the names. */
export const tilePath = (
  { id, revision }: Pick<Slide, 'id' | 'revision'>,
  { z, x, y }: TileId,
): string => {
  const values = { id, revision, z, x, y };
  return API_ROUTE.TILE.replace(/:(\w+)/g, (_, name: keyof typeof values) =>
    encodeURIComponent(values[name]),
  );
};
