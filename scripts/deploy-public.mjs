import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const configPath = 'dist/server/wrangler.json';
if (!fs.existsSync(configPath)) throw new Error('Run npm run build:public before deployment.');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
if (config.name !== 'pdf-studio' || path.basename(config.userConfigPath ?? '') !== 'wrangler.public.json') throw new Error('This is not the standalone public build. Run npm run build:public.');
const placeholder = '00000000-0000-4000-8000-000000000000';
const idPattern = /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const binding = config.d1_databases?.find(d => d.binding === 'DB');
// A D1 id is configuration, not a secret, and it can arrive from three places:
// the environment, the built config, or the source config. The third matters
// because the documented order runs configure-public.mjs before the build, but
// running it afterwards is just as valid; the build would then have copied the
// placeholder into dist and this guard used to reject the very path the README
// describes. Read all three, keep the first real id, and write it into the config
// wrangler actually deploys from.
const sourceId = (() => {
  try { return JSON.parse(fs.readFileSync('wrangler.public.json', 'utf8')).d1_databases?.find(d => d.binding === 'DB')?.database_id; }
  catch { return undefined; }
})();
const id = [process.env.D1_DATABASE_ID, binding?.database_id, sourceId].find(value => typeof value === 'string' && idPattern.test(value) && value !== placeholder);
if (!id) throw new Error('No D1 database id. Pass D1_DATABASE_ID, or run scripts/configure-public.mjs <database-id> and then npm run build:public.');
if (binding && binding.database_id !== id) {
  binding.database_id = id;
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');
}
const result = spawnSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', 'deploy', '--config', configPath], {stdio:'inherit'});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
