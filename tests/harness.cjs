'use strict';

const { readFile } = require('node:fs/promises');
const { join } = require('node:path');
let serial = 0;

const tokens = {
  background: '#f8fafc',
  elevated: '#ffffff',
  foreground: '#172239',
  muted: '#4c596e',
  subtle: '#64748b',
  border: '#dce3ed',
  hover: '#eff3f9',
  selection: '#e0edff',
  focus: '#2563eb',
  primary: '#1554c0',
  mutedSurface: '#f1f5f9',
  elevatedForeground: '#172239',
  active: '#dbeafe',
  selectionForeground: '#16378a',
  primaryForeground: '#ffffff',
  primaryText: '#1e40af',
  successText: '#136446',
  warningText: '#945105',
  errorText: '#b42335',
  infoText: '#194ca0',
  success: '#15835c',
  warning: '#d97706',
  error: '#cb2540',
  info: '#2563eb',
  font: 'system-ui, sans-serif',
  fontSize: '14px',
  mono: 'monospace',
  radius: '8px',
};

async function panelSource() {
  const [html, js, css] = await Promise.all(
    ['index.html', 'main.js', 'style.css'].map((name) =>
      readFile(join(__dirname, '..', 'panel', name), 'utf8'),
    ),
  );
  const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">`;
  const style = '<style>' + css.replace(/<\/style/gi, '<\\/style') + '</style>';
  const script =
    '<script type="module">' +
    js.replace(/<\/script/gi, '<\\/script') +
    '</script>';
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<link\b[^>]*>/gi, '')
    .replace(/<head\b[^>]*>/i, (tag) => tag + policy + style)
    .replace(/<\/body\s*>/i, (tag) => script + tag);
}

async function mount(page, opts = {}) {
  const [sdk, { guestMessageSchema }, srcdoc] = await Promise.all([
    import('@openchamber/sdk'),
    import('@openchamber/sdk/schemas'),
    panelSource(),
  ]);
  const envelope = {
    channel: sdk.OPENCHAMBER_SDK_CHANNEL,
    v: sdk.OPENCHAMBER_SDK_API_VERSION,
  };
  const requests = [],
    messages = [],
    errors = [],
    blocked = [];
  let connected = opts.connected ?? true;
  let settings = {
    'cloud-id': '11111111-2222-4333-8444-555555555555',
    site: 'equipo.atlassian.net',
    ...opts.settings,
  };
  const connection = () => ({
    connected,
    account: connected ? 'Equipo de prueba' : '',
  });
  const host = (message) => {
    const checked = sdk.readHostMessage({ ...envelope, ...message });
    if (!checked) throw new Error('Mensaje de host no válido: ' + message.type);
    return checked;
  };
  const ready = () =>
    host({
      type: 'ready',
      payload: {
        theme: opts.theme ?? { mode: 'light', tokens },
        locale: opts.locale ?? 'es-ES',
        directory: null,
        session: null,
        surface: 'panel',
        item: null,
        connection: connection(),
        settings,
      },
    });
  ready();
  const binding = '__ocPanel' + ++serial;
  await page.route('**/*', (route) => {
    blocked.push(route.request().url());
    return route.abort('blockedbyclient');
  });
  await page.setContent(
    '<!doctype html><style>body{margin:0}iframe{display:block;width:100vw;height:100vh;border:0}</style><iframe name="panel" sandbox="allow-scripts"></iframe>',
  );
  await page.exposeBinding(binding, async ({ frame }, raw) => {
    if (frame !== page.mainFrame()) return null;
    const parsed = guestMessageSchema.safeParse(raw);
    if (!parsed.success) {
      errors.push(parsed.error.message);
      return null;
    }
    const message = parsed.data;
    messages.push(message);
    const { type, id, payload } = message;
    if (type === 'hello') return ready();
    if (!id) return null;
    const result = (data) => host({ type: 'result', id, ...data });
    if (type === 'clipboard-write' && opts.denyClipboard?.())
      return result({ ok:false, code:'NOT_GRANTED', error:'Clipboard unavailable' });
    if (type !== 'request') return result({ ok: true });
    requests.push(payload);
    if (!connected)
      return result({ ok: false, code: 'DISCONNECTED', error: 'Sin conexión' });
    let response;
    try {
      response = opts.handler
        ? await opts.handler(payload)
        : { status: 404, body: '{}' };
    } catch (error) {
      return result({
        ok: false,
        code: error?.code ?? 'REQUEST_FAILED',
        error: error?.message || 'Error simulado',
      });
    }
    try {
      if (!response) throw new Error('Falta la respuesta del simulador');
      return result({ ok: true, payload: response });
    } catch (error) {
      errors.push(error.message);
      return result({ ok: false, code: 'HOST_REJECTED', error: error.message });
    }
  });
  await page.evaluate(
    ({ binding, srcdoc, channel }) => {
      const iframe = document.querySelector('iframe');
      window.addEventListener('message', async (event) => {
        if (
          event.source !== iframe.contentWindow ||
          event.data?.channel !== channel
        )
          return;
        const reply = await window[binding](event.data);
        if (reply) iframe.contentWindow.postMessage(reply, '*');
        if (reply?.type === 'ready') iframe.dataset.ready = 'true';
      });
      iframe.srcdoc = srcdoc;
    },
    { binding, srcdoc, channel: envelope.channel },
  );
  await page
    .locator('iframe[data-ready=true]')
    .waitFor({ state: 'attached', timeout: opts.timeout ?? 8000 });
  const frame = page.frame({ name: 'panel' });
  const send = async (message) => {
    await page.evaluate(
      (data) =>
        document.querySelector('iframe').contentWindow.postMessage(data, '*'),
      host(message),
    );
    await frame.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => resolve())),
    );
  };
  const setConnected = (value) => {
    connected = Boolean(value);
    return send({ type: 'connection', payload: { connection: connection() } });
  };
  const setSettings = (patch) => {
    settings = { ...settings, ...patch };
    return send({ type: 'settings', payload: { settings } });
  };
  // Host switches twice in one turn, ending on the same connection label.
  const recycle = () => {
    const changes = [];
    for (let i=0; i<2; ++i) {
      connected = !connected;
      changes.push(host({ type: 'connection', payload: { connection: connection() } }));
    }
    return page.evaluate(updates => {
      const target = document.querySelector('iframe').contentWindow;
      for (const data of updates) target.postMessage(data, '*');
    }, changes);
  };
  return {
    frame,
    requests,
    messages,
    errors,
    blocked,
    setConnected,
    setSettings,
    recycle,
    disconnect: () => setConnected(false),
    reconnect: () => setConnected(true),
  };
}

module.exports = { mount };
