// The sitemap exists twice: the copy generate-site-assets writes into public/,
// and the built copy under dist/client/. A check should read the built one when
// a build has happened, but the verify job also runs sitemap checks before the
// build, so fall back to the generated copy there. A built copy older than the
// generated one is stale, so the generated copy wins.
import {existsSync, statSync} from 'node:fs';

const built = 'dist/client/sitemap.xml';
const generated = 'public/sitemap.xml';

export function sitemapPath(){
  if(!existsSync(built))return generated;
  if(!existsSync(generated))return built;
  return statSync(built).mtimeMs >= statSync(generated).mtimeMs ? built : generated;
}
