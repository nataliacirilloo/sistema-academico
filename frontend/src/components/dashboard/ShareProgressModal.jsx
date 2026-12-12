import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import { useToast } from '../../hooks/useToast';
import { cargarFuentes, dibujarTarjeta } from '../../utils/tarjetaAvance';
import {
    MODOS,
    TODOS_LOS_ANIOS,
    aprobadasDe,
    aprobadasDelAnio,
    seleccionarParaTarjeta,
} from '../../utils/seleccionTarjeta';
import './ShareProgressModal.css';

const mesYAnio = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' });

function nombreArchivo(carrera) {
    const base = (carrera || 'mi-carrera')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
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

/** Vista previa y descarga de la tarjeta de avance en formato historia (9:16). */
const ShareProgressModal = ({ open, onClose, dashboard, materias = [] }) => {
    const canvasRef = useRef(null);
    const toast = useToast();
    const tienePromedio = dashboard?.promedioSinAplazos != null;
    const [mostrarPromedio, setMostrarPromedio] = useState(false);
    const [mostrarNotas, setMostrarNotas] = useState(false);
    const anioCalendario = new Date().getFullYear();
    const [modo, setModo] = useState(MODOS.ANIO_ACTUAL);
    const [anioPlan, setAnioPlan] = useState(TODOS_LOS_ANIOS);
    // null: todavía sin tocar, arranca con las mismas que "Este año"
    const [elegidasPropias, setElegidasPropias] = useState(null);

    const aprobadas = useMemo(() => aprobadasDe(materias), [materias]);
    const aniosPlan = useMemo(() => [...new Set(aprobadas.map((m) => m.anio))], [aprobadas]);
    const elegidas = useMemo(
        () => elegidasPropias ?? new Set(aprobadasDelAnio(aprobadas, anioCalendario).materias.map((m) => m.id)),
        [elegidasPropias, aprobadas, anioCalendario],
    );
    const { materias: enTarjeta, periodo } = useMemo(
        () => seleccionarParaTarjeta({ aprobadas, modo, anioCalendario, anioPlan, elegidas }),
        [aprobadas, modo, anioCalendario, anioPlan, elegidas],
    );

    const alternarMateria = (id) => {
        const siguiente = new Set(elegidas);
        if (siguiente.has(id)) siguiente.delete(id);
        else siguiente.add(id);
        setElegidasPropias(siguiente);
    };
    const [procesando, setProcesando] = useState(false);
    const puedeCompartir = typeof navigator !== 'undefined' && typeof navigator.canShare === 'function';

    useEffect(() => {
        if (!open || !dashboard) return undefined;
        let vigente = true;
        cargarFuentes().then(() => {
            if (!vigente || !canvasRef.current) return;
            dibujarTarjeta(canvasRef.current, {
                carrera: dashboard.carrera,
                periodo,
                aprobadas: enTarjeta.map((m) => ({
                    nombre: m.nombre,
                    anio: m.anio,
                    nota: mostrarNotas ? m.nota : null,
                })),
                porcentajeAvance: dashboard.porcentajeAvance,
                materiasAprobadas: dashboard.materiasAprobadas,
                totalMaterias: dashboard.totalMaterias,
                promedio: mostrarPromedio ? dashboard.promedioSinAplazos : null,
                fecha: mesYAnio.format(new Date()),
            });
        });
        return () => {
            vigente = false;
        };
    }, [open, dashboard, mostrarPromedio, mostrarNotas, periodo, enTarjeta]);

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
        <Modal
            open={open}
            onClose={onClose}
            titulo="Compartir avance"
            className="share-dialog"
            pie={(
                <>
                    {puedeCompartir && (
                        <Button variant="secondary" icon={Share2} onClick={compartir} disabled={procesando}>
                            Compartir
                        </Button>
                    )}
                    <Button icon={Download} onClick={descargar} loading={procesando}>
                        Descargar
                    </Button>
                </>
            )}
        >
            <div className="share-dialog__preview">
                <canvas
                    ref={canvasRef}
                    className="share-dialog__canvas"
                    role="img"
                    aria-label={`Vista previa: ${dashboard?.carrera ?? ''}, ${enTarjeta.length} aprobadas (${periodo}), ${dashboard?.porcentajeAvance ?? 0}% completado`}
                />
            </div>

            <div className="segmented share-dialog__modos" role="radiogroup" aria-label="Qué materias mostrar">
                {[
                    { id: MODOS.ANIO_ACTUAL, label: `Este año (${anioCalendario})` },
                    { id: MODOS.ANIO_PLAN, label: 'Por año del plan' },
                    { id: MODOS.ELEGIR, label: 'Elegir materias' },
                ].map(({ id, label }) => (
                    <label key={id} className={`segmented__option ${modo === id ? 'is-active' : ''}`}>
                        <input type="radio" name="modo-tarjeta" value={id} checked={modo === id} onChange={() => setModo(id)} />
                        {label}
                    </label>
                ))}
            </div>

            {modo === MODOS.ANIO_PLAN && (
                <div className="share-dialog__anios" role="group" aria-label="Año del plan">
                    {[TODOS_LOS_ANIOS, ...aniosPlan].map((a) => (
                        <button
                            key={a}
                            type="button"
                            className={`anio-pill ${anioPlan === a ? 'is-active' : ''}`}
                            aria-pressed={anioPlan === a}
                            onClick={() => setAnioPlan(a)}
                        >
                            {a === TODOS_LOS_ANIOS ? 'Todos' : `${a}°`}
                        </button>
                    ))}
                </div>
            )}

            {modo === MODOS.ELEGIR && (
                <ul className="share-dialog__elegir" aria-label="Materias aprobadas">
                    {aprobadas.map((m) => (
                        <li key={m.id}>
                            <label>
                                <input type="checkbox" checked={elegidas.has(m.id)} onChange={() => alternarMateria(m.id)} />
                                <span className="share-dialog__elegir-nombre">{m.nombre}</span>
                                {m.nota != null && <span className="share-dialog__elegir-nota num">{m.nota}</span>}
                                <span className="share-dialog__elegir-anio num">{m.anio}°</span>
                            </label>
                        </li>
                    ))}
                </ul>
            )}

            <div className="share-dialog__toggles">
                <label className="share-dialog__toggle">
                    <input type="checkbox" checked={mostrarNotas} onChange={(e) => setMostrarNotas(e.target.checked)} />
                    <span>Mostrar notas</span>
                </label>
                <label className={`share-dialog__toggle ${tienePromedio ? '' : 'is-disabled'}`}>
                    <input
                        type="checkbox"
                        checked={tienePromedio && mostrarPromedio}
                        disabled={!tienePromedio}
                        onChange={(e) => setMostrarPromedio(e.target.checked)}
                    />
                    <span>Mostrar promedio</span>
                </label>
            </div>
        </Modal>
    );
};

export default ShareProgressModal;
