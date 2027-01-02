export type Page = {
  readonly px: number;
  readonly py: number;
  readonly columns: number;
  readonly rows: number;
};

/** The bytes of a tile in the .bin file. */
export type ByteRange = { readonly start: number; readonly length: number };
