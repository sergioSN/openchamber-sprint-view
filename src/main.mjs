import { connectHost } from '@openchamber/sdk';
import { makeClient } from './client.mjs';
import { view, setup } from './view.mjs';
const host = connectHost();
let connection = {},
  settings = {},
  previous = '',
  active,
  schedule;
const sync = () => {
  clearTimeout(schedule);
  schedule = setTimeout(() => {
    const cloud = (settings['cloud-id'] || '').trim().toLowerCase();
    const site = (settings.site || '')
      .trim()
      .toLowerCase()
      .replace(/^https:\/\//, '')
      .replace(/\/$/, '');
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
    const ready = !!connection.connected;
    const valid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(
        cloud,
      );
    if (!ready || !valid) {
      setup(ready, valid);
      return;
    }
    const request = async ({ path, method, query }) => {
      if (key !== previous || !connection.connected)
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
    const open = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.atlassian\.net$/.test(
      site,
    )
      ? (id) =>
          host.openUrl('https://' + site + '/browse/' + encodeURIComponent(id))
      : null;
    active = view(makeClient(request, opt), { preferred, open });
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
