import { once } from 'node:events';

type Running<Result> = {
  readonly result: Promise<Result>;
  readonly stop: AbortController;
  waiting: number;
};
type Start<Result> = (stop: AbortSignal) => Promise<Result>;

/**
 * Identical requests that run at the same time become one. Whoever cancels stops waiting at once,
 * but the request itself only stops when nobody waits for it any more.
 */
export const mergeRequests = <Result>() => {
  const running = new Map<string, Running<Result>>();

  const begin = (key: string, start: Start<Result>): Running<Result> => {
    const stop = new AbortController();
    const request = { result: start(stop.signal), stop, waiting: 0 };
    running.set(key, request);
    return request;
  };

  return async (key: string, signal: AbortSignal, start: Start<Result>): Promise<Result> => {
    signal.throwIfAborted();
    const request = running.get(key) ?? begin(key, start);
    request.waiting += 1;
    try {
      const cancelled = once(signal, 'abort').then(() => {
        throw new Error('cancelled');
      });
      return await Promise.race([request.result, cancelled]);
    } finally {
      request.waiting -= 1;
      if (request.waiting === 0) {
        // Whoever comes now needs a new request. This one is over or gets stopped.
        running.delete(key);
        request.stop.abort();
      }
    }
  };
};
