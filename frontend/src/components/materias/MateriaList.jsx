import { useMemo, useState } from 'react';
import { BookOpen, ChevronDown, SearchX } from 'lucide-react';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage } from '../../utils/apiError';
import { contarDesbloqueos } from '../../utils/correlativas';
import { ESTADOS, NOTA_MAXIMA, NOTA_MINIMA } from '../../constants/estados';
import { FILTROS_INICIALES, FILTROS_RAPIDOS, normalizarTexto } from '../../constants/filtros';
import Button from '../ui/Button';
import Card from '../ui/Card';
import EmptyState from '../ui/EmptyState';
import MateriaFilters from './MateriaFilters';
import MateriaRow from './MateriaRow';
import './MateriaList.css';

const ORDEN_CUATRIMESTRES = [1, 2, 0];
const TITULO_CUATRIMESTRE = { 1: '1° Cuatrimestre', 2: '2° Cuatrimestre', 0: 'Anual' };

const aprobadasDe = (materias) => materias.filter((m) => m.estado === 'APROBADA').length;

/** Año → cuatrimestre → materias, en el orden del plan. */
function agruparPorAnio(materias) {
    const anios = new Map();
    for (const materia of materias) {
        if (!anios.has(materia.anio)) anios.set(materia.anio, []);
        anios.get(materia.anio).push(materia);
    }
    return [...anios.entries()]
        .sort(([a], [b]) => a - b)
        .map(([anio, delAnio]) => ({
            anio,
            materias: delAnio,
            cuatrimestres: ORDEN_CUATRIMESTRES
                .map((cuatrimestre) => ({ cuatrimestre, materias: delAnio.filter((m) => m.cuatrimestre === cuatrimestre) }))
                .filter((c) => c.materias.length > 0),
        }));
}

function filtrar(materias, filtros) {
    const texto = normalizarTexto(filtros.texto);
    const rapido = FILTROS_RAPIDOS.find((f) => f.id === filtros.rapido)?.estados;
    return materias.filter((m) =>
        (!texto || normalizarTexto(m.nombre).includes(texto) || normalizarTexto(m.codigo).includes(texto))
        && (!rapido || rapido.includes(m.estado))
        && (!filtros.estado || m.estado === filtros.estado)
    );
}

/** Pills de filtro rápido por situación de cursada, con la cantidad de cada una. */
const PillsRapidas = ({ materias, activo, onElegir }) => (
    <div className="anio-pills" role="group" aria-label="Filtro rápido">
        {FILTROS_RAPIDOS.map(({ id, label, estados }) => {
            const cantidad = estados ? materias.filter((m) => estados.includes(m.estado)).length : materias.length;
            return (
                <button
                    key={id || 'todas'}
                    type="button"
                    className={`anio-pill ${activo === id ? 'is-active' : ''}`}
                    aria-pressed={activo === id}
                    onClick={() => onElegir(id)}
                >
                    {label}
                    <span className="anio-pill__cuenta num">{cantidad}</span>
                </button>
            );
        })}
    </div>
);

