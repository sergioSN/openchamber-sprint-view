import { issueLink } from './link.mjs';

const $ = (i) => document.getElementById(i),
  root = $('root'),
  dlg = $('detail');
const icons = {
  board:
    '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7.5 8v5M12 8v8M16.5 8v3"/>',
  refresh:
    '<path d="M20 5v6h-6M4 19v-6h6M5 8a8 8 0 0 1 14-1l1 4M4 13l1 4a8 8 0 0 0 14-1"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18"/>',
  flag: '<path d="M5 21V4c6-4 9 4 15 0v10c-6 4-9-4-15 0"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m5 13 4 4L19 7"/>',
  search: '<circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6"/>',
  task: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m7 12 3 3 7-7"/>',
  bug: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2" fill="currentColor"/>',
  story: '<path d="M5 4h14v17l-7-5-7 5z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1"/>',
  link: '<path d="M6 18 18 6M6 6h12v12"/>',
};
const icon = (k) =>
  `<svg class="ic ic-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[k]}</svg>`;
const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
const btn = (a, t, c = '', extra = '') =>
  `<button data-a="${a}" class="${c}" ${extra}>${t}</button>`;
const tag = (s) => `<span class="pill">${s}</span>`;
const date = (s) =>
  s && Number.isFinite(Date.parse(s))
    ? new Intl.DateTimeFormat('es-ES', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date(s))
    : '';
const fmt = (n) => n.toLocaleString('es-ES', { maximumFractionDigits: 2 });
const type = (t) =>
  icon(
    /error|bug|defecto/i.test(t)
      ? 'bug'
      : /historia|story/i.test(t)
        ? 'story'
        : 'task',
  );
const who = (i) => i.assignee || 'Sin asignar';
const user = (i) => i.accountId || i.assignee || '_none';
const points = (i) => (Number.isFinite(i.points) ? fmt(i.points) : '–');
const avatar = (i) => {
  let initials = i.assignee
    ? i.assignee
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p.charAt(0))
        .join('')
        .toUpperCase()
    : '?';
  const n = Array.from(who(i)).reduce((a, c) => a + c.charCodeAt(0), 0) % 5;
  return `<span aria-hidden="true" class="avatar a${n}">${esc(initials)}</span>`;
};
const top = (demo, onExit) =>
  `<div class="top"><div class="flex brand">${icon('board')} Sprint View <span class="slash">/</span> <span>Jira</span></div><div class="flex meta"><span>${demo ? 'Demo · Datos ficticios' : 'Jira Cloud · Solo lectura'}</span>${onExit ? btn('exit', 'Salir del ejemplo') : ''}</div></div>`;
export function setup(ready, valid, onSample) {
  dlg.close();
  root.innerHTML = `${top(false)}<section class="empty"><h2>Conecta tu tablero</h2>
    <p>${valid ? '✓ Sitio configurado.' : 'En <b>Ajustes → Extensiones → Sprint View</b> indica el Cloud ID del sitio. Puedes consultarlo en <code>https://tu-sitio.atlassian.net/_edge/tenant_info</code>.'}</p>
    <p>${ready ? '✓ Credenciales guardadas en OpenChamber.' : 'En <b>Ajustes → Integraciones → Sprint View</b> conecta tu correo de Atlassian y un token de API de lectura con ámbitos. Si la conexión se ha interrumpido, comprueba el identificador de sitio y vuelve a conectar.'}</p>
    <p>Los permisos necesarios figuran en la guía del ZIP. Solo se consulta Jira Software Cloud.</p>
    <div class="example">${btn('sample', icon('board') + 'Ver sprint de ejemplo', 'go')}<p>Dos sprints ficticios. Sin conexión a Jira.</p></div>
  </section>`;
  root.querySelector('[data-a=sample]').onclick = onSample;
}
const pick = (id, label, arr, current) =>
  `<label><span>${label}</span><select id="${id}" aria-label="${label}" ${!arr.length ? 'disabled' : ''}>${arr.length ? arr.map((p) => `<option value="${esc(p.id)}" ${p.id === current ? 'selected' : ''}>${esc(p.name)}</option>`).join('') : '<option>Sin opciones</option>'}</select></label>`;
