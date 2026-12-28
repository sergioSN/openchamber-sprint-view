# Sprint View para OpenChamber

[English](README.md) · [Instalación](#instalar-sprint-view) · [Permisos](#permisos-de-lectura) · [Desarrollo](#desarrollo-y-comprobaciones)

Prototipo 0.1.1 de solo lectura para OpenChamber 2.11.1 o posterior y Jira Software Cloud. Consulta el avance por tareas y puntos, filtra por persona y revisa los impedimentos desde el panel. Puedes instalar la extensión por sí sola. Cada usuario conecta su propia cuenta de Jira.

## Probar un sprint antes de conectar Jira

Tras instalar la extensión, elige **Ver sprint de ejemplo** en la pantalla de conexión. En **Faro Digital**, cambia entre los dos sprints de muestra o filtra por persona. **Plataforma** no tiene sprint activo. **Salir del ejemplo** te devuelve al inicio. El recorrido usa datos ficticios sin consultar Jira. Conectar una cuenta con un Cloud ID válido abre su tablero real.

## Llevar un enlace a Team Spaces

Abre **WEB-142** en el ejemplo o una tarea válida en un tablero conectado. Comprueba el enlace antes de elegir **Copiar para Team Spaces**. Con datos reales, el dominio opcional debe corresponder al mismo sitio que tu **Cloud ID**. El panel no puede comprobar esa relación. En el ejemplo solo **WEB-142** ofrece un enlace, que apunta a una dirección reservada para la práctica.

Se copia únicamente la URL de la tarea. Si la copia falla, copia la selección manualmente. Pégala en **Enlace a Jira u otra tarea** al crear o editar una tarea de Team Spaces. Revisa quién tiene acceso al tablero antes de guardar. El enlace puede revelar el sitio y la clave de la tarea. Compartir la URL no concede acceso a Jira. Borra el portapapeles al terminar. Puedes usar Sprint View de forma independiente.

## Si ya tienes la extensión Jira de pgquiles

En [Jira 0.6.0](https://github.com/pgquiles/openchamber-jira/blob/v0.6.0/README.md) puedes ver las tareas del sprint desde **Issues and PRs**. Pulsa **Ctrl+K** y luego **B** (en Mac, **⌘K** y luego **B**). Selecciona **Jira → Todos los grupos** y elige el sprint activo que aparece bajo tu tablero Scrum. Para incluir las tareas terminadas y las de otras personas, selecciona **Todos** en Estado y **Cualquiera** en Personas.

Sprint View es independiente. Añade una vista del avance del equipo por tareas y puntos, con búsqueda, filtros y tarjetas agrupadas por estado. Puedes usar cualquiera de las dos extensiones por separado.

## Instalar Sprint View

1. En OpenChamber, ve a **Ajustes → Extensiones → Añadir** y pega la URL Git del repositorio o selecciona `openchamber-sprint-view-0.1.1.zip` tras [compilarlo](#desarrollo-y-comprobaciones). Revisa la integración y confirma la instalación.
2. Con la sesión de Jira iniciada, abre `https://TU-SITIO.atlassian.net/_edge/tenant_info` sustituyendo TU-SITIO por el nombre de tu sitio. Copia el valor de `cloudId`, un identificador de tipo UUID.
3. En **Ajustes → Extensiones → Sprint View**, pega el **Cloud ID**. Opcionalmente indica el dominio del mismo sitio, por ejemplo `equipo.atlassian.net`, para habilitar **Abrir en Jira**. Si quieres que se abra un tablero concreto, indica el número que sigue a `/boards/` en su URL.
4. Si la política de tu organización lo permite, crea un [token de API de Atlassian con ámbitos](https://id.atlassian.com/manage-profile/security/api-tokens) para Jira. Selecciona solo los permisos de lectura indicados abajo. Consulta la [guía de Atlassian](https://support.atlassian.com/atlassian-account/docs/manage-api-tokens-for-your-atlassian-account/) para crear o revocar el token.
5. En **Ajustes → Integraciones → Sprint View**, introduce el correo de tu cuenta de Atlassian y el token. Usa únicamente el formulario de integración para las credenciales. OpenChamber gestiona esta conexión independientemente de otras extensiones de Jira.
6. Abre **Sprint View** y elige el tablero Scrum. Si hay varios sprints activos, elige el que quieras consultar. Pulsa **Actualizar** para volver a consultar Jira.

## Permisos de lectura

El modo básico utiliza los siguientes ámbitos para [consultar tableros, sprints y tareas](https://developer.atlassian.com/cloud/jira/software/rest/api-group-board/).

- `read:board-scope:jira-software`
- `read:project:jira`
- `read:sprint:jira-software`
- `read:issue-details:jira`
- `read:jql:jira`

Los permisos efectivos también dependen del acceso de la cuenta al tablero, al filtro, a los proyectos y a las tareas.

### Puntos e impedimentos opcionales

Si conoces los identificadores de los campos, indica el campo numérico de puntos y el de impedimentos en los ajustes de Sprint View. Tienen el formato `customfield_10016`. La numeración depende del sitio. Los valores manuales se aplican a todos los tableros que abras y tienen prioridad sobre la detección automática.

De forma predeterminada está desactivada la opción **Consultar configuración y catálogo de campos**. Actívala para intentar detectar los campos solo si tu organización autoriza también estos ámbitos de lectura de la [configuración del tablero](https://developer.atlassian.com/cloud/jira/software/rest/api-group-board/) y del [catálogo de campos](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-fields/#api-rest-api-3-field-get).

- `read:board-scope.admin:jira-software`
- `read:field:jira`
- `read:avatar:jira`
- `read:project-category:jira`
- `read:field-configuration:jira`

## Cómo leer el panel

- **Cobertura.** Solo se muestran las tareas visibles para tu cuenta que pertenecen al tablero y al sprint seleccionados. Si varios equipos comparten sprint, el filtro del tablero puede dejar fuera tareas de otros equipos.
- **Avance.** El porcentaje es la proporción de tareas cuya categoría de estado en Jira es Hecho (`done`), incluidas las canceladas si Jira las clasifica así. Los filtros locales mantienen el total del equipo. Las columnas corresponden a estados con tareas visibles. Pueden diferir de las columnas personalizadas del tablero original.
- **Puntos.** La primera cifra suma los puntos de las tareas terminadas y la segunda suma todos los puntos disponibles. Un guion indica que falta la estimación. Una estimación de cero se conserva.
- **Con aviso.** Muestra tareas con una marca visible de Jira, con el campo de impedimento activo o con un estado de bloqueo reconocido. No se analizan vínculos de dependencia entre tareas.
- **Detalle.** Abre una tarjeta para consultar responsable, prioridad, tipo, estado y puntos. Con el dominio configurado puedes abrir la tarea en Jira.

## Conexión y límites

La extensión solicita operaciones GET a través de OpenChamber bajo `https://api.atlassian.com/ex/jira/{cloudId}`. El panel no recibe el token ni guarda copias locales de las tareas. Esta versión no admite Jira Data Center.

En caso de error 401, revisa el sitio, el correo, los ámbitos y la caducidad del token. Vuelve a conectar la integración si OpenChamber la ha desconectado. Si recibes un 403, comprueba los permisos del tablero y de los proyectos. Ante un 429, espera antes de actualizar. Si una consulta supera 2.000 elementos o 100 páginas, o hay duplicados durante la paginación, vuelve a consultar o abre Jira para evitar interpretar un total parcial.

## Desarrollo y comprobaciones

Usa Node.js 24.10 o posterior, pnpm 12.30.1 y Chromium. Si tienes Corepack, ejecuta `corepack enable pnpm` una vez para usar la versión fijada en `package.json`. Ejecuta estos comandos desde la raíz del repositorio.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm run bundle
pnpm run test:web
```

- `pnpm run bundle` prueba el cliente, compila el panel, actualiza los avisos de licencia, valida el paquete con el SDK y escribe el ZIP instalable y su suma SHA-256 en `dist/`.
- `pnpm run test:web` comprueba la interfaz con Chromium y un anfitrión simulado. Si el navegador está fuera de `/usr/bin/chromium`, indica su ruta en `CHROMIUM_PATH`.
- Abre `dist/demo-sprint.html` para probar filtros y tarjetas sin conexión con datos ficticios. Este HTML independiente usa el mismo ejemplo que el ZIP instalable.

Para validar en tu sitio, compara las tareas y los puntos visibles con el mismo tablero de Jira bajo la misma cuenta. Las pruebas automatizadas simulan las respuestas de Jira.
