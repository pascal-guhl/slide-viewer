import { once } from 'node:events';
import { createServer, type RequestListener } from 'node:http';
import type { AddressInfo } from 'node:net';
import { HTTP_STATUS } from '@slide-viewer/api-contract';
import { onTestFinished } from 'vitest';
import { createS3, type S3 } from '../s3-client/s3-client.ts';

const PREFIX = 'slides/';
/** Requests only carry a path, and URL needs a full address. */
const ANY_HOST = 'http://storage';

/** For tests that need no slides. */
export const EMPTY_STORAGE: S3 = {
  folders: () => Promise.resolve([]),
  read: () => Promise.resolve(undefined),
};

/** A storage that answers like S3 on this computer. Every list page has only one folder. */
export const startStorage = async (files: Readonly<Record<string, Uint8Array | string>> = {}) => {
  /** Path and range of every request so far. */
  const requests: string[] = [];
  /** Special answers for the next requests, undefined for a normal one. */
  const answers: (RequestListener | undefined)[] = [];

  const listPage = (query: URLSearchParams): string => {
    const prefix = query.get('prefix') ?? '';
    const inside = Object.keys(files)
      .filter((path) => `${PREFIX}${path}`.startsWith(prefix))
      .map((path) => `${PREFIX}${path}`.slice(prefix.length));
    const folders = [...new Set(inside.map((path) => path.replace(/\/.*/, '/')))];
    const page = Number(query.get('continuation-token') ?? 0);
    const folder = folders[page];
    const more = page + 1 < folders.length;
    return `<ListBucketResult>
      ${folder ? `<CommonPrefixes><Prefix>${prefix}${folder}</Prefix></CommonPrefixes>` : ''}
      <IsTruncated>${more}</IsTruncated>
      ${more ? `<NextContinuationToken>${page + 1}</NextContinuationToken>` : ''}
    </ListBucketResult>`;
  };

  const answer: RequestListener = (request, response) => {
    const { pathname, searchParams } = new URL(request.url ?? '', ANY_HOST);
    const file = files[pathname.slice(`/bucket/${PREFIX}`.length)];
    const [, first, last] = /^bytes=(\d+)-(\d+)$/.exec(request.headers.range ?? '') ?? [];
    if (searchParams.has('list-type')) response.end(listPage(searchParams));
    else if (file === undefined) {
      response.writeHead(HTTP_STATUS.NOT_FOUND).end('<Error><Code>NoSuchKey</Code></Error>');
    } else if (first === undefined) response.end(file);
    else {
      const part = Buffer.from(file).subarray(Number(first), Number(last) + 1);
      response.writeHead(HTTP_STATUS.PARTIAL_CONTENT).end(part);
    }
  };

  const server = createServer((request, response) => {
    const { pathname, searchParams } = new URL(request.url ?? '', ANY_HOST);
    const path = searchParams.get('prefix') ?? pathname.slice('/bucket/'.length);
    requests.push([path.slice(PREFIX.length), request.headers.range].join(' ').trim());
    (answers.shift() ?? answer)(request, response);
  });
  await once(server.listen(0, '127.0.0.1'), 'listening');
  onTestFinished(() => {
    server.close();
    server.closeAllConnections();
  });

  const environment = {
    S3_ENDPOINT: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    S3_REGION: 'test',
    S3_BUCKET: 'bucket',
    S3_PREFIX: PREFIX,
    S3_ACCESS_KEY_ID: 'invented-key-id',
    S3_SECRET_ACCESS_KEY: 'invented-secret',
  };
  return { s3: createS3(environment), environment, requests, answers, server };
};
