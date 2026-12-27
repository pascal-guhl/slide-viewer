// Development only: the browser sees one origin, as in production.
const DEFAULT_API_PORT = 3000;
const target = `http://localhost:${process.env.API_PORT ?? DEFAULT_API_PORT}`;

export default { '/api': { target }, '/healthz': { target } };
