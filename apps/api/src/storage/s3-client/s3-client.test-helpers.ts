export function text(bytes?: Uint8Array): string | undefined {
  return bytes && Buffer.from(bytes).toString();
}
