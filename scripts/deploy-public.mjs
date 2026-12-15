import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const configPath = 'dist/server/wrangler.json';
if (!fs.existsSync(configPath)) throw new Error('Run npm run build:public before deployment.');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
if (config.name !== 'pdf-studio' || path.basename(config.userConfigPath ?? '') !== 'wrangler.public.json') throw new Error('This is not the standalone public build. Run npm run build:public.');
const placeholder = '00000000-0000-4000-8000-000000000000';
const binding = config.d1_databases?.find(d => d.binding === 'DB');
// A D1 id is configuration, not a secret. Accept it from the environment so a
// clean checkout can deploy without editing a tracked file first.
const fromEnv = process.env.D1_DATABASE_ID;
if (binding && fromEnv && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(fromEnv) && binding.database_id === placeholder) {
  binding.database_id = fromEnv;
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');
}
const id = binding?.database_id;
if (!id || id === placeholder) throw new Error('Set D1_DATABASE_ID (or run scripts/configure-public.mjs) before deployment.');
const result = spawnSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', 'deploy', '--config', configPath], {stdio:'inherit'});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
