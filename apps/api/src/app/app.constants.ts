/** The settings of the API. The container image sets PORT, API_HOST and SITE_ROOT. */
export const SETTING = {
  API_PORT: 'API_PORT',
  PORT: 'PORT',
  API_HOST: 'API_HOST',
  SITE_ROOT: 'SITE_ROOT',
} as const;
export const DEFAULT_PORT = 3000;
export const DEFAULT_HOST = 'localhost';

export const LOG_LEVEL = 'warn';
