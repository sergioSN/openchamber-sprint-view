// Adaptador de solo lectura. El transporte aporta la identidad en cada llamada.
const BOARD = '/rest/agile/1.0/board';
const LIMIT = 2000;
const text = (value) => (typeof value === 'string' ? value.trim() : '');
const invalid = () =>
  new Error(
    'Respuesta de Jira incompleta. Actualiza para volver a intentarlo.',
  );
const custom = (id) => /^customfield_[0-9]+$/.test(id);
function id(value) {
  if (
    !['string', 'number'].includes(typeof value) ||
    !/^[1-9][0-9]*$/.test(value)
  ) {
    throw new Error('Identificador de Jira no válido.');
  }
  return String(value);
}

function checkLimit(count, more, page) {
  if (count > LIMIT || (more && (count >= LIMIT || page >= 100))) {
    throw new Error(
      'La consulta supera el límite de 2.000 elementos o 100 páginas. Abre Jira para ver el conjunto completo.',
    );
  }
}

function metadata(config, catalog, warnings) {
  const fields = Array.isArray(catalog)
    ? catalog.filter((f) => custom(f?.id))
    : [];
  const estimation = config?.estimation;
  const configured = estimation?.field?.fieldId;
  let points = null;
  if (estimation?.type === 'field' && custom(configured)) {
    points = configured;
    const label = text(estimation.field.displayName);
    if (label && !/story points?|puntos? de historia/i.test(label)) {
      warnings.add(
        'Las estimaciones usan el campo configurado en el tablero (' +
          label +
          ').',
      );
    }
  } else if (
    !estimation?.type ||
    (estimation.type === 'field' && !configured)
  ) {
    const known = fields.filter((f) =>
      /^com\.pyxis\.greenhopper\.jira:(jsw-story-points|gh-estimate)/.test(
        f.schema?.custom,
      ),
    );
    const named = fields.filter(
      (f) =>
        (!f.schema?.type || f.schema.type === 'number') &&
        /^(story points?|story point estimate|puntos de historia|estimación de puntos de historia)$/i.test(
          text(f.name),
        ),
    );
    const candidates = known.length ? known : named;
    if (candidates.length === 1) {
      points = candidates[0].id;
      warnings.add(
        'Campo de puntos inferido del catálogo de Jira. Comprueba que corresponde al tablero.',
      );
    }
  }
  if (!points)
    warnings.add('Sin campo de puntos identificable para este tablero.');
  const flags = fields.filter(
    (f) =>
      /^(flagged|marcado|marcada|impedimento)$/i.test(text(f.name)) ||
      f.schema?.custom === 'com.pyxis.greenhopper.jira:gh-flagged',
  );
  if (flags.length > 1)
    warnings.add(
      'Hay varios campos de marca. Solo se usa la marca nativa de Jira y el estado.',
    );
  return { points, flag: flags.length === 1 ? flags[0].id : null };
}

function issueOf(row, meta, warnings) {
  const f = row?.fields;
  const key = row?.key;
  if (typeof key !== 'string' || key !== key.trim() || /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(key))
    throw invalid();
  const status = text(f?.status?.name);
  if (!key || !f || !status) throw invalid();
  const category = { new: 'todo', indeterminate: 'doing', done: 'done' }[
    f.status.statusCategory?.key
  ];
  if (!['todo', 'doing', 'done'].includes(category)) throw invalid();
  const value = meta.points ? f[meta.points] : null;
  const points = Number.isFinite(value) && value >= 0 ? value : null;
  if (value != null && points === null)
    warnings.add(
      'Algunas estimaciones no son numéricas. Se muestran sin puntos.',
    );
  const mark = meta.flag ? f[meta.flag] : null;
  return {
    key,
    title: text(f.summary) || key,
    status,
    category,
    assignee:
      text(f.assignee?.displayName) ||
      (f.assignee ? 'Usuario sin nombre visible' : ''),
    accountId: text(f.assignee?.accountId),
    points,
    flagged:
      f.flagged === true ||
      mark === true ||
      (Array.isArray(mark) && mark.length > 0) ||
      /^(blocked|bloquead[oa]|impediment[o]?)(?:$|[\s:–-])/i.test(status),
    priority: text(f.priority?.name),
    type: text(f.issuetype?.name),
  };
}

