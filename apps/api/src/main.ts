import { buildApp } from './app.ts';

const DEFAULT_PORT = 3000;

const port = Number(process.env['API_PORT'] ?? DEFAULT_PORT);
const address = await buildApp().listen({ port, host: 'localhost' });
console.log(`API listening on ${address}`);