export function view(api, { preferred = '', site = '', open = null, copy = null,
  demo = false, onExit = null } = {}) {
  let disposed = false,
    revision = 0,
    boards = [],
    sprints = [],
    board = '',
    sprint = '',
    issues = [],
    warnings = [],
    person = '',
    query = '',
    only = false,
    layout = 'board',
    updated = '';
  let stage = 'init';
  const clear = () => {
    person = '';
    query = '';
    only = false;
  };
  const empty = (msg, note = '') => {
    $('content').innerHTML =
      `<div class="empty" role="status"><h2>${esc(msg)}</h2><p>${esc(note)}</p></div>`;
  };
  function shell(loading = false) {
    dlg.close();
    root.innerHTML =
      top(demo, onExit) +
      `<div class="wrap"><div class="bar">${pick('board', 'Tablero', boards, board)}${pick('sprint', 'Sprint activo', sprints, sprint)}${btn('refresh', icon('refresh') + '<span>Actualizar</span>', 'refreshBtn', `aria-label="Actualizar" title="Actualizar tablero" ${loading ? 'disabled' : ''}`)}</div><div id="content"></div></div>`;
    if (loading) empty('Consultando el tablero…');
  }
  async function refresh(nextBoard = '', nextSprint = '', level = 0) {
    const n = ++revision,
      old = [board, sprint],
      current = () => n === revision && !disposed;
    stage = 'loading';
    issues = [];
    warnings = [];
    if (level === 0) {
      boards = [];
      sprints = [];
    }
    if (level === 1) {
      board = nextBoard;
      sprints = [];
    }
    if (level === 2) sprint = nextSprint;
    shell(true);
    try {
      if (level === 0) {
        const bs = await api.boards();
        if (!current()) return;
        boards = bs;
      }
      const b =
        boards.find((x) => x.id === nextBoard) ||
        boards.find((x) => x.id === preferred) ||
        boards[0];
      board = b?.id || '';
      if (!b) {
        sprint = '';
        shell();
        empty(
          'Sin tableros Scrum visibles',
          'Comprueba el sitio y los permisos de lectura de la cuenta.',
        );
        return;
      }
      if (level < 2) {
        const ss = await api.sprints(board);
        if (!current()) return;
        sprints = ss;
      }
      const s = sprints.find((x) => x.id === nextSprint) || sprints[0];
      sprint = s?.id || '';
      if (old[0] !== board || old[1] !== sprint) clear();
      if (!s) {
        shell();
        empty(
          'Sin sprint activo',
          'Prueba otro tablero o actualiza cuando empiece el siguiente sprint.',
        );
        return;
      }
      shell(true);
      const result = await api.load(board, sprint);
      if (!current()) return;
      issues = result.issues;
      warnings = result.warnings || [];
      if (person && !issues.some((i) => user(i) === person)) person = '';
      updated = new Date().toLocaleTimeString('es-ES', {
        hour: '2-digit',
        minute: '2-digit',
      });
      stage = 'loaded';
      shell();
      content();
    } catch (e) {
      if (!current()) return;
      stage = 'error';
      shell();
      empty(
        'No se pudo consultar Jira',
        e?.code === 'DISCONNECTED'
          ? 'Revisa el Cloud ID y vuelve a conectar tu cuenta.'
          : e?.message ||
              'Comprueba que tienes permisos y vuelve a intentarlo.',
      );
    }
  }
  function content() {
    const s = sprints.find((x) => x.id === sprint);
    const total = issues.length,
      finished = issues.filter((x) => x.category === 'done').length,
      count = issues.filter((i) => i.flagged).length;
    const rated = issues.filter((i) => Number.isFinite(i.points));
    const sum = (rows) => fmt(rows.reduce((n, x) => n + x.points, 0));
    const percent = total ? Math.round((finished * 100) / total) : 0;
    const dates = [date(s.startDate), date(s.endDate)]
      .filter(Boolean)
      .join(' — ');
    const people = Array.from(
      new Map(
        issues.map((i) => [user(i), { id: user(i), name: who(i) }]),
      ).values(),
    ).sort((a, b) => a.name.localeCompare(b.name, 'es'));
    $('content').innerHTML =
      `<section class="summary"><div><div class="flex date"><span class="live"><b></b> Activo</span>${dates ? icon('calendar') + esc(dates) : ''}</div><h1>${esc(s.name)}</h1>${s.goal ? `<p class="goal">${esc(s.goal)}</p>` : ''}</div>
  <div class="progress"><div class="apart base"><span><strong>${finished} / ${total}</strong> completadas</span><b>${percent} %</b></div>
  <div class="track"><div style="width:${percent}%"></div></div>
  <div class="apart sub"><span>${rated.length ? `${sum(rated.filter((i) => i.category === 'done'))} / ${sum(rated)} puntos · ${rated.length} ${rated.length === 1 ? 'estimada' : 'estimadas'}` : 'Sin estimación disponible'}</span><span class="${count ? 'red' : ''}">${icon('flag')} ${count} con aviso</span></div></div></section>
  ${warnings.length ? `<div class="warning">${warnings.map(esc).join(' ')}</div>` : ''}
  <section class="tools"><div class="search">${icon('search')}<input id="query" type="search" aria-label="Buscar por clave o título" placeholder="Buscar por clave o título" value="${esc(query)}"></div>
  ${pick('person', 'Responsable', [{ id: '', name: 'Todo el equipo' }, ...people], person)}
  ${btn('flags', icon('flag') + 'Con aviso', 'flags', `aria-pressed="${only}" title="Solo tareas marcadas o bloqueadas"`)}
  <div class="modes">${btn('cards', icon('board'), '', 'aria-label="Columnas" title="Columnas"')}${btn('list', icon('list'), '', 'aria-label="Lista" title="Lista"')}</div></section>
  <div id="result"></div><footer>${demo ? 'Ejemplo interactivo · No se conecta a Jira' : 'Actualizado a las ' + esc(updated) + ' · Solo tareas visibles para tu cuenta'}<span>Avance del sprint completo por tareas en la categoría Hecho. Los filtros solo cambian la vista.</span></footer>`;
    draw();
  }
  function draw() {
    if (stage !== 'loaded') return;
    const list = layout === 'list';
    for (const a of ['cards', 'list'])
      root
        .querySelector('[data-a=' + a + ']')
        .setAttribute('aria-pressed', String((a === 'list') === list));
    root
      .querySelector('[data-a=flags]')
      .setAttribute('aria-pressed', String(only));
    const order = { todo: 1, doing: 2, done: 3 };
    const grouped = new Map();
    const match = issues
      .map((v, k) => ({ ...v, index: k }))
      .filter(
        (i) =>
          (!person || user(i) === person) &&
          (!only || i.flagged) &&
          (i.key + ' ' + i.title)
            .toLowerCase()
            .includes(query.toLowerCase().trim()),
      );
    for (const i of match) {
      const key = i.status || 'Sin estado';
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(i);
    }
    const card = (i) =>
      btn(
        'detail',
        `<span class="apart cardtop"><span class="key">${type(i.type)}${esc(i.key)}</span>${i.flagged ? `<span class="red">${icon('flag')} Aviso</span>` : ''}</span><span class="title">${esc(i.title)}</span>${list ? tag(esc(i.status)) : ''}<span class="apart cardbottom"><span class="owner">${avatar(i)} ${esc(who(i))}</span><span class="pts" title="Puntos">${points(i)}</span></span>`,
        'card',
        `data-index="${i.index}"`,
      );
    const groups = [...grouped].sort(
      (a, b) => (order[a[1][0].category] || 2) - (order[b[1][0].category] || 2),
    );
    const tiles = groups
      .map(
        ([name, rows]) =>
          `<section class="lane ${rows[0].category === 'done' ? 'done' : rows[0].category === 'doing' ? 'doing' : 'todo'}"><h2><b></b>${esc(name)} <em>${rows.length}</em></h2>${rows.map(card).join('')}</section>`,
      )
      .join('');
    $('result').innerHTML =
      `<div class="apart found"><span role="status">${match.length} de ${issues.length} ${issues.length === 1 ? 'tarea' : 'tareas'}</span>${query || person || only ? btn('clear', 'Quitar filtros', 'clear') : ''}</div>` +
      (match.length
        ? list
          ? `<section class="list">${match.map(card).join('')}</section>`
          : `<div class="columns" style="--num:${Math.max(1, groups.length)}">${tiles}</div>`
        : `<div class="empty"><h2>${issues.length ? 'No hay coincidencias' : 'No hay tareas visibles en este sprint'}</h2></div>`);
  }
  function detail(i) {
    if (!i) return;
    const url = issueLink(site, i.key, demo);
    const valid = url && open && !demo;
    dlg.innerHTML = `<div class="apart"><span class="key">${type(i.type)}${esc(i.key)}</span>${btn('close', icon('close'), '', 'aria-label="Cerrar"')}</div>
  <h2 id="tit">${esc(i.title)}</h2>${i.flagged ? '<div class="warning">Esta tarea tiene una marca de Jira o un estado de bloqueo.</div>' : ''}
  <dl>${[
    ['Estado', i.status],
    ['Responsable', who(i)],
    ['Tipo', i.type],
    ['Prioridad', i.priority],
    ['Puntos', points(i)],
  ]
    .map(
      ([k, v]) =>
        `<div class="apart"><dt>${k}</dt><dd>${esc(v || '–')}</dd></div>`,
    )
    .join('')}</dl>
  ${valid ? btn('open', 'Abrir en Jira ' + icon('link'), 'go') : '<p class="sub">' + (demo ? 'Vista de ejemplo con datos ficticios.' : 'Configura el dominio del sitio y revisa la clave de la tarea para abrir el enlace.') + '</p>'}
  ${url ? `<section class="share">
    <label>Enlace de la tarea<textarea rows="2" data-link readonly spellcheck="false">${esc(url)}</textarea></label>
    ${btn('copy', copy ? 'Copiar para Team Spaces' : 'Seleccionar enlace')}
    <p role="status"></p>
    <p class="sub">${demo ? 'Enlace de práctica. ' : 'Comprueba el sitio antes de compartir. '}Pega solo este enlace en «Enlace a Jira u otra tarea». El equipo lo verá cuando guardes la tarea compartida.</p>
  </section>` : ''}`;
    if (url) {
      const button = dlg.querySelector('[data-a=copy]');
      const link = dlg.querySelector('[data-link]');
      const status = dlg.querySelector('[role=status]');
      const select = () => {
        if (!link.isConnected || !dlg.open) return;
        link.focus();
        link.select();
        status.textContent = 'Copia la selección manualmente.';
      };
      button.onclick = async () => {
        if (!copy) return select();
        button.disabled = true;
        try {
          await copy(url);
          status.textContent = 'Enlace copiado.';
        } catch {
          select();
        } finally {
          button.disabled = false;
        }
      };
    }
    dlg.querySelector('[data-a=close]').onclick = () => dlg.close();
    if (valid)
      dlg.querySelector('[data-a=open]').onclick = async (e) => {
        try {
          await open(url);
        } catch {
          e.target.textContent = 'No se pudo abrir Jira';
        }
      };
    dlg.showModal();
  }
  root.onchange = (e) => {
    const { id, value } = e.target;
    if (id === 'board') refresh(value, '', 1);
    if (id === 'sprint') refresh(board, value, 2);
    if (id === 'person') {
      person = value;
      draw();
    }
  };
  root.oninput = (e) => {
    if (e.target.id === 'query') {
      query = e.target.value;
      draw();
    }
  };
  root.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const a = b.dataset.a;
    if (a === 'exit' && onExit) return onExit();
    if (a === 'refresh') {
      refresh(board, sprint);
      return;
    }
    if (stage !== 'loaded') return;
    if (a === 'detail') {
      detail(issues[Number(b.dataset.index)]);
      return;
    }
    if (a === 'clear') {
      clear();
      content();
      return;
    }
    if (a === 'flags') only = !only;
    if (a === 'cards' || a === 'list') layout = a;
    draw();
  };
  refresh();
  return {
    dispose() {
      disposed = true;
      revision++;
      dlg.close();
      dlg.innerHTML = '';
      root.onclick = root.onchange = root.oninput = null;
      root.replaceChildren();
    },
  };
}
