import { readFileSync } from 'node:fs';
import { GetObjectCommand, NoSuchKey, paginateListObjectsV2, S3Client } from '@aws-sdk/client-s3';
import { HTTP_STATUS } from '@slide-viewer/api-contract';
import type { ByteRange } from '@slide-viewer/pyramid';
import { mergeRequests } from '../merge-requests/merge-requests.ts';

const MAX_CONNECTIONS = 64;
const TIME_LIMIT_MS = 5_000;

type Environment = Readonly<Record<string, string | undefined>>;
type ReadOptions = {
  readonly range?: ByteRange | undefined;
  readonly signal?: AbortSignal | undefined;
};

/** Read access to the slides. All paths start below S3_PREFIX. */
export type S3 = {
  /** The names of the folders in a folder. Its path is empty or ends with a slash. */
  readonly folders: (path: string) => Promise<readonly string[]>;
  /** The bytes of a file or of a part of it, undefined if there is no such file. */
  readonly read: (path: string, options?: ReadOptions) => Promise<Uint8Array | undefined>;
};

/** The storage did not deliver. The message is safe to log and to send. */
export class StorageError extends Error {}

/** Keeps only what is safe. The errors of the SDK can repeat the key ID and the signature. */
const reasonOf = (error: unknown): string => {
  const { name, code, $metadata } = error as Error & {
    readonly code?: string;
    readonly $metadata?: { readonly httpStatusCode?: number };
  };
  return [name, code, $metadata?.httpStatusCode].filter(Boolean).join(' ');
};

const required = (name: string, value: string | undefined): string => {
  if (!value) throw new Error(`${name} is missing, see .env.example`);
  return value;
};

/** On the server the keys are files, see compose.yaml. */
const secret = (environment: Environment, name: string): string => {
  const file = environment[`${name}_FILE`];
  return required(name, file ? readFileSync(file, 'utf8').trim() : environment[name]);
};

export const createS3 = (environment: Environment): S3 => {
  const setting = (name: string) => required(name, environment[name]);
  const bucket = setting('S3_BUCKET');
  // Without the slash at the end the list of slides would be empty.
  const prefix = setting('S3_PREFIX').replace(/\/?$/, '/');
  const agent = { maxSockets: MAX_CONNECTIONS };
  const client = new S3Client({
    endpoint: setting('S3_ENDPOINT'),
    region: setting('S3_REGION'),
    credentials: {
      accessKeyId: secret(environment, 'S3_ACCESS_KEY_ID'),
      secretAccessKey: secret(environment, 'S3_SECRET_ACCESS_KEY'),
    },
    // The storage is not from AWS and does not know the newer checksums.
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
    // Further requests wait for a free connection.
    requestHandler: { httpAgent: agent, httpsAgent: agent },
  });
  const merged = mergeRequests<Uint8Array | undefined>();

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
