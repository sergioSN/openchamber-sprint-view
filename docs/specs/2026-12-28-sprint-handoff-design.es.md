# Sprint de ejemplo y enlaces privados

[English](2026-12-28-sprint-handoff-design.md)

Quien acaba de instalar Sprint View puede probarlo antes de conectar Jira. El ZIP independiente y la demo HTML comparten un tablero Scrum ficticio. Cambiar de cuenta cierra el ejemplo y el detalle de la tarea. Los datos de muestra se consultan sin conectar servicios. Para datos reales hace falta la integración individual de solo lectura.

Al elegir una tarea, muestra el destino antes de copiar solo su enlace. La copia es voluntaria y explícita. Título, comentarios, responsable y credenciales quedan fuera del portapapeles. La persona puede pegar el enlace en Team Spaces u otra herramienta y revisar quién tiene acceso antes de compartir. Hay que configurar el dominio del mismo sitio de Jira Cloud que el Cloud ID. El panel no puede comprobar por sí solo esa relación.

## Criterios y validación

- **S1** Ofrece un ejemplo sin conexión en la pantalla inicial. Mantén la demo HTML. Reutiliza los tableros de ejemplo, identifica los datos ficticios en todo momento y descártalos al volver o al conectar. El ejemplo funciona sin peticiones. Ver `pnpm run test:web`.
- **S2** Permite copiar un único enlace canónico a la tarea tras revisar el sitio. Rechaza entradas inválidas. Usa exclusivamente una dirección local reservada en el ejemplo. Si el portapapeles no está disponible, permite la selección manual. Prueba el panel en pantallas estrechas. Ver `pnpm run bundle`.
- **S3** Documenta el uso sin conexión, el contenido del portapapeles, el acceso individual y el recorrido opcional en Team Spaces en ambos idiomas. Actualiza la versión del paquete independiente y comprueba su archivo y permisos. Ver `pnpm run check`.

[Plan de validación](../plans/2026-12-28-sprint-handoff-plan.es.md)
