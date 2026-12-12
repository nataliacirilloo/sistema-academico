import { MAXIMO_LISTA } from './tarjetaAvance';

export const MODOS = {
    ANIO_ACTUAL: 'anio-actual',
    ANIO_PLAN: 'anio-plan',
    ELEGIR: 'elegir',
};

/** "Todos" en el selector de año del plan. */
export const TODOS_LOS_ANIOS = 0;

const porPlan = (a, b) => a.anio - b.anio || a.cuatrimestre - b.cuatrimestre || a.nombre.localeCompare(b.nombre);

/** Aprobadas del usuario en el orden del plan. */
export const aprobadasDe = (materias) => materias.filter((m) => m.estado === 'APROBADA').sort(porPlan);

/**
 * Aprobadas con fecha en el año calendario indicado. Si ninguna tiene fecha de ese año,
 * las últimas aprobadas sin fecha (las de años del plan más avanzados), hasta llenar la tarjeta.
 */
export function aprobadasDelAnio(aprobadas, anioCalendario) {
    const delAnio = aprobadas.filter((m) => m.fechaAprobacion?.startsWith(`${anioCalendario}-`));
    if (delAnio.length > 0) return { materias: delAnio, conFecha: true };
    const sinFecha = aprobadas
        .filter((m) => !m.fechaAprobacion)
        .sort((a, b) => porPlan(b, a))
        .slice(0, MAXIMO_LISTA)
        .sort(porPlan);
    return { materias: sinFecha, conFecha: false };
}

/** Materias y período (rótulo corto junto al badge) según el modo elegido en el modal. */
export function seleccionarParaTarjeta({ aprobadas, modo, anioCalendario, anioPlan, elegidas }) {
    if (modo === MODOS.ANIO_PLAN) {
        const materias = anioPlan === TODOS_LOS_ANIOS ? aprobadas : aprobadas.filter((m) => m.anio === anioPlan);
        return { materias, periodo: anioPlan === TODOS_LOS_ANIOS ? 'Toda la carrera' : `${anioPlan}° año` };
    }
    if (modo === MODOS.ELEGIR) {
        return { materias: aprobadas.filter((m) => elegidas.has(m.id)), periodo: 'Mi selección' };
    }
    const { materias, conFecha } = aprobadasDelAnio(aprobadas, anioCalendario);
    return { materias, periodo: conFecha ? String(anioCalendario) : 'Recientes' };
}
