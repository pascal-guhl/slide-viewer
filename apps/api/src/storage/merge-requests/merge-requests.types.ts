export type Running<Result> = {
  readonly result: Promise<Result>;
  readonly stop: AbortController;
  waiting: number;
};

export type Start<Result> = (stop: AbortSignal) => Promise<Result>;
