import type { ByteRange } from '@slide-viewer/pyramid';
import type { S3 } from './storage.types.ts';

/** The same client. `ranges` gets every part of a file that it reads. */
export const recordRanges = (s3: S3) => {
  const ranges: ByteRange[] = [];
  const read: S3['read'] = (path, options) => {
    if (options?.range) ranges.push(options.range);
    return s3.read(path, options);
  };
  return { ranges, s3: { ...s3, read } };
};

/** The box "ispe" holds the size. Its version and flags take the first four bytes. */
export const pixelSize = (avif: Buffer): string => {
  const content = avif.indexOf('ispe') + 'ispe'.length;
  return `${avif.readUInt32BE(content + 4)} x ${avif.readUInt32BE(content + 8)}`;
};
