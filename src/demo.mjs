import { view } from './view.mjs';
const people = ['Ana Martín', 'Sergio López', 'Leo Vidal', 'Inés Cano', ''];
const states = ['Por hacer', 'En curso', 'En revisión', 'Hecho'];
const data = [
  [142, 'Añadir Apple Pay al formulario de pago', 0, 4, 5],
  [143, 'Validar el código postal de facturación', 0, 2, 3],
  [144, 'Actualizar el resumen del pedido', 0, 1, 2],
  [130, 'Evitar cobros duplicados al reintentar', 1, 0, 5, true, 'Error'],
  [132, 'Guardar la dirección de entrega', 1, 1, 3],
  [137, 'Devolver el foco al primer campo con error', 1, 3, 2, false, 'Tarea'],
  [128, 'Calcular el descuento antes de aplicar el IVA', 2, 2, 3],
  [139, 'Revisar el contraste de los botones', 2, 3, 2, false, 'Tarea'],
  [124, 'Mostrar los gastos de envío antes del pago', 3, 1, 5],
  [125, 'Redondear el total a dos decimales', 3, 0, 2, false, 'Error'],
  [127, 'Permitir compras sin crear una cuenta', 3, 3, 5],
  [133, 'Añadir pruebas para cupones caducados', 3, 2, 3, false, 'Tarea'],
];
const alt = [
  [201, 'Revisar permisos de la cuenta', 0, 3, null],
  [207, 'Corregir la carga de las preferencias', 1, 1, 3],
  [209, 'Eliminar claves obsoletas de la sesión', 3, 0, 2],
];
const issues = (rows) =>
  rows.map(([k, title, s, p, points, flagged = false, type = 'Historia']) => ({
    key: 'WEB-' + k,
    title,
    status: states[s],
    category: ['todo', 'doing', 'doing', 'done'][s],
    assignee: people[p],
    accountId: people[p] ? String(p + 1) : '',
    priority: flagged ? 'Crítica' : s === 1 ? 'Alta' : 'Media',
    points,
    flagged,
    type,
  }));
const date = (d) => {
  let now = new Date();
  now.setDate(now.getDate() + d);
  return now.toISOString();
};
const active = [
  {
    id: '24',
    name: 'Sprint 24 · Pago exprés',
    goal: 'Reducir los pasos de compra y asegurar que cada pedido se cobra una sola vez.',
    startDate: date(-8),
    endDate: date(5),
  },
  {
    id: '4',
    name: 'Sprint 4 · Cuentas',
    goal: 'Simplificar la gestión de las preferencias.',
    startDate: date(-3),
    endDate: date(10),
  },
];
view(
  {
    boards: async () => [
      { id: '1', name: 'Tienda web' },
      { id: '2', name: 'Plataforma' },
    ],
    sprints: async (b) => (b === '1' ? active : []),
    load: async (b, s) => ({
      issues: issues(s === '24' ? data : alt),
      warnings: [],
    }),
  },
  { demo: true },
);
