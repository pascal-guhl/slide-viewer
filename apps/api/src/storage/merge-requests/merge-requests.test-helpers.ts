import { vi } from 'vitest';
import { mergeRequests } from './merge-requests.ts';

/** `ask` sends a request. `answer` ends all of them. `stops` has the signal of every one that began. */
export const setUp = () => {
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
