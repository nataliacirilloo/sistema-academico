import { CircleCheck, CircleDot, Circle, Lock } from 'lucide-react';

// `color` se usa solo en gráficos; paleta validada para daltonismo sobre fondo blanco.
// Los badges usan los tokens --estado-* de index.css.
export const ESTADOS = {
  APROBADA: { label: 'Aprobada', icon: CircleCheck, className: 'estado--aprobada', color: '#18865A' },
  CURSANDO: { label: 'Cursando', icon: CircleDot, className: 'estado--cursando', color: '#2F6DB5' },
  PENDIENTE: { label: 'Pendiente', icon: Circle, className: 'estado--pendiente', color: '#C98A1E' },
  BLOQUEADA: { label: 'Bloqueada', icon: Lock, className: 'estado--bloqueada', color: '#A0525F' },
};

export const ORDEN_ESTADOS = ['APROBADA', 'CURSANDO', 'PENDIENTE', 'BLOQUEADA'];

// BLOQUEADA la asigna el backend según las correlativas
export const ESTADOS_EDITABLES = ['PENDIENTE', 'CURSANDO', 'APROBADA'];

export const NOTA_MINIMA = 1;
export const NOTA_MAXIMA = 10;
