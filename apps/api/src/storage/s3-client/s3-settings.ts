import { readFileSync } from 'node:fs';
import { DELIMITER, FILE_SUFFIX, S3_SETTING } from './s3-client.constants.ts';
import type { Environment } from './s3-client.types.ts';

const required = (name: string, value: string | undefined): string => {
  if (!value) throw new Error(`${name} is missing, see .env.example`);
  return value;
};

/** Reads the file if there is one, otherwise the setting itself. */
const secret = (environment: Environment, name: string): string => {
  const file = environment[name + FILE_SUFFIX];
  return required(name, file ? readFileSync(file, 'utf8').trim() : environment[name]);
};

/** Where the slides are, and the key to them. */
export const readSettings = (environment: Environment) => {
  const setting = (name: string) => required(name, environment[name]);
  return {
    bucket: setting(S3_SETTING.BUCKET),
    // Without the slash at the end the list of slides would be empty.
    prefix: setting(S3_SETTING.PREFIX).replace(/\/?$/, DELIMITER),
    endpoint: setting(S3_SETTING.ENDPOINT),
    region: setting(S3_SETTING.REGION),
    credentials: {
      accessKeyId: secret(environment, S3_SETTING.ACCESS_KEY_ID),
      secretAccessKey: secret(environment, S3_SETTING.SECRET_ACCESS_KEY),
    },
  };
};