export function makeClient(request, options = {}) {
  async function get(path, query = {}) {
    let reply;
    try {
      reply = await request({ method: 'GET', path, query });
    } catch (e) {
      if (e?.code === 'DISCONNECTED') throw e;
      throw new Error(
        'No se pudo contactar con Jira. Comprueba la conexión e inténtalo de nuevo.',
      );
    }
    const status = reply?.status;
    if (status !== 200) {
      const problem = {
        400: 'Jira rechazó la consulta. Comprueba el tablero y el sprint.',
        401: 'Vuelve a conectar tu cuenta de Jira.',
        403: 'Tu cuenta no tiene permiso para esta consulta de Jira.',
        404: 'El recurso de Jira no existe o no es visible para tu cuenta.',
        429: 'Jira ha limitado las consultas. Espera antes de actualizar.',
      };
      throw new Error(
        problem[status] ||
          'Jira no está disponible. Vuelve a intentarlo más tarde.',
        { cause: status },
      );
    }
    try {
      return JSON.parse(reply.body);
    } catch {
      throw invalid();
    }
  }

  async function optional(path) {
    try {
      return await get(path);
    } catch (err) {
      // Los ámbitos de configuración y catálogo son independientes del acceso a las tareas.
      if ([401, 403, 404].includes(err.cause)) return null;
      throw err;
    }
  }

  // Los listados Agile usan desplazamientos, incluso cuando Jira reduce el tamaño de página.
  async function listing(path, query, keep, format) {
    const result = [];
    const seen = new Set();
    let offset = 0;
    for (let page = 1; ; page++) {
      const data = await get(path, {
        ...query,
        startAt: String(offset),
        maxResults: '50',
      });
      if (
        !Array.isArray(data?.values) ||
        (data.startAt != null && data.startAt !== offset)
      )
        throw invalid();
      for (const item of data.values) {
        const key = id(item?.id);
        if (seen.has(key)) throw invalid();
        seen.add(key);
        if (keep(item))
          result.push({
            id: key,
            name: text(item.name) || key,
            ...format(item),
          });
      }
      offset += data.values.length;
      if (data.isLast === true && Number.isInteger(data.total) && offset !== data.total)
        throw invalid();
      const more =
        data.isLast === false ||
        (data.isLast !== true &&
          (Number.isInteger(data.total)
            ? offset < data.total
            : data.values.length >= (data.maxResults || 50)));
      checkLimit(offset, more, page);
      if (!more) return result;
      if (!data.values.length) throw invalid();
    }
  }

  return {
    boards: () =>
      listing(
        BOARD,
        { type: 'scrum' },
        (b) => !b.type || b.type === 'scrum',
        () => ({}),
      ),
    sprints: async (boardId) =>
      listing(
        BOARD + '/' + id(boardId) + '/sprint',
        { state: 'active' },
        (sprint) => sprint.state === 'active',
        (sprint) => ({
          goal: text(sprint.goal),
          startDate: text(sprint.startDate),
          endDate: text(sprint.endDate),
        }),
      ),
    async load(boardId, sprintId) {
      const board = id(boardId);
      const sprint = id(sprintId);
      const warnings = new Set();
      const [config, catalog] =
        options.metadata !== true
          ? [null, null]
          : await Promise.all([
              optional(BOARD + '/' + board + '/configuration'),
              optional('/rest/api/3/field'),
            ]);
      const meta = metadata(config, catalog, warnings);
      if (custom(options.points)) {
        meta.points = options.points;
        for (const entry of warnings)
          if (
            entry.startsWith('Sin campo') ||
            entry.startsWith('Campo de puntos') ||
            entry.startsWith('Las estimaciones')
          )
            warnings.delete(entry);
      }
      if (custom(options.flag)) meta.flag = options.flag;
      if (!meta.flag)
        warnings.add(
          'Avisos basados en las marcas visibles y el nombre del estado.',
        );
      const fields = [
        'summary',
        'status',
        'assignee',
        'priority',
        'issuetype',
        'flagged',
        meta.flag,
        meta.points,
      ]
        .filter(Boolean)
        .join(',');
      // La ruta enhanced limita la consulta a la intersección del tablero y el sprint.
      const path =
        '/rest/software/1.0/board/' + board + '/sprint/' + sprint + '/issue';
      const issues = [];
      const keys = new Set();
      const tokens = new Set();
      let token;
      for (let page = 1; ; page++) {
        const query = { fields, maxResults: '50' };
        if (token) query.nextPageToken = token;
        const data = await get(path, query);
        if (!Array.isArray(data?.issues)) throw invalid();
        for (const row of data.issues) {
          const issue = issueOf(row, meta, warnings);
          if (keys.has(issue.key))
            throw new Error(
              'El sprint cambió durante la consulta. Actualiza para recalcularlo.',
            );
          keys.add(issue.key);
          issues.push(issue);
        }
        token = data.nextPageToken;
        if (
          (token != null && typeof token !== 'string') ||
          tokens.has(token) ||
          (!token && (data.isLast === false || data.total > issues.length))
        )
          throw invalid();
        checkLimit(issues.length, Boolean(token), page);
        if (!token) break;
        tokens.add(token);
      }
      return { issues, warnings: [...warnings] };
    },
  };
}
