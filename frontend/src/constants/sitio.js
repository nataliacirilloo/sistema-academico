export const NOMBRE_SITIO = 'Eska';

export const EMAIL_CONTACTO = import.meta.env.VITE_CONTACT_EMAIL || '';

const ORDINALES = ['Primer', 'Segundo', 'Tercer', 'Cuarto', 'Quinto', 'Sexto', 'Séptimo'];

/** "Primer año", "Segundo año"… */
export function anioEnPalabras(anio) {
    return `${ORDINALES[anio - 1] ?? `${anio}°`} año`;
}

/** Título del grupo de materias de un cuatrimestre del plan. */
export function cuatrimestreEnPalabras(cuatrimestre) {
    if (cuatrimestre === 0) return 'Anuales';
    return `${ORDINALES[cuatrimestre - 1] ?? `${cuatrimestre}°`} cuatrimestre`;
}
