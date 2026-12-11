import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api';
import { limpiarProgresoInvitado, progresoPendiente } from '../services/progresoInvitado';
import { getErrorMessage } from '../utils/apiError';

/**
 * Si quedó progreso del modo invitado marcado para guardar, lo importa a la cuenta
 * apenas se monta el panel. `onMigrado` recibe la respuesta de la importación.
 */
export function useMigracionInvitado(onMigrado) {
    const [estado, setEstado] = useState(() => (progresoPendiente() ? 'migrando' : 'inactivo'));
    const [error, setError] = useState(null);
    const enCurso = useRef(false);

    useEffect(() => {
        const pendiente = progresoPendiente();
        if (estado !== 'migrando' || !pendiente || enCurso.current) return;
        enCurso.current = true;
        api.post(`/planes-base/${pendiente.slug}/importar`, { progreso: pendiente.progreso })
            .then(({ data }) => {
                limpiarProgresoInvitado();
                setEstado('listo');
                onMigrado(data);
            })
            .catch((err) => {
                setError(getErrorMessage(err, 'No se pudo guardar tu progreso del modo invitado.'));
                setEstado('error');
            })
            .finally(() => {
                enCurso.current = false;
            });
    }, [estado, onMigrado]);

    const reintentar = useCallback(() => {
        setError(null);
        setEstado('migrando');
    }, []);

    return { migrando: estado === 'migrando', error: estado === 'error' ? error : null, reintentar };
}
