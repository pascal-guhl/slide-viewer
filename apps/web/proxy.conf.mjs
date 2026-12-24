// Development only: the browser sees one origin, as in production.
const target = `http://localhost:${process.env.API_PORT ?? 3000}`;

export default { '/api': { target }, '/healthz': { target } };
