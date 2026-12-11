/**
 * Auspiciantes locales (fotocopiadoras, academias, etc.) que se muestran en los AdSlot
 * cuando VITE_ENABLE_ADS=true y VITE_ADS_PROVIDER=auspiciantes.
 *
 * Cada entrada: { nombre, texto?, url, imagen?, ancho?, alto?, slots: ['landing', 'sidebar', ...] }
 * Usá slots: ['*'] para que aparezca en cualquier espacio sin auspiciante propio.
 */
export const AUSPICIANTES = [];
