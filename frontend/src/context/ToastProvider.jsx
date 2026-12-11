import { useCallback, useMemo, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { ToastContext } from './toastContext';

const DURACION_MS = 4500;

const ICONOS = {
    success: CircleCheck,
    error: CircleAlert,
};

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);
    const siguienteId = useRef(0);

    const cerrar = useCallback((id) => {
        setToasts((actuales) => actuales.filter((t) => t.id !== id));
    }, []);

    const mostrar = useCallback((tipo, mensaje) => {
        siguienteId.current += 1;
        const id = siguienteId.current;
        setToasts((actuales) => [...actuales.slice(-2), { id, tipo, mensaje }]);
        window.setTimeout(() => cerrar(id), DURACION_MS);
    }, [cerrar]);

    const api = useMemo(() => ({
        success: (mensaje) => mostrar('success', mensaje),
        error: (mensaje) => mostrar('error', mensaje),
    }), [mostrar]);

    return (
        <ToastContext.Provider value={api}>
            {children}
            <div className="toast-region" role="status" aria-live="polite">
                {toasts.map(({ id, tipo, mensaje }) => {
                    const Icono = ICONOS[tipo];
                    return (
                        <div key={id} className="toast">
                            <Icono size={18} className={`toast__icon--${tipo}`} aria-hidden="true" />
                            <span className="toast__message">{mensaje}</span>
                            <button type="button" className="toast__close" onClick={() => cerrar(id)} aria-label="Cerrar aviso">
                                <X size={16} aria-hidden="true" />
                            </button>
                        </div>
                    );
                })}
            </div>
        </ToastContext.Provider>
    );
};
