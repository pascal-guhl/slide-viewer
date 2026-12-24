import { build } from 'esbuild';

// One file with everything in it, so the server needs no node_modules.
await build({
  entryPoints: ['src/main.ts'],
  outfile: '../../dist/api/main.mjs',
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'esm',
  sourcemap: true,
  logLevel: 'info',
  banner: {
    // Fastify is CommonJS and calls require() for Node's own modules. ESM does not define it.
    js: "import { createRequire } from 'node:module';\nconst require = createRequire(import.meta.url);",
  },
});
