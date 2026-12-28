import { connectHost } from '@openchamber/sdk';
import { makeClient } from './client.mjs';
import { view, setup } from './view.mjs';
import { sampleBoard } from './sample.mjs';
const host = connectHost();
let connection = {},
  settings = {},
  previous = '',
  revision = 0,
  active,
  schedule;
const sync = () => {
  const cloud = (settings['cloud-id'] || '').trim().toLowerCase();
  const site = typeof settings.site === 'string' && /^[a-zA-Z0-9.:/-]+$/.test(settings.site)
    ? settings.site.toLowerCase().replace(/^https:\/\//, '').replace(/\/$/, '')
    : '';
  const preferred = (settings['board-id'] || '').trim();
  const opt = {
    metadata: settings.metadata === 'true',
    points: (settings['points-field'] || '').trim(),
    flag: (settings['flag-field'] || '').trim(),
  };
  const key = JSON.stringify([connection, cloud, site, preferred, opt]);
  if (previous === key) return;
  previous = key;
  active?.dispose();
  active = undefined;
  // Discard the old panel immediately, even during a fast reconnect.
  const current = ++revision;
  const copy = async url => {
    if (current !== revision) throw Error('Ha cambiado la conexión.');
    await host.writeClipboard(url);
  };
  clearTimeout(schedule);
  schedule = setTimeout(() => {
    if (current !== revision) return;
    const ready = !!connection.connected;
    const valid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(
        cloud,
      );
    if (!ready || !valid) {
      const showSetup = () => {
        active?.dispose();
        active = undefined;
        setup(ready, valid, () => {
          if (current !== revision || active) return;
          active = view(sampleBoard(), { demo: true, onExit: showSetup, copy });
        });
      };
      showSetup();
      return;
    }
    const request = async ({ path, method, query }) => {
      if (current !== revision || !connection.connected)
        throw Error('La cuenta ha cambiado.');
      if (
        method !== 'GET' ||
        !/^\/rest\/(?:agile\/1\.0\/board(?:\/\d+\/(?:sprint|configuration))?|software\/1\.0\/board\/\d+\/sprint\/\d+\/issue|api\/3\/field)$/.test(
          path,
        )
      )
        throw Error('Esta consulta no está habilitada.');
      return host.request({
        method: 'GET',
        path: '/ex/jira/' + cloud + path,
        query,
      });
    };
    const open = async url => {
      if (current !== revision || !connection.connected) throw Error('Ha cambiado la conexión.');
      await host.openUrl(url);
    };
    active = view(makeClient(request, opt), { preferred, site, open, copy });
  }, 20);
};
host.onReady((ctx) => {
  document.documentElement.className =
    ctx.theme?.mode === 'dark' ? 'dark' : 'light';
  connection = ctx.connection || {};
  settings = ctx.settings || {};
  sync();
});
host.onConnection((c) => {
  connection = c || {};
  sync();
});
host.onSettings((s) => {
  settings = s || {};
  sync();
});
