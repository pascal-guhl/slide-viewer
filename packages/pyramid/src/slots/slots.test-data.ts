export const ABSENT = 0xffffffff;

/** The bytes of an index file: one offset per slot, then the extra word. */
export const indexFile = (...words: readonly number[]): Uint8Array => {
  const view = new DataView(new ArrayBuffer(words.length * 4));
  words.forEach((word, position) => {
    view.setUint32(position * 4, word, true);
  });
  return new Uint8Array(view.buffer);
};
