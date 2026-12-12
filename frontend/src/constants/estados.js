import {
  CalendarClock,
  CircleCheck,
  CircleCheckBig,
  CircleDashed,
  CircleDot,
  Lock,
  NotebookPen,
  RotateCcw,
} from 'lucide-react';

// Badges: clases .estado--* de index.css (texto ≥ 6:1 sobre su pastel).
export const ESTADOS = {
  APROBADA: { label: 'Aprobada', icon: CircleCheckBig, className: 'estado--aprobada' },
  CURSADA_APROBADA: { label: 'Regular', icon: CircleCheck, className: 'estado--cursada-aprobada' },
  CURSANDO: { label: 'Cursando', icon: CircleDot, className: 'estado--cursando' },
  RECUPERATORIO: { label: 'Recuperatorio', icon: RotateCcw, className: 'estado--recuperatorio' },
  RENDIR_LIBRE: { label: 'Rendir libre', icon: NotebookPen, className: 'estado--rendir-libre' },
  PROXIMO_CUATRIMESTRE: { label: 'Próximo cuatri', icon: CalendarClock, className: 'estado--proximo' },
  HABILITADA: { label: 'Habilitada', icon: CircleDashed, className: 'estado--habilitada' },
  BLOQUEADA: { label: 'Bloqueada', icon: Lock, className: 'estado--bloqueada' },
};

export const ORDEN_ESTADOS = [
  'APROBADA',
  'CURSADA_APROBADA',
  'RENDIR_LIBRE',
  'CURSANDO',
  'RECUPERATORIO',
  'PROXIMO_CUATRIMESTRE',
  'HABILITADA',
  'BLOQUEADA',
];

// BLOQUEADA la asigna el backend; elegir HABILITADA vuelve la materia al cálculo automático
export const ESTADOS_EDITABLES = ORDEN_ESTADOS.filter((e) => e !== 'BLOQUEADA');

// Estados en los que la materia admite horarios de cursada
export const ESTADOS_CON_HORARIO = ['CURSANDO', 'PROXIMO_CUATRIMESTRE'];

/**
 * Los 8 estados agrupados en 5 series para los gráficos. `desde`/`hasta` son los extremos
 * del gradiente: el pastel de la marca y un paso más profundo (validado para daltonismo).
 */
export const GRUPOS_GRAFICO = [
  { id: 'aprobadas', label: 'Aprobadas', estados: ['APROBADA'], desde: '#52C49B', hasta: '#3FB58A' },
  { id: 'regulares', label: 'Regulares', estados: ['CURSADA_APROBADA', 'RENDIR_LIBRE'], desde: '#A78BFA', hasta: '#8A6AF0' },
  { id: 'cursando', label: 'Cursando', estados: ['CURSANDO', 'RECUPERATORIO'], desde: '#60B5F6', hasta: '#4FA8F0' },
  { id: 'por-cursar', label: 'Por cursar', estados: ['HABILITADA', 'PROXIMO_CUATRIMESTRE'], desde: '#F6C85F', hasta: '#DCA02C' },
  { id: 'bloqueadas', label: 'Bloqueadas', estados: ['BLOQUEADA'], desde: '#F48FB1', hasta: '#EE7FA6' },
];

export const NOTA_MINIMA = 1;
export const NOTA_MAXIMA = 10;
