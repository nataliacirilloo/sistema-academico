import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

/**
 * Diálogo modal sobre <dialog> nativo: foco atrapado, Escape para cerrar y fondo inerte.
 * Se cierra también al hacer clic en el fondo difuminado.
 */
const Modal = ({ open, onClose, titulo, descripcion, pie, ancho = 'md', className = '', children }) => {
    const dialogRef = useRef(null);
    const tituloId = useId();
    const descripcionId = useId();

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    }, [open]);

    return (
        <dialog
            ref={dialogRef}
            className={`modal modal--${ancho} ${className}`.trim()}
            aria-labelledby={tituloId}
            aria-describedby={descripcion ? descripcionId : undefined}
            onClose={onClose}
            onClick={(e) => {
                if (e.target === dialogRef.current) onClose();
            }}
        >
            <div className="modal__panel">
                <header className="modal__header">
                    <div className="modal__titulos">
                        <h2 id={tituloId}>{titulo}</h2>
                        {descripcion && <p id={descripcionId} className="card__subtitle">{descripcion}</p>}
                    </div>
                    <button type="button" className="btn btn--ghost btn--sm btn--icon modal__cerrar" onClick={onClose} aria-label="Cerrar">
                        <X size={18} aria-hidden="true" />
                    </button>
                </header>
                <div className="modal__cuerpo">{children}</div>
                {pie && <footer className="modal__pie">{pie}</footer>}
            </div>
        </dialog>
    );
};

export default Modal;
