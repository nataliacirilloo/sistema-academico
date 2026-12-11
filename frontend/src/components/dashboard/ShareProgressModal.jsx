import { useEffect, useId, useRef, useState } from 'react';
import { Download, Share2, X } from 'lucide-react';
import Button from '../ui/Button';
import { useToast } from '../../hooks/useToast';
import { urlDelSitio } from '../../constants/sitio';
import { cargarFuentes, dibujarTarjeta } from '../../utils/tarjetaAvance';
import './ShareProgressModal.css';

const mesYAnio = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' });

function nombreArchivo(carrera) {
    const base = (carrera || 'mi-carrera')
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    return `mi-avance-${base}.png`;
}

function aBlob(canvas) {
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('sin imagen'))), 'image/png');
    });
}

/**
 * Vista previa y descarga de la tarjeta de avance en formato historia (9:16).
 * Usa <dialog> nativo: foco atrapado, Escape para cerrar y fondo inerte sin dependencias.
 */
const ShareProgressModal = ({ open, onClose, dashboard }) => {
    const dialogRef = useRef(null);
    const canvasRef = useRef(null);
    const toast = useToast();
    const tituloId = useId();
    const tienePromedio = dashboard?.promedioSinAplazos != null;
    const [mostrarPromedio, setMostrarPromedio] = useState(true);
    const [procesando, setProcesando] = useState(false);
    const puedeCompartir = typeof navigator !== 'undefined' && typeof navigator.canShare === 'function';

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    }, [open]);

    useEffect(() => {
        if (!open || !dashboard) return undefined;
        let vigente = true;
        cargarFuentes().then(() => {
            if (!vigente || !canvasRef.current) return;
            dibujarTarjeta(canvasRef.current, {
                carrera: dashboard.carrera,
                porcentajeAvance: dashboard.porcentajeAvance,
                materiasAprobadas: dashboard.materiasAprobadas,
                totalMaterias: dashboard.totalMaterias,
                materiasPorEstado: dashboard.materiasPorEstado,
                promedio: mostrarPromedio ? dashboard.promedioSinAplazos : null,
                sitio: urlDelSitio(),
                fecha: mesYAnio.format(new Date()),
            });
        });
        return () => {
            vigente = false;
        };
    }, [open, dashboard, mostrarPromedio]);

    const descargar = async () => {
        setProcesando(true);
        try {
            const blob = await aBlob(canvasRef.current);
            const url = URL.createObjectURL(blob);
            const enlace = document.createElement('a');
            enlace.href = url;
            enlace.download = nombreArchivo(dashboard.carrera);
            enlace.click();
            URL.revokeObjectURL(url);
            toast.success('Imagen descargada. Lista para subir a tus historias.');
        } catch {
            toast.error('No se pudo generar la imagen.');
        } finally {
            setProcesando(false);
        }
    };

    const compartir = async () => {
        setProcesando(true);
        try {
            const blob = await aBlob(canvasRef.current);
            const archivo = new File([blob], nombreArchivo(dashboard.carrera), { type: 'image/png' });
            if (!navigator.canShare({ files: [archivo] })) {
                toast.error('Tu navegador no permite compartir imágenes. Descargala y subila desde la galería.');
                return;
            }
            await navigator.share({ files: [archivo], title: 'Mi avance en la carrera' });
        } catch (error) {
            if (error?.name !== 'AbortError') toast.error('No se pudo compartir la imagen.');
        } finally {
            setProcesando(false);
        }
    };

    return (
        <dialog
            ref={dialogRef}
            className="share-dialog"
            aria-labelledby={tituloId}
            onClose={onClose}
            onClick={(e) => {
                if (e.target === dialogRef.current) onClose();
            }}
        >
            <div className="share-dialog__panel">
                <header className="share-dialog__header">
                    <div>
                        <h2 id={tituloId}>Compartir mi avance</h2>
                        <p className="card__subtitle">Imagen vertical de 1080 × 1920 para historias de Instagram o WhatsApp.</p>
                    </div>
                    <button type="button" className="btn btn--ghost btn--sm btn--icon" onClick={onClose} aria-label="Cerrar">
                        <X size={18} aria-hidden="true" />
                    </button>
                </header>

                <div className="share-dialog__preview">
                    <canvas
                        ref={canvasRef}
                        className="share-dialog__canvas"
                        role="img"
                        aria-label={`Vista previa: ${dashboard?.carrera ?? ''}, ${dashboard?.porcentajeAvance ?? 0}% completado`}
                    />
                </div>

                <label className={`share-dialog__toggle ${tienePromedio ? '' : 'is-disabled'}`}>
                    <input
                        type="checkbox"
                        checked={tienePromedio && mostrarPromedio}
                        disabled={!tienePromedio}
                        onChange={(e) => setMostrarPromedio(e.target.checked)}
                    />
                    <span>
                        Mostrar mi promedio
                        {!tienePromedio && <span className="text-muted"> (todavía no cargaste notas)</span>}
                    </span>
                </label>

                <footer className="share-dialog__acciones">
                    {puedeCompartir && (
                        <Button variant="secondary" icon={Share2} onClick={compartir} disabled={procesando}>
                            Compartir
                        </Button>
                    )}
                    <Button icon={Download} onClick={descargar} loading={procesando}>
                        Descargar PNG
                    </Button>
                </footer>
            </div>
        </dialog>
    );
};

export default ShareProgressModal;
