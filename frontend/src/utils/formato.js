const decimales = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const porcentaje = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 });

/** Promedio con dos decimales o una raya si todavía no hay notas. */
export function formatearPromedio(valor) {
  return valor == null ? '—' : decimales.format(valor);
}

export function formatearPorcentaje(valor) {
  return porcentaje.format(valor ?? 0);
}

/** "1° año" · "2° cuat." · "Anual" (cuatrimestre 0). */
export function formatearAnio(anio) {
  return `${anio}° año`;
}

export function formatearCuatrimestre(cuatrimestre) {
  return cuatrimestre === 0 ? 'Anual' : `${cuatrimestre}° cuat.`;
}
