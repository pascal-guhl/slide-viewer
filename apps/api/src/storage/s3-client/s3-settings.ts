import { readFileSync } from 'node:fs';

export type Environment = Readonly<Record<string, string | undefined>>;

const required = (name: string, value: string | undefined): string => {
  if (!value) throw new Error(`${name} is missing, see .env.example`);
  return value;
};

/** On the server the keys are files, see compose.yaml. */
const secret = (environment: Environment, name: string): string => {
  const file = environment[`${name}_FILE`];
  return required(name, file ? readFileSync(file, 'utf8').trim() : environment[name]);
};

/** Where the slides are, and the key to them. */
export const readSettings = (environment: Environment) => {
  const setting = (name: string) => required(name, environment[name]);
  return {
    bucket: setting('S3_BUCKET'),
    // Without the slash at the end the list of slides would be empty.
    prefix: setting('S3_PREFIX').replace(/\/?$/, '/'),
    endpoint: setting('S3_ENDPOINT'),
    region: setting('S3_REGION'),
    credentials: {
      accessKeyId: secret(environment, 'S3_ACCESS_KEY_ID'),
      secretAccessKey: secret(environment, 'S3_SECRET_ACCESS_KEY'),
    },
  };
};
