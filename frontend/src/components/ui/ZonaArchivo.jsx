import { useId, useState } from 'react';
import { ArrowDownToLine, FileCheck2 } from 'lucide-react';

function formatearTamano(bytes) {
    return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * Zona para elegir un archivo o soltarlo arrastrándolo. La validación del tipo y del tamaño
 * queda en manos de `onArchivo`, que recibe el archivo elegido.
 */
const ZonaArchivo = ({ accept, archivo, icono: Icono, titulo, onArchivo, className = '' }) => {
    const inputId = useId();
    const [arrastrando, setArrastrando] = useState(false);

    const empezarArrastre = (e) => {
        e.preventDefault();
        setArrastrando(true);
    };

    const IconoActual = arrastrando ? ArrowDownToLine : archivo ? FileCheck2 : Icono;
    const clases = ['dropzone', arrastrando && 'is-dragging', archivo && 'has-file', className].filter(Boolean).join(' ');

    return (
        <label
            htmlFor={inputId}
            className={clases}
            onDragEnter={empezarArrastre}
            onDragOver={empezarArrastre}
            onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setArrastrando(false);
            }}
            onDrop={(e) => {
                e.preventDefault();
                setArrastrando(false);
                onArchivo(e.dataTransfer.files?.[0]);
            }}
        >
            <input
                id={inputId}
                type="file"
                accept={accept}
                className="visually-hidden"
                onChange={(e) => {
                    onArchivo(e.target.files?.[0]);
                    // Permite volver a elegir el mismo archivo después de un error
                    e.target.value = '';
                }}
            />
            <span className="dropzone__icon">
                <IconoActual size={20} aria-hidden="true" />
            </span>
            <span className="dropzone__text">
                <strong>{arrastrando ? 'Soltar' : archivo ? archivo.name : titulo}</strong>
                {archivo && !arrastrando && <span className="text-muted num">{formatearTamano(archivo.size)}</span>}
            </span>
            {!arrastrando && (
                <span className="btn btn--secondary btn--sm dropzone__boton" aria-hidden="true">
                    {archivo ? 'Cambiar' : 'Elegir archivo'}
                </span>
            )}
        </label>
    );
};

export default ZonaArchivo;
