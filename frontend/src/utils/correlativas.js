import { ESTADOS } from '../constants/estados';
import { ReglaError } from './apiError';

/** Mínima de aprobación del backend (app.academico.nota-minima-aprobacion). */
export const NOTA_APROBACION_POR_DEFECTO = 4;

/**
 * Motor de correlativas del modo invitado, equivalente al del backend.
 * `progreso` guarda lo que marcó la persona: { [codigo]: { estado, nota } }.
 * Una materia solo cuenta como aprobada si además lo están todas sus correlativas,
 * así que desaprobar una correlativa bloquea lo que dependía de ella sin borrar
 * lo marcado: al volver a aprobarla, todo reaparece.
 */
export function aplicarProgreso(materiasPlan, progreso) {
    const porCodigo = new Map(materiasPlan.map((m) => [m.codigo, m]));
    const aprobadas = new Map();

    const estaAprobada = (codigo, camino = new Set()) => {
        if (aprobadas.has(codigo)) return aprobadas.get(codigo);
        if (camino.has(codigo) || !porCodigo.has(codigo)) return false;
        camino.add(codigo);
        const valor = progreso[codigo]?.estado === 'APROBADA'
            && porCodigo.get(codigo).correlativas.every((c) => estaAprobada(c, camino));
        aprobadas.set(codigo, valor);
        return valor;
    };

    return materiasPlan.map((materia) => {
        const faltantes = materia.correlativas.filter((c) => !estaAprobada(c));
        const marcado = progreso[materia.codigo];
        let estado = 'PENDIENTE';
        if (faltantes.length > 0) estado = 'BLOQUEADA';
        else if (marcado?.estado === 'APROBADA' || marcado?.estado === 'CURSANDO') estado = marcado.estado;

        return {
            ...materia,
            id: materia.codigo,
            estado,
            nota: estado === 'BLOQUEADA' ? null : marcado?.nota ?? null,
            esCursable: estado === 'PENDIENTE',
            correlativasFaltantes: faltantes.map((c) => porCodigo.get(c)?.nombre ?? c),
        };
    });
}

/**
 * Aplica un cambio de estado o nota con las mismas reglas que el PATCH del backend.
 * Devuelve el progreso nuevo o lanza ReglaError con el motivo.
 */
export function actualizarProgreso(progreso, materia, cambios, notaMinima) {
    const nuevoEstado = cambios.estado ?? materia.estado;
    if (nuevoEstado === 'BLOQUEADA') {
        throw new ReglaError('El estado Bloqueada lo asigna el sistema según las correlativas.');
    }
    const avanza = nuevoEstado === 'CURSANDO' || nuevoEstado === 'APROBADA';
    if (nuevoEstado !== materia.estado && avanza && materia.correlativasFaltantes.length > 0) {
        throw new ReglaError(`No se puede pasar ${materia.nombre} a ${ESTADOS[nuevoEstado].label.toLowerCase()}: `
            + `faltan aprobar ${materia.correlativasFaltantes.join(', ')}.`);
    }

    const informada = 'nota' in cambios;
    let nota = informada ? cambios.nota : materia.nota;
    if (nota != null && (nota >= notaMinima) !== (nuevoEstado === 'APROBADA')) {
        if (!informada) {
            nota = null;
        } else if (nuevoEstado === 'APROBADA') {
            throw new ReglaError(`Con ${nota} la materia no queda aprobada (la mínima es ${notaMinima}). `
                + 'Registrala como aplazo sin marcarla aprobada.');
        } else {
            throw new ReglaError(`Una nota de ${notaMinima} o más solo puede cargarse en una materia aprobada.`);
        }
    }

    const siguiente = { ...progreso };
    if (nuevoEstado === 'PENDIENTE' && nota == null) {
        delete siguiente[materia.codigo];
    } else {
        siguiente[materia.codigo] = { estado: nuevoEstado, nota };
    }
    return siguiente;
}

/** Progreso efectivo (sin lo que quedó bloqueado) en el formato que recibe el backend. */
export function progresoParaGuardar(materias) {
    return materias
        .filter((m) => m.estado === 'APROBADA' || m.estado === 'CURSANDO' || m.nota != null)
        .map(({ codigo, estado, nota }) => ({ codigo, estado, nota }));
}

/** Métricas con la misma forma que GET /materias/dashboard. */
export function resumirAvance(materias, notaMinima, carrera) {
    const materiasPorEstado = { APROBADA: 0, CURSANDO: 0, PENDIENTE: 0, BLOQUEADA: 0 };
    materias.forEach((m) => { materiasPorEstado[m.estado] += 1; });

    const notas = materias.map((m) => m.nota).filter((n) => n != null);
    const notasAprobadas = materias.filter((m) => m.estado === 'APROBADA' && m.nota != null).map((m) => m.nota);
    const aprobadas = materiasPorEstado.APROBADA;

    return {
        carrera,
        totalMaterias: materias.length,
        materiasAprobadas: aprobadas,
        materiasPorEstado,
        porcentajeAvance: materias.length ? redondear((aprobadas * 100) / materias.length) : 0,
        promedioSinAplazos: promedio(notasAprobadas),
        promedioConAplazos: promedio(notas),
        cantidadAplazos: notas.filter((n) => n < notaMinima).length,
        notaMinimaAprobacion: notaMinima,
    };
}

/**
 * Para cada materia, cuántas materias todavía no aprobadas dependen de ella directa o
 * indirectamente. Las que más destraban son los "cuellos de botella" del plan.
 */
export function contarDesbloqueos(materias) {
    const dependientes = new Map();
    for (const materia of materias) {
        for (const codigo of materia.correlativas ?? []) {
            if (!dependientes.has(codigo)) dependientes.set(codigo, []);
            dependientes.get(codigo).push(materia);
        }
    }

    const conteo = new Map();
    for (const materia of materias) {
        if (!materia.codigo) continue;
        const alcanzadas = new Set();
        const pendientes = [materia.codigo];
        while (pendientes.length > 0) {
            for (const dependiente of dependientes.get(pendientes.pop()) ?? []) {
                if (dependiente.estado !== 'APROBADA' && !alcanzadas.has(dependiente.codigo)) {
                    alcanzadas.add(dependiente.codigo);
                    pendientes.push(dependiente.codigo);
                }
            }
        }
        conteo.set(materia.codigo, alcanzadas.size);
    }
    return conteo;
}

function promedio(notas) {
    if (notas.length === 0) return null;
    return redondear(notas.reduce((a, b) => a + b, 0) / notas.length);
}

function redondear(valor) {
    return Math.round(valor * 100) / 100;
}
