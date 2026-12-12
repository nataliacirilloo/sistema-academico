export const DIAS = [
    { valor: 1, corto: 'Lun', largo: 'Lunes' },
    { valor: 2, corto: 'Mar', largo: 'Martes' },
    { valor: 3, corto: 'Mié', largo: 'Miércoles' },
    { valor: 4, corto: 'Jue', largo: 'Jueves' },
    { valor: 5, corto: 'Vie', largo: 'Viernes' },
    { valor: 6, corto: 'Sáb', largo: 'Sábado' },
];

// Rosa queda fuera: se parece al rojo suave de los choques
export const TONOS_MATERIA = ['menta', 'celeste', 'lavanda', 'durazno', 'manteca', 'aqua'];

/** "18:30" → 1110 */
export function aMinutos(hora) {
    const [h, m] = hora.split(':').map(Number);
    return h * 60 + m;
}

/** Ids de los bloques que se superponen con otro el mismo día. */
export function detectarChoques(horarios) {
    const choques = new Set();
    const pares = [];
    for (let i = 0; i < horarios.length; i += 1) {
        for (let j = i + 1; j < horarios.length; j += 1) {
            const a = horarios[i];
            const b = horarios[j];
            if (a.diaSemana === b.diaSemana
                && aMinutos(a.horaInicio) < aMinutos(b.horaFin)
                && aMinutos(b.horaInicio) < aMinutos(a.horaFin)) {
                choques.add(a.id);
                choques.add(b.id);
                pares.push([a, b]);
            }
        }
    }
    return { choques, pares };
}

/** Rango de horas a mostrar: de 8 a 23 como mínimo, ampliado si algún bloque se sale. */
export function rangoHoras(horarios) {
    let desde = 8 * 60;
    let hasta = 23 * 60;
    for (const h of horarios) {
        desde = Math.min(desde, Math.floor(aMinutos(h.horaInicio) / 60) * 60);
        hasta = Math.max(hasta, Math.ceil(aMinutos(h.horaFin) / 60) * 60);
    }
    return { desde, hasta };
}

/**
 * Carril de cada bloque dentro de su día, para mostrar lado a lado los que se superponen.
 * Devuelve Map(id → { carril, carriles }).
 */
export function asignarCarriles(horariosDelDia) {
    const ordenados = [...horariosDelDia].sort((a, b) => aMinutos(a.horaInicio) - aMinutos(b.horaInicio));
    const finDeCarril = [];
    const carrilDe = new Map();
    for (const h of ordenados) {
        let carril = finDeCarril.findIndex((fin) => fin <= aMinutos(h.horaInicio));
        if (carril === -1) carril = finDeCarril.length;
        finDeCarril[carril] = aMinutos(h.horaFin);
        carrilDe.set(h.id, carril);
    }
    const carriles = Math.max(finDeCarril.length, 1);
    return new Map([...carrilDe].map(([id, carril]) => [id, { carril, carriles }]));
}
