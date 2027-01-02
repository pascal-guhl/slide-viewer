import { expect, it, vi } from 'vitest';
import { mergeRequests } from './merge-requests.ts';

const setUp = () => {
  const answer = Promise.withResolvers<string>();
  const stops: AbortSignal[] = [];
  const start = vi.fn((stop: AbortSignal) => {
    stops.push(stop);
    return answer.promise;
  });
  const request = mergeRequests<string>();
  return {
    start,
    stops,
    answer: answer.resolve,
    ask: (key: string, signal = new AbortController().signal) => request(key, signal, start),
  };
};

it('starts identical requests only once while they run', async () => {
  const { ask, start, answer } = setUp();
  const results = Promise.all([ask('a'), ask('a'), ask('b')]);
  expect(start).toHaveBeenCalledTimes(2);
  answer('bytes');
  expect(await results).toEqual(['bytes', 'bytes', 'bytes']);
  await ask('a');
  expect(start).toHaveBeenCalledTimes(3);
});

it('goes on while somebody still waits', async () => {
  const { ask, stops, answer } = setUp();
  const cancel = new AbortController();
  const cancelled = ask('a', cancel.signal);
  const other = ask('a');
  cancel.abort();
  await expect(cancelled).rejects.toThrow('cancelled');
  expect(stops.map((stop) => stop.aborted)).toEqual([false]);
  answer('bytes');
  expect(await other).toBe('bytes');
});

it('stops when nobody waits any more, and the next request starts anew', async () => {
  const { ask, stops, answer } = setUp();
  const cancel = new AbortController();
  const cancelled = ask('a', cancel.signal);
  cancel.abort();
  await expect(cancelled).rejects.toThrow('cancelled');
  const next = ask('a');
  expect(stops.map((stop) => stop.aborted)).toEqual([true, false]);
  answer('bytes');
  expect(await next).toBe('bytes');
});

it('does not start for somebody who has already cancelled', async () => {
  const { ask, start } = setUp();
  await expect(ask('a', AbortSignal.abort())).rejects.toThrow('aborted');
  expect(start).not.toHaveBeenCalled();
});
