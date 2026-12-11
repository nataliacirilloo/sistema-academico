import { useMemo, useState } from 'react';
import { BookOpen, SearchX } from 'lucide-react';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage } from '../../utils/apiError';
import { ESTADOS, NOTA_MAXIMA, NOTA_MINIMA } from '../../constants/estados';
import { FILTROS_INICIALES, normalizarTexto } from '../../constants/filtros';
import Button from '../ui/Button';
import Card from '../ui/Card';
import EmptyState from '../ui/EmptyState';
import MateriaFilters from './MateriaFilters';
import MateriaRow from './MateriaRow';
import './MateriaList.css';

const valoresUnicos = (materias, campo) =>
    [...new Set(materias.map((m) => m[campo]))].sort((a, b) => a - b);

function filtrar(materias, filtros) {
    const texto = normalizarTexto(filtros.texto);
    return materias.filter((m) =>
        (!texto || normalizarTexto(m.nombre).includes(texto) || normalizarTexto(m.codigo).includes(texto))
        && (!filtros.anio || m.anio === Number(filtros.anio))
        && (!filtros.cuatrimestre || m.cuatrimestre === Number(filtros.cuatrimestre))
        && (!filtros.estado || m.estado === filtros.estado)
    );
}

/**
 * Tabla editable del plan. `onActualizar(materia, cambios)` persiste el cambio y resuelve
 * con la materia actualizada: en el panel es el PATCH de la API y en el modo invitado,
 * el motor local de correlativas.
 */
const MateriaList = ({ materias, loading, notaMinima, onActualizar, onChanged, emptyMessage }) => {
    const toast = useToast();
    const [filtros, setFiltros] = useState(FILTROS_INICIALES);
    const [guardandoId, setGuardandoId] = useState(null);
    // Respuestas del PATCH aplicadas sobre la lista hasta que llega la recarga del servidor
    const [locales, setLocales] = useState({ fuente: null, porId: {} });

    const lista = useMemo(() => {
        const base = materias ?? [];
        if (locales.fuente !== materias) return base;
        return base.map((m) => locales.porId[m.id] ?? m);
    }, [materias, locales]);

    const anios = useMemo(() => valoresUnicos(lista, 'anio'), [lista]);
    const cuatrimestres = useMemo(() => valoresUnicos(lista, 'cuatrimestre'), [lista]);
    const visibles = useMemo(() => filtrar(lista, filtros), [lista, filtros]);

    const guardar = async (materia, cambios) => {
        setGuardandoId(materia.id);
        try {
            const data = await onActualizar(materia, cambios);
            setLocales((prev) => ({
                fuente: materias,
                porId: { ...(prev.fuente === materias ? prev.porId : {}), [data.id]: data },
            }));
            toast.success(mensajeGuardado(data, notaMinima));
            onChanged?.();
            return true;
        } catch (error) {
            toast.error(getErrorMessage(error, 'No se pudo guardar el cambio.'));
            return false;
        } finally {
            setGuardandoId(null);
        }
    };

    const handleEstado = (materia, estado) => guardar(materia, { estado });

    // Resuelve false si el valor es inválido o se rechaza, para que el campo vuelva al anterior
    const handleNota = async (materia, texto) => {
        const limpio = texto.trim();
        const nota = limpio === '' ? null : Number(limpio);
        if (nota !== null && (!Number.isInteger(nota) || nota < NOTA_MINIMA || nota > NOTA_MAXIMA)) {
            toast.error(`La nota debe ser un número entero del ${NOTA_MINIMA} al ${NOTA_MAXIMA}.`);
            return false;
        }
        if (nota === materia.nota) return true;

        const cambios = { nota };
        // Cargar una nota de aprobación marca la materia como aprobada en el mismo paso
        if (nota !== null && nota >= notaMinima && materia.estado !== 'APROBADA') {
            cambios.estado = 'APROBADA';
        }
        return guardar(materia, cambios);
    };

    const cargandoPrimeraVez = loading && materias === undefined;

    return (
        <Card
            className="materias-card"
            title="Plan de estudios"
            subtitle={cargandoPrimeraVez
                ? 'Cargando materias…'
                : `${visibles.length} de ${lista.length} materias · aprobás con ${notaMinima} o más`}
        >
            {lista.length > 0 && (
                <MateriaFilters filtros={filtros} onChange={setFiltros} anios={anios} cuatrimestres={cuatrimestres} />
            )}

            {cargandoPrimeraVez && (
                <div className="materias-skeleton" aria-busy="true" aria-label="Cargando materias">
                    {[0, 1, 2, 3, 4].map((i) => <span key={i} className="skeleton" />)}
                </div>
            )}

            {!cargandoPrimeraVez && lista.length === 0 && (
                <EmptyState icon={BookOpen} title="Todavía no hay materias">
                    {emptyMessage ?? 'Importá el Excel de tu plan de estudios para empezar a registrar tu avance.'}
                </EmptyState>
            )}

            {lista.length > 0 && visibles.length === 0 && (
                <EmptyState
                    icon={SearchX}
                    title="Ninguna materia coincide con los filtros"
                    action={<Button variant="secondary" size="sm" onClick={() => setFiltros(FILTROS_INICIALES)}>Limpiar filtros</Button>}
                />
            )}

            {visibles.length > 0 && (
                <table className="materias-table">
                    <thead>
                        <tr>
                            <th scope="col" className="col-codigo">Código</th>
                            <th scope="col" className="col-nombre">Materia</th>
                            <th scope="col" className="col-anio">Año</th>
                            <th scope="col" className="col-cuatrimestre">Cuat.</th>
                            <th scope="col" className="col-estado">Estado</th>
                            <th scope="col" className="col-nota">Nota</th>
                        </tr>
                    </thead>
                    <tbody>
                        {visibles.map((materia) => (
                            <MateriaRow
                                key={materia.id}
                                materia={materia}
                                saving={guardandoId === materia.id}
                                onEstado={handleEstado}
                                onNota={handleNota}
                            />
                        ))}
                    </tbody>
                </table>
            )}
        </Card>
    );
};

function mensajeGuardado({ nombre, estado, nota }, notaMinima) {
    const etiqueta = ESTADOS[estado]?.label ?? estado;
    if (nota == null) return `${nombre}: ${etiqueta}.`;
    if (nota < notaMinima) return `${nombre}: aplazo con ${nota} registrado.`;
    return `${nombre}: ${etiqueta} con ${nota}.`;
}

export default MateriaList;
