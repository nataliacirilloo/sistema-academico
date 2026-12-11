export const FILTROS_INICIALES = { texto: '', anio: '', cuatrimestre: '', estado: '' };

/** Minúsculas y sin tildes, para buscar "matematica" y encontrar "Matemática". */
export const normalizarTexto = (texto) =>
    (texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
