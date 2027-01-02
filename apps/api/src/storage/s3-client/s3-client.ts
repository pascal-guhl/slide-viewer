import { GetObjectCommand, NoSuchKey, paginateListObjectsV2, S3Client } from '@aws-sdk/client-s3';
import { HTTP_STATUS } from '@slide-viewer/api-contract';
import { mergeRequests } from '../merge-requests/merge-requests.ts';
import { StorageError } from '../storage-error.ts';
import type { S3 } from '../storage.types.ts';
import { MAX_CONNECTIONS, TIME_LIMIT_MS } from './s3-client.constants.ts';
import type { Environment } from './s3-client.types.ts';
import { readSettings } from './s3-settings.ts';

/** Keeps only what is safe. The errors of the SDK can repeat the key ID and the signature. */
const reasonOf = (error: unknown): string => {
  const { name, code, $metadata } = error as Error & {
    readonly code?: string;
    readonly $metadata?: { readonly httpStatusCode?: number };
  };
  return [name, code, $metadata?.httpStatusCode].filter(Boolean).join(' ');
};

/** One limit for waiting, answering and the retries of the SDK together. */
const limited = async <Result>(
  what: string,
  action: (signal: AbortSignal) => Promise<Result>,
  stop = new AbortController().signal,
): Promise<Result> => {
  const limit = AbortSignal.timeout(TIME_LIMIT_MS);
  try {
    return await action(AbortSignal.any([stop, limit]));
  } catch (error) {
    if (error instanceof StorageError) throw error;
    const reason = limit.aborted ? `no answer within ${TIME_LIMIT_MS} ms` : reasonOf(error);
    throw new StorageError(`${what}: ${reason}`);
  }
};

export const createS3 = (environment: Environment): S3 => {
  const { bucket, prefix, endpoint, region, credentials } = readSettings(environment);
  const agent = { maxSockets: MAX_CONNECTIONS };
  const client = new S3Client({
    endpoint,
    region,
    credentials,
    // The storage is not from AWS and does not know the newer checksums.
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
    // Further requests wait for a free connection.
    requestHandler: { httpAgent: agent, httpsAgent: agent },
  });
  const merged = mergeRequests<Uint8Array | undefined>();

  const get = async (path: string, rangeHeader: string | undefined, abortSignal: AbortSignal) => {
    const file = { Bucket: bucket, Key: prefix + path, Range: rangeHeader };
    try {
      const { $metadata, Body } = await client.send(new GetObjectCommand(file), { abortSignal });
      // Otherwise the whole file is on its way, with all tiles and focus levels of the page.
      if (rangeHeader && $metadata.httpStatusCode !== HTTP_STATUS.PARTIAL_CONTENT) {
        throw new StorageError(`${path}: the whole file instead of a part`);
      }
      return await Body?.transformToByteArray();
    } catch (error) {
      if (error instanceof NoSuchKey) return undefined;
      throw error;
    }
  };

  return {
    folders: (path) =>
      limited(`list ${path}`, async (abortSignal) => {
        const query = { Bucket: bucket, Prefix: prefix + path, Delimiter: '/' };
        const names: string[] = [];
        for await (const page of paginateListObjectsV2({ client }, query, { abortSignal })) {
          for (const { Prefix = '' } of page.CommonPrefixes ?? []) {
            names.push(Prefix.slice(query.Prefix.length, -1));
          }
        }
        return names;
      }),
    read: (path, { range, signal = new AbortController().signal } = {}) => {
      const rangeHeader = range && `bytes=${range.start}-${range.start + range.length - 1}`;
      return merged(`${path} ${rangeHeader ?? ''}`, signal, (stop) =>
        limited(path, (abortSignal) => get(path, rangeHeader, abortSignal), stop),
      );
    },
  };
};
