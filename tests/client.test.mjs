import test from 'node:test';
import assert from 'node:assert/strict';
import { makeClient } from '../src/client.mjs';

const board = '/rest/agile/1.0/board';
const path = '/rest/software/1.0/board/11/sprint/7/issue';
const config = {
  estimation: {
    type: 'field',
    field: { fieldId: 'customfield_51', displayName: 'Story Points' },
  },
};
const catalog = [
  { id: 'customfield_42', name: 'Flagged' },
  {
    id: 'customfield_52',
    name: 'Estimado',
    schema: { custom: 'com.pyxis.greenhopper.jira:jsw-story-points' },
  },
];
const item = (key, category = 'new', name = 'Pendiente', fields = {}) => ({
  key,
  fields: {
    summary: key,
    status: { name, statusCategory: { key: category } },
    ...fields,
  },
});
const ok = (value) => ({ status: 200, body: JSON.stringify(value) });

function fixture(pages, settings = ok(config), fields = ok(catalog)) {
  const calls = [];
  const client = makeClient(
    async (request) => {
      calls.push(request);
      if (request.path === board + '/11/configuration') return settings;
      if (request.path === '/rest/api/3/field') return fields;
      return pages.shift();
    },
    { metadata: true },
  );
  return { client, calls };
}

test('Lista solo Scrum y los sprints activos, incluso paralelos, con páginas cortas', async () => {
  const { client, calls } = fixture([
    ok({ values: [{ id: 11, type: 'scrum', name: 'Equipo' }], isLast: false }),
    ok({ values: [{ id: 12, type: 'kanban' }], isLast: true, startAt: 1 }),
    ok({
      values: [
        { id: 7, name: 'A', state: 'active', goal: 'Entrega' },
        { id: 6, state: 'closed' },
      ],
      total: 3,
    }),
    ok({
      values: [{ id: 8, name: 'B', state: 'active', startDate: '2026-01-03' }],
      total: 3,
    }),
  ]);
  assert.deepEqual(await client.boards(), [{ id: '11', name: 'Equipo' }]);
  assert.deepEqual(await client.sprints('11'), [
    { id: '7', name: 'A', goal: 'Entrega', startDate: '', endDate: '' },
    { id: '8', name: 'B', goal: '', startDate: '2026-01-03', endDate: '' },
  ]);
  assert.deepEqual(
    calls.map((c) => c.query.startAt),
    ['0', '1', '0', '2'],
  );
  assert.equal(calls[0].query.type, 'scrum');
  assert.equal(calls[2].path, board + '/11/sprint');
  assert.equal(calls[2].query.state, 'active');
});

test('Cruza tablero y sprint, sigue cursores opacos, limita campos y conserva el cero', async () => {
  const { client, calls } = fixture([
    ok({
      issues: [
        item('A-1', 'indeterminate', 'En revisión', {
          assignee: {
            displayName: 'Ada',
            accountId: 'u',
            emailAddress: 'privado',
          },
          priority: { name: 'Alta' },
          issuetype: { name: 'Error' },
          customfield_51: 0,
          customfield_52: 9,
          customfield_42: [{ value: 'Impediment' }],
          description: 'privado',
        }),
      ],
      nextPageToken: 'ab+/=',
    }),
    ok({
      issues: [
        item('A-2', 'done', 'Resuelto', { flagged: true, customfield_51: 2.5 }),
        item('A-3', 'new', 'Bloqueada'),
      ],
    }),
  ]);
  const result = await client.load('11', 7);
  assert.deepEqual(result.warnings, []);
  assert.deepEqual(result.issues[0], {
    key: 'A-1',
    title: 'A-1',
    status: 'En revisión',
    category: 'doing',
    assignee: 'Ada',
    accountId: 'u',
    priority: 'Alta',
    type: 'Error',
    points: 0,
    flagged: true,
  });
  assert.deepEqual(
    result.issues.map((i) => [i.category, i.points, i.flagged]),
    [
      ['doing', 0, true],
      ['done', 2.5, true],
      ['todo', null, true],
    ],
  );
  assert.equal(result.issues[1].assignee, '');
  assert.equal(result.issues[1].accountId, '');
  assert.ok(
    calls.every(
      (c) =>
        c.method === 'GET' &&
        Object.values(c.query).every((v) => typeof v === 'string'),
    ),
  );
  assert.equal(calls[2].path, path);
  assert.equal(calls[3].path, path);
  assert.equal(calls[3].query.nextPageToken, 'ab+/=');
  assert.doesNotMatch(
    calls[2].query.fields,
    /comment|description|customfield_52/,
  );
});

