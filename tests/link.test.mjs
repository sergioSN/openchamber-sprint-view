import assert from 'node:assert/strict';
import test from 'node:test';
import { issueLink } from '../src/link.mjs';

test('An issue link only includes the configured Jira Cloud host and an issue key', () => {
  assert.equal(issueLink('equipo-1.atlassian.net', 'AB_CD-24'), 'https://equipo-1.atlassian.net/browse/AB_CD-24');
  for (const host of ['', null, {}, 'equipo.atlassian.net.ejemplo.com', 'equipo.atlassian.net:443',
    'otro@equipo.atlassian.net', 'equipo.atlassian.net/', 'equipo.atlassian.net\n', '-uno.atlassian.net',
    'equipo.translate.atlassian.net', 'otro.example.invalid', 'x'.repeat(64)+'.atlassian.net'])
    assert.equal(issueLink(host, 'ABC-2'), '');
  for (const key of ['', 5, undefined, 'ABC-0','abc-1', 'A-02', 'ABC-1?private', 'ABC-1\n', 'ABC-1/index', 'ABC-1#id',
    'ABC-1@personal', 'A'.repeat(64)+'-1', 'ABC-'+'1'.repeat(17), 'ABC-1\u202e'])
    assert.equal(issueLink('equipo.atlassian.net', key), '');
});

test('The offline sample can only point to the reserved local practice issue', () => {
  assert.equal(issueLink('real.atlassian.net', 'WEB-142', true), 'https://faro.example.invalid/browse/WEB-142');
  assert.equal(issueLink('', 'WEB-142', true), 'https://faro.example.invalid/browse/WEB-142');
  assert.equal(issueLink('real.atlassian.net','WEB-1',true), '');
  assert.equal(issueLink('', 'WEB-142', false), '');
});
