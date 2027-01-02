import { once } from 'node:events';
import {
  createServer,
  type IncomingMessage,
  type RequestListener,
  type ServerResponse,
} from 'node:http';
import type { AddressInfo } from 'node:net';
import { onTestFinished } from 'vitest';
import { createS3 } from '../s3-client/s3-client.ts';
import {
  ANY_HOST,
  BUCKET,
  HOST,
  PREFIX,
  QUERY,
  S3_STATUS,
  SETTINGS,
} from './fake-storage.constants.ts';
import type { Files } from './fake-storage.types.ts';

/** A special answer: the storage has too much to do. The SDK asks again. */
export function busy(_: IncomingMessage, response: ServerResponse): void {
  response.writeHead(S3_STATUS.UNAVAILABLE).end('<Error><Code>ServiceUnavailable</Code></Error>');
}

/** A special answer: the storage refuses the key. Like S3, it repeats the key ID and the signature. */
export function refuseKey({ headers }: IncomingMessage, response: ServerResponse): void {
  response.writeHead(S3_STATUS.FORBIDDEN).end(`<Error><Code>SignatureDoesNotMatch</Code>
    <Message>${headers.authorization}</Message>
    <AWSAccessKeyId>${SETTINGS.S3_ACCESS_KEY_ID}</AWSAccessKeyId></Error>`);
}

/** A storage that answers like S3 on this computer. Every list page has only one folder. */
export async function startStorage(files: Files = {}) {
  /** Path and range of every request so far. */
  const requests: string[] = [];
  /** Special answers for the next requests, undefined for a normal one. */
  const answers: (RequestListener | undefined)[] = [];

  const listPage = (query: URLSearchParams): string => {
    const prefix = query.get(QUERY.PREFIX) ?? '';
    const inside = Object.keys(files)
      .filter((path) => `${PREFIX}${path}`.startsWith(prefix))
      .map((path) => `${PREFIX}${path}`.slice(prefix.length));
    const folders = [...new Set(inside.map((path) => path.replace(/\/.*/, '/')))];
    const page = Number(query.get(QUERY.PAGE) ?? 0);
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
    const file = files[pathname.slice(`/${BUCKET}/${PREFIX}`.length)];
    const [, first, last] = /^bytes=(\d+)-(\d+)$/.exec(request.headers.range ?? '') ?? [];
    if (searchParams.has(QUERY.LIST)) response.end(listPage(searchParams));
    else if (file === undefined) {
      response.writeHead(S3_STATUS.NOT_FOUND).end('<Error><Code>NoSuchKey</Code></Error>');
    } else if (first === undefined) response.end(file);
    else {
      const part = Buffer.from(file).subarray(Number(first), Number(last) + 1);
      response.writeHead(S3_STATUS.PARTIAL_CONTENT).end(part);
    }
  };

  const server = createServer((request, response) => {
    const { pathname, searchParams } = new URL(request.url ?? '', ANY_HOST);
    const path = searchParams.get(QUERY.PREFIX) ?? pathname.slice(`/${BUCKET}/`.length);
    requests.push([path.slice(PREFIX.length), request.headers.range].join(' ').trim());
    (answers.shift() ?? answer)(request, response);
  });
  await once(server.listen(0, HOST), 'listening');
  onTestFinished(() => {
    server.close();
    server.closeAllConnections();
  });

  const { port } = server.address() as AddressInfo;
  const environment = { ...SETTINGS, S3_ENDPOINT: `http://${HOST}:${port}` };
  return { s3: createS3(environment), environment, requests, answers, server };
}