test('Detecta el esquema localizado y evita sumar horas o estimaciones ambiguas', async () => {
  const page = ok({
    issues: [item('A-1', 'new', 'Inicial', { customfield_52: 8 })],
  });
  const denied = { status: 403 };
  const result = await fixture([page], denied).client.load(11, 7);
  assert.equal(result.issues[0].points, 8);
  assert.ok(result.warnings.length);
  for (const settings of [
    ok({ estimation: { type: 'issueCount' } }),
    ok({
      estimation: { type: 'field', field: { fieldId: 'timeoriginalestimate' } },
    }),
    denied,
  ]) {
    const { client } = fixture(
      [page],
      settings,
      ok([...catalog, { ...catalog[1], id: 'customfield_53' }]),
    );
    assert.equal((await client.load(11, 7)).issues[0].points, null);
  }
});

test('No muestra totales parciales, duplicados ni cursores repetidos', async () => {
  const row = item('A-1');
  for (const pages of [
    [{ issues: [row], isLast: false }],
    [{ issues: [row], total: 2 }],
    [{ issues: [row], nextPageToken: 'x' }, { issues: [row] }],
    [
      { issues: [], nextPageToken: 'x' },
      { issues: [], nextPageToken: 'x' },
    ],
    [
      {
        issues: Array.from({ length: 2000 }, (_, i) => item('A-' + i)),
        nextPageToken: 'x',
      },
    ],
  ])
    await assert.rejects(
      fixture(pages.map(ok)).client.load(11, 7),
      /Jira|cambió|límite/,
    );
});

test('Valida identificadores antes de consultar y no revela mensajes privados', async () => {
  const { client, calls } = fixture([]);
  await assert.rejects(client.load(11, '../xyz'), /Identificador/);
  await assert.rejects(client.sprints('7?x=3'), /Identificador/);
  assert.equal(calls.length, 0);
  for (const status of [200, 400, 401, 403, 404, 429, 502]) {
    await assert.rejects(
      fixture([{ status, body: 'privado' }]).client.boards(),
      (error) => !error.message.includes('privado'),
    );
  }
  await assert.rejects(
    makeClient(async () => {
      throw Error('privado');
    }).boards(),
    /contactar con Jira/,
  );
});

test('Sin permisos adicionales conserva tareas y marcas nativas, pero exige acceso al sprint', async () => {
  const denied = { status: 401, body: 'privado' };
  const page = ok({
    issues: [item('A-1', 'new', 'Abierta', { flagged: true })],
  });
  const { client } = fixture([page, denied], denied, denied);
  const result = await client.load(11, 7);
  assert.equal(result.issues[0].flagged, true);
  assert.equal(result.issues[0].points, null);
  assert.ok(result.warnings[0].includes('puntos'));
  await assert.rejects(client.load(11, 7), /cuenta de Jira/);
});

test('El modo básico respeta los campos indicados sin pedir más permisos', async () => {
  const calls = [];
  const client = makeClient(
    async (request) => {
      calls.push(request);
      return ok({
        issues: [
          item('A-1', 'new', 'Abierta', {
            customfield_8: 5,
            customfield_10: [{ value: 'Impediment' }],
          }),
        ],
      });
    },
    { points: 'customfield_8', flag: 'customfield_10' },
  );
  const data = await client.load('11', '7');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, path);
  assert.match(calls[0].query.fields, /customfield_8/);
  assert.match(calls[0].query.fields, /customfield_10/);
  assert.equal(data.issues[0].flagged, true);
  assert.equal(data.issues[0].points, 5);
  assert.deepEqual(data.warnings, []);
});

test('Descarta páginas de tableros que dicen ser las últimas sin incluir el total', async () => {
  const { client } = fixture([ok({ values: [{ id: 1 }], total: 6, isLast: true })]);
  await assert.rejects(client.boards(), /incompleta/);
});

test('Reject control characters before normalizing incoming issue keys', async () => {
  for (const key of ['ABC-1\n', '\tABC-1', 'A\u202eBC-1', 'ABC-1\ufeff', ' ABC-1'])
    await assert.rejects(fixture([ok({ issues: [item(key)] })]).client.load(11,7), /incompleta/);
});
