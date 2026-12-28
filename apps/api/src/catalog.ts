import type { SlideGeometry } from '@slide-viewer/pyramid';
import type { FastifyBaseLogger } from 'fastify';
import type { S3 } from './s3-client.ts';

const VERSION = 2;
const CODEC = 'avif';

/** The fields of slide.json that the API needs. */
type Manifest = SlideGeometry & {
  readonly version: number;
  readonly codec: string;
  readonly pixelsPerMicron: number;
  readonly sourceOptics: { readonly magnification: number; readonly immersionType: string };
};

export type Slide = SlideGeometry & {
  readonly id: string;
  readonly name: string;
  readonly revision: string;
  readonly pixelsPerMicron: number;
  readonly objective: { readonly magnification: number; readonly immersion: string };
};

/** Takes only the fields that the web app gets. Throws if the viewer cannot show the slide. */
const toSlide = (id: string, revision: string, manifest: Manifest): Slide => {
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

export const createCatalog = (s3: S3, log: FastifyBaseLogger) => {
  let known: readonly Slide[] | undefined;
  let loading: Promise<readonly Slide[]> | undefined;

  const readSlide = async (id: string, revision: string): Promise<Slide | undefined> => {
    const path = `${id}/${revision}/slide.json`;
    const file = await s3.read(path);
    if (!file) return undefined;
    try {
      return toSlide(id, revision, JSON.parse(new TextDecoder().decode(file)) as Manifest);
    } catch (error) {
      log.warn(`Skipped ${path}: ${(error as Error).message}`);
      return undefined;
    }
  };

  const load = async (): Promise<readonly Slide[]> => {
    const ids = await s3.folders('');
    const slides = await Promise.all(
      ids.map(async (id) => {
        const revisions = await s3.folders(`${id}/`);
        return Promise.all(revisions.map((revision) => readSlide(id, revision)));
      }),
    );
    known = slides.flat().filter((slide) => slide !== undefined);
    return known;
  };

  /** Asks the storage every time, so a new slide shows up without a restart. */
  const list = (): Promise<readonly Slide[]> => {
    loading ??= load().finally(() => {
      loading = undefined;
    });
    return loading;
  };

  const find = async (id: string, revision: string): Promise<Slide | undefined> => {
    const slides = known ?? (await list());
    return slides.find((slide) => slide.id === id && slide.revision === revision);
  };

  return { list, find };
};

export type Catalog = ReturnType<typeof createCatalog>;
