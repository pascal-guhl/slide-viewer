import { manifest } from '../slides.test-data.ts';

const ABSENT = 0xffffffff;

function index(...words: number[]) {
  return new Uint8Array(new Uint32Array(words).buffer);
}

/** Level 9 has two tiles with three focus levels each, the levels below have one tile. */
export const PAW = {
  'Paw/r1/slide.json': manifest(),
  'Paw/r1/z9/0/0.idx': index(0, 2, 5, 9, 11, ABSENT, 6),
  'Paw/r1/z9/0/0.bin': 'aabbbccccddeeeeee',
  'Paw/r1/z8/0/0.idx': index(ABSENT, ABSENT, 0, 4),
  'Paw/r1/z7/0/0.idx': index(ABSENT),
  'Paw/r1/z6/0/0.idx': index(0),
  'Paw/r1/z4/0/0.idx': index(5, 5, 3, 4),
  'Paw/r1/z4/0/0.bin': 'aaabbccc',
  'Paw/r1/z3/0/0.idx': index(0, 5, 5, 4),
  'Paw/r1/z2/0/0.idx': index(ABSENT, 0, ABSENT, 4),
  'Paw/r1/z2/0/0.bin': 'aaa',
};
