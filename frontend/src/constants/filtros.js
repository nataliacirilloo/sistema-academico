export const FILTROS_INICIALES = { texto: '', estado: '', rapido: '' };

/** Filtros rápidos (pills) sobre los estados de la materia. */
export const FILTROS_RAPIDOS = [
  { id: '', label: 'Todas', estados: null },
  { id: 'puedo-cursar', label: 'Puedo cursar', estados: ['HABILITADA'] },
  { id: 'cursando', label: 'Cursando', estados: ['CURSANDO', 'RECUPERATORIO'] },
  { id: 'proximo', label: 'Próximo cuatri', estados: ['PROXIMO_CUATRIMESTRE'] },
  { id: 'final', label: 'Final / Libre', estados: ['CURSADA_APROBADA', 'RENDIR_LIBRE'] },
];

/** Minúsculas y sin tildes, para buscar "matematica" y encontrar "Matemática". */
export const normalizarTexto = (texto) =>
    (texto ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
