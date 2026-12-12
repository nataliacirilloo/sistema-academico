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

