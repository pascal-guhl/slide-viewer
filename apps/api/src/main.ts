import { buildApp } from './app.ts';

const port = Number(process.env['API_PORT'] ?? 3000);
const address = await buildApp().listen({ port, host: 'localhost' });
console.log(`API listening on ${address}`);
