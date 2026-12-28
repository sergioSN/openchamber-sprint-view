import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
mkdirSync('dist', { recursive: true });
await build({
  entryPoints: ['node_modules/@openchamber/sdk/scripts/check-guest.ts'],
  platform: 'node',
  bundle: true,
  format: 'esm',
  outfile: 'dist/check-guest.mjs',
});
const result = spawnSync(
  process.execPath,
  ['dist/check-guest.mjs', process.argv[2] || '.'],
  { stdio: 'inherit' },
);
process.exitCode = result.status ?? 1;
