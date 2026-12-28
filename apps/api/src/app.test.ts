import { once } from 'node:events';
import { connect, type AddressInfo, type Socket } from 'node:net';
import { expect, it, vi } from 'vitest';
import { buildApp } from './app.ts';
import { EMPTY_STORAGE } from './fake-storage.ts';

it('GET /healthz answers 200 with status ok', async () => {
  const response = await buildApp({ s3: EMPTY_STORAGE }).inject({ method: 'GET', url: '/healthz' });
  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({ status: 'ok' });
});

it('still answers a request that arrives while it shuts down', async () => {
  const app = buildApp({ s3: EMPTY_STORAGE });
  await app.listen({ port: 0, host: '127.0.0.1' });
  const socket = connect((app.server.address() as AddressInfo).port, '127.0.0.1');
  // The empty line at the end is missing, so the request is under way when close() comes.
  socket.write('GET /healthz HTTP/1.1\r\nHost: localhost\r\n');
  const [received] = (await once(app.server, 'connection')) as [Socket];
  await vi.waitUntil(() => received.bytesRead > 0);

  const closed = app.close();
  socket.write('\r\n');
  const [answer] = (await once(socket, 'data')) as [Buffer];
  await closed;
  expect(answer.toString()).toContain('200 OK');
});

it('ends with the last answer, even if the client keeps its connection open', async () => {
  let closed: Promise<void> | undefined;
  const folders = async () => {
    closed = app.close();
    await vi.waitUntil(() => !app.server.listening);
    return [];
  };
  const app = buildApp({ s3: { ...EMPTY_STORAGE, folders } });
  const address = await app.listen({ port: 0, host: '127.0.0.1' });
  const response = await fetch(`${address}/api/slides`);
  expect(await response.json()).toEqual([]);
  await closed;
});
