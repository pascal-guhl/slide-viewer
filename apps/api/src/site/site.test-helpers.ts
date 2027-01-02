import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { SITE_FILES } from './site.test-data.ts';

/** A new folder with SITE_FILES in it. */
export const createSiteRoot = (): string => {
  const siteRoot = mkdtempSync(join(tmpdir(), 'site-'));
  Object.entries(SITE_FILES).forEach(([path, content]) => {
    mkdirSync(dirname(join(siteRoot, path)), { recursive: true });
    writeFileSync(join(siteRoot, path), content);
  });
  return siteRoot;
};
