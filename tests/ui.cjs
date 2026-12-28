const { chromium } = require('playwright-core'),
  { mount } = require('./harness.cjs');
const assert = require('node:assert/strict'),
  fs = require('node:fs');
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--no-sandbox'],
  });
  const p = await b.newPage({ viewport: { width: 1250, height: 855 } });
  p.setDefaultTimeout(2600);
  const errors = [];
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(String(e));
  });
  const fits = async (frame) => {
    const result = await frame.evaluate(() => ({
      w: innerWidth,
      sw: document.documentElement.scrollWidth,
      out: [...document.querySelectorAll('body *')]
        .filter((e) => e.getBoundingClientRect().right > innerWidth)
        .slice(0, 12)
        .map((e) => [e.tagName, e.className, e.getBoundingClientRect().right]),
    }));
    assert(result.sw <= result.w, JSON.stringify(result));
  };
  const shot = async (n) =>
    p.screenshot({ path: 'dist/' + n + '.png', fullPage: true });
  let h;
  try {
    await p.setContent(fs.readFileSync('dist/demo-sprint.html', 'utf8'));
    await p.waitForSelector('.card');
    await shot('desktop');
    assert.equal(await p.locator('.card').count(), 12);
    await p.click('[data-a=flags]');
    assert.equal(await p.locator('.card').count(), 1);
    await p.click('.card');
    await p.locator('dialog[open]').waitFor();
    await p.keyboard.press('Escape');
    await p.click('[data-a=clear]');
    await p.click('[data-a=list]');
    await p.fill('#query', 'WEB-1');
    await p.selectOption('#person', '2');
    assert.equal(await p.locator('.card').count(), 3);
    await p.selectOption('#sprint', '4');
    assert.equal(await p.locator('.card').count(), 3);
    await p.selectOption('#board', '2');
    await p.getByText('Sin sprint activo', { exact: true }).waitFor();
    await p.setViewportSize({ width: 360, height: 800 });
    await p.selectOption('#board', '1');
    await shot('narrow-list');
    await fits(p);
    await p.click('[data-a=cards]');
    await shot('narrow');
    await fits(p);
    await p.getByText('WEB-142',{exact:true}).click();
    const example = 'https://faro.example.invalid/browse/WEB-142';
    await p.getByRole('button',{name:'Seleccionar enlace'}).click();
    assert.equal(await p.locator('[data-link]').inputValue(),example);
    await p.keyboard.press('Escape');
    let fails = 0, denied = false, firstIssue = 'ABC-1';
    const api = async ({ path, method, query }) => {
      assert.equal(method, 'GET');
      assert(
        path.startsWith('/ex/jira/11111111-2222-4333-8444-555555555555/rest/'),
      );
      const ok = (o) => ({ status: 200, body: JSON.stringify(o) });
      if (path.endsWith('/board'))
        return ok({ values: [{ id: 1, name: 'Equipo local', type: 'scrum' }] });
      if (path.endsWith('/sprint')) {
        assert.equal(query.state, 'active');
        return ok({
          values: [
            {
              state: 'active',
              id: 10,
              name: 'Sprint de prueba',
              goal: 'Prueba de integración',
            },
            { state: 'closed', id: 11, name: 'Ya cerrado' },
          ],
        });
      }
      if (path.endsWith('/issue')) {
        if (fails) return { status: fails, body: 'texto privado' };
        const issue = (done) => ({
          key: done ? 'ABC-2' : firstIssue,
          fields: {
            summary: done ? 'Cambios aceptados' : '<b>Prueba</b>',
            assignee: { accountId: 'user1', displayName: 'Ana M.' },
            priority: { name: 'Normal' },
            status: {
              name: done ? 'Hecho' : 'En curso',
              statusCategory: { key: done ? 'done' : 'indeterminate' },
            },
            issuetype: { name: 'Tarea' },
            customfield_8: done ? 8 : 5,
          },
        });
        return ok(
          query.nextPageToken
            ? { issues: [issue(true)] }
            : { issues: [issue(false)], nextPageToken: 'next' },
        );
      }
      throw Error('Unexpected request');
    };
    h = await mount(p, {
      handler: api,
      settings: { 'points-field': 'customfield_8' },
      denyClipboard: () => denied,
    });
    const f = h.frame;
    await f.waitForSelector('.card');
    assert.equal(await f.locator('.card').count(), 2);
    assert.equal(h.requests.length, 4);
    assert((await f.locator('.progress').innerText()).includes('8 / 13'));
    assert.equal(await f.locator('.title b').count(), 0);
    await fits(f);
    await shot('host');
    await f.click('[data-index="1"]');
    const clips = () => h.messages.filter(m => m.type === 'clipboard-write').map(m => m.payload.text);
    assert.deepEqual(clips(), []);
    const url = 'https://equipo.atlassian.net/browse/ABC-2';
    assert.equal(await f.locator('[data-link]').inputValue(),url);
    await shot('link');
    await fits(f);
    await f.getByRole('button', {name:'Copiar para Team Spaces'}).click();
    await f.getByText('Enlace copiado.', {exact:true}).waitFor();
    assert.deepEqual(clips(), [url]);
    denied = true;
    await f.getByRole('button', {name:'Copiar para Team Spaces'}).click();
    await f.getByText('Copia la selección manualmente.', {exact:true}).waitFor();
    assert.equal(await f.locator('[data-link]').evaluate(t =>
      document.activeElement===t && t.selectionStart===0 && t.selectionEnd===t.value.length),true);
    assert.equal(h.requests.length,4);
    denied = false;
    await f.click('[data-a="open"]');
    assert.equal(h.messages.filter(m=>m.type==='open-url').at(-1).payload.url,url);
    await h.recycle();
    await f.locator('dialog[open]').waitFor({state:'detached'});
    await f.getByText('ABC-1', {exact:true}).waitFor();
    assert.equal(h.requests.length, 8);
    await h.disconnect();
    await f.getByText('Conecta tu tablero', { exact: true }).waitFor();
    assert.equal(await f.locator('.card').count(), 0);
    const calls = h.requests.length;
    await shot('try');
    await f.getByRole('button', { name: 'Ver sprint de ejemplo' }).click();
    await f.getByText('Demo · Datos ficticios', {exact:true}).waitFor();
    await fits(f);
    await f.getByText('WEB-142',{exact:true}).click();
    await f.getByText('Validar las fechas de entrada y salida', { exact:true }).last().waitFor();
    assert.equal(await f.locator('[data-a="open"]').count(), 0);
    await f.getByRole('button', {name:'Copiar para Team Spaces'}).click();
    await f.getByText('Enlace copiado.', {exact:true}).waitFor();
    assert.deepEqual(clips(), [url,url,example]);
    await f.click('[data-a="close"]');
    await f.selectOption('#sprint', '4');
    await f.getByText('WEB-201', { exact:true }).click();
    assert.equal(await f.locator('[data-link]').count(),0);
    await f.click('[data-a=close]');
    await fits(f);
    await f.getByRole('button', { name:'Salir del ejemplo' }).click();
    await f.getByText('Conecta tu tablero', {exact:true}).waitFor();
    assert.equal(await f.locator('.card').count(), 0);
    await f.getByRole('button', { name:'Ver sprint de ejemplo' }).click();
    await f.getByText('WEB-142', {exact:true}).click();
    await f.locator('dialog[open]').waitFor();
    await h.recycle();
    await f.getByText('Conecta tu tablero', {exact:true}).waitFor();
    assert.equal(await f.locator('dialog[open]').count(), 0);
    await f.getByRole('button', { name:'Ver sprint de ejemplo' }).click();
    await f.getByText('WEB-142', {exact:true}).click();
    assert.equal(h.requests.length, calls);
    await h.reconnect();
    await f.getByText('ABC-1', {exact:true}).waitFor();
    assert.equal(await f.locator('dialog[open]').count(), 0);
    assert(!((await f.locator('#root').textContent()).includes('WEB-142')));
    assert.equal(await f.locator('dialog').textContent(),'');
    assert.equal(await f.locator('[data-a="sample"]').count(),0);
    assert.equal(h.requests.length, calls + 4);
    for (const site of ['equipo.atlassian.net.invalid', 'equipo.atlassian.net\n']) {
      await h.setSettings({site});
      await f.getByText('ABC-2', {exact:true}).click();
      await f.getByText(/Configura el dominio/).waitFor();
      assert.equal(await f.locator('[data-link]').count(),0);
      assert.equal(await f.locator('[data-a=open]').count(),0);
      await f.click('[data-a=close]');
    }
    firstIssue = 'ABC-1\n';
    await h.setSettings({site:'equipo.atlassian.net'});
    await f.getByText(/Respuesta de Jira incompleta/).waitFor();
    assert.equal(await f.locator('.card').count(),0);
    firstIssue = 'ABC-1';
    await f.click('[data-a=refresh]');
    await f.getByText('ABC-2', {exact:true}).waitFor();
    fails = 403;
    await f.click('[data-a="refresh"]');
    await f.getByText('No se pudo consultar Jira').waitFor();
    assert(!(await f.locator('body').innerText()).includes('texto privado'));
    await h.setSettings({ 'cloud-id': 'erróneo' });
    await f.getByText('Conecta tu tablero').waitFor();
    await f.getByRole('button', {name:'Ver sprint de ejemplo'}).click();
    await f.getByText('WEB-142',{exact:true}).waitFor();
    await f.selectOption('#board', '2');
    await f.getByText('Sin sprint activo', {exact:true}).waitFor();
    await f.getByRole('button', {name:'Salir del ejemplo'}).click();
    await f.getByText('Conecta tu tablero').waitFor();
    assert.deepEqual(h.errors, []);
    assert.deepEqual(h.blocked, []);
    assert.deepEqual(errors, []);
    console.log(
      'OK',
      h.requests.length,
      h.messages.map((m) => m.type),
    );
  } catch (e) {
    if (h)
      console.log(
        h.errors,
        h.requests,
        await h.frame.locator('body').innerText(),
      );
    throw e;
  } finally {
    await b.close();
  }
})();
