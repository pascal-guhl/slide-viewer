/** The status codes that the API answers with, next to 200. */
export const HTTP_STATUS = {
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  UNAVAILABLE: 503,
} as const;