/** Tabla editable del plan. `onActualizar(materia, cambios)` persiste el cambio y resuelve con la materia actualizada. */
const MateriaList = ({ materias, loading, onActualizar, onChanged }) => {
    const toast = useToast();
    const [filtros, setFiltros] = useState(FILTROS_INICIALES);
    const [plegados, setPlegados] = useState(() => new Set());
    const [guardandoId, setGuardandoId] = useState(null);
    // Respuestas del PATCH aplicadas sobre la lista hasta que llega la recarga del servidor
    const [locales, setLocales] = useState({ fuente: null, porId: {} });

    const lista = useMemo(() => {
        const base = materias ?? [];
        if (locales.fuente !== materias) return base;
        return base.map((m) => locales.porId[m.id] ?? m);
    }, [materias, locales]);

    const visibles = useMemo(() => filtrar(lista, filtros), [lista, filtros]);
    const anios = useMemo(() => agruparPorAnio(visibles), [visibles]);
    const desbloqueos = useMemo(() => contarDesbloqueos(lista), [lista]);
    const nombrePorCodigo = useMemo(() => new Map(lista.map((m) => [m.codigo, m.nombre])), [lista]);
    const filtrando = Object.values(filtros).some(Boolean);

    const alternarAnio = (anio) => setPlegados((prev) => {
        const siguiente = new Set(prev);
        if (siguiente.has(anio)) siguiente.delete(anio);
        else siguiente.add(anio);
        return siguiente;
    });

    const guardar = async (materia, cambios) => {
        setGuardandoId(materia.id);
        try {
            const data = await onActualizar(materia, cambios);
            setLocales((prev) => ({
                fuente: materias,
                porId: { ...(prev.fuente === materias ? prev.porId : {}), [data.id]: data },
            }));
            toast.success(mensajeGuardado(data));
            onChanged?.();
            return true;
        } catch (error) {
            toast.error(getErrorMessage(error, 'No se pudo guardar el cambio.'));
            return false;
        } finally {
            setGuardandoId(null);
        }
    };

    // Solo una materia aprobada lleva nota: al pasar a otro estado se borra
    const handleEstado = (materia, estado) =>
        guardar(materia, estado === 'APROBADA' ? { estado } : { estado, nota: null });

    // Resuelve false si el valor es inválido o se rechaza, para que el campo vuelva al anterior
    const handleNota = async (materia, texto) => {
        const limpio = texto.trim();
        const nota = limpio === '' ? null : Number(limpio);
        if (nota !== null && (!Number.isInteger(nota) || nota < NOTA_MINIMA || nota > NOTA_MAXIMA)) {
            toast.error(`La nota debe ser un número entero del ${NOTA_MINIMA} al ${NOTA_MAXIMA}.`);
            return false;
        }
        if (nota === materia.nota) return true;
        return guardar(materia, { nota });
    };

    const cargandoPrimeraVez = loading && materias === undefined;

    return (
        <Card className="materias-card" title="Materias">
            {lista.length > 0 && (
                <>
                    <PillsRapidas
                        materias={lista}
                        activo={filtros.rapido}
                        onElegir={(rapido) => setFiltros({ ...filtros, rapido })}
                    />
                    <MateriaFilters filtros={filtros} onChange={setFiltros} />
                </>
            )}

            {cargandoPrimeraVez && (
                <div className="materias-skeleton" aria-busy="true" aria-label="Cargando materias">
                    {[0, 1, 2, 3, 4].map((i) => <span key={i} className="skeleton" />)}
                </div>
            )}

            {!cargandoPrimeraVez && lista.length === 0 && (
                <EmptyState icon={BookOpen} title="Sin materias" />
            )}

            {lista.length > 0 && visibles.length === 0 && (
                <EmptyState
                    icon={SearchX}
                    title="Sin resultados"
                    action={<Button variant="secondary" size="sm" onClick={() => setFiltros(FILTROS_INICIALES)}>Limpiar</Button>}
                />
            )}

            <div className="anios">
                {anios.map(({ anio, materias: delAnio, cuatrimestres }) => {
                    // Con un filtro activo, los años se muestran abiertos para no esconder resultados
                    const abierto = filtrando || !plegados.has(anio);
                    const idCuerpo = `anio-${anio}`;
                    return (
                        <section key={anio} className={`anio-bloque ${abierto ? 'is-abierto' : ''}`}>
                            <button
                                type="button"
                                className="anio-bloque__cabecera"
                                aria-expanded={abierto}
                                aria-controls={idCuerpo}
                                disabled={filtrando}
                                onClick={() => alternarAnio(anio)}
                            >
                                <ChevronDown size={16} className="anio-bloque__chevron" aria-hidden="true" />
                                <span className="anio-bloque__titulo">{anio}° Año</span>
                                <span className="anio-bloque__cuenta num">{aprobadasDe(delAnio)}/{delAnio.length}</span>
                                <span className="anio-bloque__barra" aria-hidden="true">
                                    <span style={{ width: `${(aprobadasDe(delAnio) / delAnio.length) * 100}%` }} />
                                </span>
                            </button>

                            {abierto && (
                                <table id={idCuerpo} className="materias-table">
                                    <thead className="visually-hidden">
                                        <tr>
                                            <th scope="col">Código</th>
                                            <th scope="col">Materia</th>
                                            <th scope="col">Estado</th>
                                            <th scope="col">Nota</th>
                                        </tr>
                                    </thead>
                                    {cuatrimestres.map(({ cuatrimestre, materias: delCuatri }) => (
                                        <tbody key={cuatrimestre} className="materias-grupo">
                                            <tr className="materias-grupo__titulo">
                                                <th scope="colgroup" colSpan={4}>
                                                    {TITULO_CUATRIMESTRE[cuatrimestre] ?? `${cuatrimestre}° Cuatrimestre`}
                                                    <span className="materias-grupo__cuenta num">
                                                        {' · '}{aprobadasDe(delCuatri)}/{delCuatri.length}
                                                    </span>
                                                </th>
                                            </tr>
                                            {delCuatri.map((materia) => (
                                                <MateriaRow
                                                    key={materia.id}
                                                    materia={materia}
                                                    saving={guardandoId === materia.id}
                                                    destraba={desbloqueos.get(materia.codigo) ?? 0}
                                                    nombrePorCodigo={nombrePorCodigo}
                                                    onEstado={handleEstado}
                                                    onNota={handleNota}
                                                />
                                            ))}
                                        </tbody>
                                    ))}
                                </table>
                            )}
                        </section>
                    );
                })}
            </div>
        </Card>
    );
};

function mensajeGuardado({ nombre, estado, nota }) {
    const etiqueta = ESTADOS[estado]?.label ?? estado;
    return nota == null ? `${nombre}: ${etiqueta}.` : `${nombre}: ${etiqueta} con ${nota}.`;
}

export default MateriaList;
