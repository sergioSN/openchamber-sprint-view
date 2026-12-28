# Plan de validación · Sprint de ejemplo y enlaces privados

[English](2026-12-28-sprint-handoff-plan.md)

[Diseño](../specs/2026-12-28-sprint-handoff-design.es.md)

## S1 · `pnpm run test:web`

Ofrece un ejemplo sin conexión en la pantalla inicial. Mantén la demo HTML. Reutiliza los tableros de ejemplo, identifica los datos ficticios en todo momento y descártalos al volver o al conectar. El ejemplo funciona sin peticiones.

`src/main.mjs`, `src/demo.mjs`, `src/sample.mjs`, `src/view.mjs`, `panel/style.css`, `panel/main.js`, `tests/ui.cjs`.

## S2 · `pnpm run bundle`

Permite copiar un único enlace canónico a la tarea tras revisar el sitio. Rechaza entradas inválidas. Usa exclusivamente una dirección local reservada en el ejemplo. Si el portapapeles no está disponible, permite la selección manual. Prueba el panel en pantallas estrechas.

`src/main.mjs`, `src/view.mjs`, `src/link.mjs`, `panel/style.css`, `panel/main.js`, `tests/link.test.mjs`, `tests/ui.cjs`, `tests/harness.cjs`.

## S3 · `pnpm run check`

Documenta el uso sin conexión, el contenido del portapapeles, el acceso individual y el recorrido opcional en Team Spaces en ambos idiomas. Actualiza la versión del paquete independiente y comprueba su archivo y permisos.

`package.json`, `README.md`, `README.es.md`, `tests/docs.test.mjs`.

Ejecuta primero las pruebas de cada cambio y repítelas tras la implementación. Termina con las comprobaciones del proyecto y una prueba manual en una instalación de ensayo.
