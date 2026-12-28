import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

test('English is the default and both guides document the same read permissions and commands', async () => {
  const [en, es] = await Promise.all(['README.md', 'README.es.md'].map(name => readFile(name, 'utf8')));
  assert.match(en, /^# Sprint View for OpenChamber/);
  assert.match(en, /\[Español\]\(README\.es\.md\)/);
  assert.match(es, /\[English\]\(README\.md\)/);
  for (const match of [/`read:[\w.:-]+`/g, /```sh[\s\S]+?```/g, /https:\/\/[^)\s`]+/g]) {
    const extract = text => (text.match(match) || []).filter(s => !s.includes('tenant_info'));
    assert.ok(extract(en).length);
    assert.deepEqual(extract(es), extract(en));
  }
  for (const text of [en, es]) {
    assert.match(text, /pnpm install --frozen-lockfile --ignore-scripts/);
    assert.doesNotMatch(text, /\bnpm (?:ci|run|install|test)\b/);
  }
});

test('The offline demo and optional handoff keep scope and ZIP versions clear', async () => {
  const pkg = JSON.parse(await readFile('package.json','utf8'));
  assert.deepEqual(pkg.openchamber.contributes.capabilities, []);
  assert.equal(pkg.openchamber.contributes.integration.token.apiOrigin, 'https://api.atlassian.com');
  const site = pkg.openchamber.contributes.settings.flatMap(section=>section.fields).find(f=>f.id==='site');
  for (const word of ['mostrar', 'abrir', 'copiar', 'Cloud ID']) assert.ok(site.description.includes(word),word);
  for (const suffix of ['.md','.es.md']) {
    const guide = await readFile('README'+suffix, 'utf8');
    for (const term of ['Ver sprint de ejemplo', 'Salir del ejemplo', 'WEB-142',
      'Copiar para Team Spaces', 'Enlace a Jira u otra tarea', 'demo-sprint.html',
      pkg.name + '-' + pkg.version + '.zip', 'Cloud ID'])
      assert.ok(guide.includes(term), suffix+' · '+term);
    const doc = await readFile('docs/index'+suffix, 'utf8');
    assert.ok(doc.includes('../README'+suffix));
  }
});
