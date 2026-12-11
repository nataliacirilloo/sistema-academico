import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import { getErrorMessage } from '../utils/apiError';

/**
 * GET con estado de carga y error. Mientras recarga conserva los datos anteriores
 * para no parpadear. Cambiar `params` o llamar a `reload()` vuelve a pedir.
 */
export function useApiQuery(path, params) {
    const [version, setVersion] = useState(0);
    const [state, setState] = useState({ key: null, data: undefined, error: null });
    const key = JSON.stringify([path, params ?? null, version]);

    useEffect(() => {
        let activo = true;
        const [ruta, parametros] = JSON.parse(key);
        api.get(ruta, { params: parametros ?? undefined })
            .then(({ data }) => {
                if (activo) setState({ key, data, error: null });
            })
            .catch((error) => {
                if (activo) {
                    setState((prev) => ({ key, data: prev.data, error: getErrorMessage(error) }));
                }
            });
        return () => {
            activo = false;
        };
    }, [key]);

    const reload = useCallback(() => setVersion((v) => v + 1), []);

    return {
        data: state.data,
        error: state.key === key ? state.error : null,
        loading: state.key !== key,
        reload,
    };
}
