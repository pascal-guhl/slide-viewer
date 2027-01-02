import { once } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, RequestListener } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { startStorage } from '../fake-storage/fake-storage.ts';
import { StorageError } from '../storage-error.ts';
import type { S3 } from '../storage.types.ts';
import { busy, text } from './s3-client.test-helpers.ts';
import { createS3 } from './s3-client.ts';

describe('folders', () => {
  it('follows the list to its last page', async () => {
    const { s3, requests } = await startStorage({ 'A/1/x': '', 'B/1/x': '', 'B/2/x': '' });
    expect(await s3.folders('')).toEqual(['A', 'B']);
    expect(await s3.folders('B/')).toEqual(['1', '2']);
    expect(requests).toEqual(['', '', 'B/', 'B/']);
  });

  it('is empty if nothing is there', async () => {
    const { s3 } = await startStorage();
    expect(await s3.folders('')).toEqual([]);
  });
});

describe('read', () => {
  it('gets a whole file and parts of it at the same time', async () => {
    const { s3 } = await startStorage({ 'A/file': 'abcdef' });
    const part = (start: number, length: number) => s3.read('A/file', { range: { start, length } });
    const results = await Promise.all([s3.read('A/file'), part(1, 3), part(1, 1)]);
    expect(results.map(text)).toEqual(['abcdef', 'bcd', 'b']);
  });

  it('gives undefined for a file that does not exist', async () => {
    const { s3 } = await startStorage();
    expect(await s3.read('A/file')).toBeUndefined();
  });

  it('fails if the storage sends the whole file instead of a part', async () => {
    const { s3, answers } = await startStorage();
    answers.push((_, response) => response.end('abcdef'));
    await expect(s3.read('A/file', { range: { start: 1, length: 3 } })).rejects.toThrow(
      new StorageError('A/file: the whole file instead of a part'),
    );
  });

  it('tries again when the storage is busy', async () => {
    const { s3, answers, requests } = await startStorage({ 'A/file': 'abcdef' });
    answers.push(busy, busy);
    expect(text(await s3.read('A/file'))).toBe('abcdef');
    expect(requests).toHaveLength(3);
  });

  it('gives up after three attempts', async () => {
    const { s3, answers, requests } = await startStorage({ 'A/file': 'abcdef' });
    answers.push(busy, busy, busy);
    await expect(s3.read('A/file')).rejects.toThrow(
      new StorageError('A/file: ServiceUnavailable 503'),
    );
    expect(requests).toHaveLength(3);
  });

  it('sends identical requests only once', async () => {
    const { s3, requests } = await startStorage({ 'A/file': 'abcdef' });
    const results = await Promise.all([s3.read('A/file'), s3.read('A/file')]);
    expect(results.map(text)).toEqual(['abcdef', 'abcdef']);
    expect(requests).toEqual(['A/file']);
  });

  it('ends the request to the storage when it is cancelled', async () => {
    const { s3, answers } = await startStorage();
    const cancel = new AbortController();
    const closed = Promise.withResolvers<unknown>();
    answers.push((_, response) => {
      response.on('close', closed.resolve);
      cancel.abort();
    });
    await expect(s3.read('A/file', { signal: cancel.signal })).rejects.toThrow('cancelled');
    await closed.promise;
  });

  it('has at most 64 requests under way', async () => {
    const { s3, answers, requests } = await startStorage();
    const waiting: (() => void)[] = [];
    const wait: RequestListener = (_, response) => void waiting.push(() => response.end());
    const answerAll = () => waiting.splice(0).forEach((answer) => answer());
    answers.push(...Array.from({ length: 100 }, () => wait));
    const results = Promise.all(Array.from({ length: 100 }, (_, i) => s3.read(`A/${i}`)));
    await vi.waitUntil(() => requests.length === 64);
    // Time for one more to arrive.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(requests).toHaveLength(64);
    answerAll();
    await vi.waitUntil(() => requests.length === 100);
    answerAll();
    await results;
  });

  it('keeps the key and the signature out of its errors', async () => {
    const { s3, answers } = await startStorage();
    answers.push(({ headers }, response) => {
      response.writeHead(403).end(`<Error><Code>SignatureDoesNotMatch</Code>
        <Message>${headers.authorization}</Message>
        <AWSAccessKeyId>invented-key-id</AWSAccessKeyId></Error>`);
    });
    const error: unknown = await s3.read('A/file').catch((reason: unknown) => reason);
    expect(error).toEqual(new StorageError('A/file: SignatureDoesNotMatch 403'));
    expect(Object.keys(error as StorageError)).toEqual([]);
  });
});

it.each([
  ['A/file', (s3: S3) => s3.read('A/file')],
  ['list A/', (s3: S3) => s3.folders('A/')],
])('gives up at the time limit: %s', async (what, ask) => {
  const limit = new AbortController();
  const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(limit.signal);
  onTestFinished(() => timeout.mockRestore());
  const { s3, answers } = await startStorage();
  answers.push(() => limit.abort());
  await expect(ask(s3)).rejects.toThrow(new StorageError(`${what}: no answer within 5000 ms`));
  expect(timeout).toHaveBeenCalledWith(5000);
});

describe('settings', () => {
  it.each(['S3_ENDPOINT', 'S3_BUCKET', 'S3_ACCESS_KEY_ID'])('needs %s', async (name) => {
    const { environment } = await startStorage();
    expect(() => createS3({ ...environment, [name]: '' })).toThrow(`${name} is missing`);
  });

  it('accepts S3_PREFIX without the slash at the end', async () => {
    const { environment } = await startStorage({ 'A/file': 'abcdef' });
    const s3 = createS3({ ...environment, S3_PREFIX: 'slides' });
    expect(await s3.folders('')).toEqual(['A']);
    expect(text(await s3.read('A/file'))).toBe('abcdef');
  });

  it('asks for no checksums, because the storage is not from AWS', async () => {
    const { s3, server } = await startStorage();
    void s3.read('A/file');
    const [request] = (await once(server, 'request')) as [IncomingMessage];
    expect(request.headers).not.toHaveProperty('x-amz-checksum-mode');
  });

  it('takes the key from the secret file first', async () => {
    const { environment, server } = await startStorage();
    const folder = mkdtempSync(join(tmpdir(), 'secret-'));
    onTestFinished(() => rmSync(folder, { recursive: true }));
    const file = join(folder, 'key');
    writeFileSync(file, 'from-the-file\n');
    const s3 = createS3({ ...environment, S3_ACCESS_KEY_ID_FILE: file });
    void s3.read('A/file');
    const [request] = (await once(server, 'request')) as [IncomingMessage];
    expect(request.headers.authorization).toContain('Credential=from-the-file/');

    writeFileSync(file, '\n');
    expect(() => createS3({ ...environment, S3_ACCESS_KEY_ID_FILE: file })).toThrow(
      'S3_ACCESS_KEY_ID is missing',
    );
  });
});
