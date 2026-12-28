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
