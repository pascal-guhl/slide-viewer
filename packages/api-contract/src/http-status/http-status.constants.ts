/** The status codes that code in this repository sends or looks for. */
export const HTTP_STATUS = {
  NO_CONTENT: 204,
  PARTIAL_CONTENT: 206,
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  UNAVAILABLE: 503,
} as const;
