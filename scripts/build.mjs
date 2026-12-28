import { build } from 'esbuild';
import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
} from 'node:fs';
const text = (p) => read(p, 'utf8');
mkdirSync('dist', { recursive: true });
const opts = {
  target: 'es2022',
  platform: 'browser',
  format: 'iife',
  bundle: true,
  minify: true,
  charset: 'utf8',
  supported: { 'template-literal': false },
  legalComments: 'none',
};
const pkg = await build({
  ...opts,
  entryPoints: ['src/main.mjs'],
  outfile: 'panel/main.js',
  metafile: true,
});
let modules = new Set();
for (const file of Object.keys(pkg.metafile.inputs)) {
  const dir = file.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//)?.[1];
  if (dir) modules.add(dir);
}
const notices = [...modules].map((dir) => {
  const p = JSON.parse(text(dir + '/package.json'));
  return p.name + ' ' + p.version + '\n\n' + text(dir + '/LICENSE');
});
write('NOTICE', notices.join('\n\n'));
const demo = (await build({ ...opts, entryPoints: ['src/demo.mjs'], write: false }))
  .outputFiles[0].text;
const csp =
  "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'\">";
write(
  'dist/demo-sprint.html',
  text('panel/index.html')
    .replace(
      '<link rel="stylesheet" href="style.css">',
      () => csp + '<style>' + text('panel/style.css') + '</style>',
    )
    .replace(
      '<script src="main.js"></script>',
      () =>
        '<script>' + demo.replaceAll('</script', '<\\/script') + '</script>',
    ),
);
