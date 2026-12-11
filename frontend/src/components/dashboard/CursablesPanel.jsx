import { useMemo } from 'react';
import { CircleCheck, LockOpen } from 'lucide-react';
import Card from '../ui/Card';
import EmptyState from '../ui/EmptyState';
import { contarDesbloqueos } from '../../utils/correlativas';
import { cuatrimestreEnPalabras } from '../../constants/sitio';
import { formatearAnio } from '../../utils/formato';
import './CursablesPanel.css';

const ORDEN_GRUPOS = [1, 2, 0];
const MAXIMO_CUELLOS = 3;

/**
 * "¿Qué puedo cursar?": materias habilitadas (pendientes con las correlativas aprobadas)
 * agrupadas por el cuatrimestre en que se dictan, ordenadas por cuántas materias destraban.
 */
const CursablesPanel = ({ materias = [] }) => {
    const { grupos, cuellos, cursando } = useMemo(() => {
        const desbloqueos = contarDesbloqueos(materias);
        const habilitadas = materias
            .filter((m) => m.estado === 'PENDIENTE')
            .map((m) => ({ ...m, destraba: desbloqueos.get(m.codigo) ?? 0 }))
            .sort((a, b) => b.destraba - a.destraba || a.anio - b.anio || a.nombre.localeCompare(b.nombre));

        const cuellosDeBotella = new Set(habilitadas
            .filter((m) => m.destraba >= 2)
            .slice(0, MAXIMO_CUELLOS)
            .map((m) => m.id));

        const porCuatrimestre = ORDEN_GRUPOS
            .map((cuatrimestre) => ({
                cuatrimestre,
                materias: habilitadas.filter((m) => m.cuatrimestre === cuatrimestre),
            }))
            .filter((g) => g.materias.length > 0);

        return {
            grupos: porCuatrimestre,
            cuellos: cuellosDeBotella,
            cursando: materias.filter((m) => m.estado === 'CURSANDO').length,
        };
    }, [materias]);

    const total = grupos.reduce((suma, g) => suma + g.materias.length, 0);

    return (
        <Card
            className="cursables"
            title="¿Qué puedo cursar?"
            subtitle={total > 0
                ? `${total} materia${total === 1 ? '' : 's'} con las correlativas aprobadas${cursando ? ` · ya cursás ${cursando}` : ''}. Priorizá las que destraban más.`
                : 'Materias pendientes con todas sus correlativas aprobadas.'}
        >
            {total === 0 && (
                <EmptyState icon={CircleCheck} title="No hay materias habilitadas para anotarte">
                    Cuando apruebes las correlativas que faltan, las materias que se destraben van a aparecer acá.
                </EmptyState>
            )}

            {grupos.map(({ cuatrimestre, materias: lista }) => (
                <section key={cuatrimestre} className="cursables__grupo" aria-labelledby={`cursables-${cuatrimestre}`}>
                    <h3 id={`cursables-${cuatrimestre}`} className="cursables__titulo">
                        {cuatrimestre === 0 ? 'Materias anuales' : `Se dictan en el ${cuatrimestreEnPalabras(cuatrimestre).toLowerCase()}`}
                        <span className="num">{lista.length}</span>
                    </h3>
                    <ul className="cursables__lista">
                        {lista.map((materia) => {
                            const esCuello = cuellos.has(materia.id);
                            return (
                                <li key={materia.id} className={`cursable ${esCuello ? 'cursable--cuello' : ''}`}>
                                    <span className="cursable__codigo num">{materia.codigo || '—'}</span>
                                    <span className="cursable__nombre">
                                        {materia.nombre}
                                        <span className="cursable__meta">
                                            {formatearAnio(materia.anio)}
                                            {esCuello && <span className="cursable__tag">Cuello de botella</span>}
                                        </span>
                                    </span>
                                    <span className="cursable__destraba" title="Materias que dependen de esta, directa o indirectamente">
                                        {materia.destraba > 0 ? (
                                            <>
                                                <LockOpen size={14} aria-hidden="true" />
                                                <span>Destraba <span className="num">{materia.destraba}</span></span>
                                            </>
                                        ) : (
                                            <span className="text-muted">No destraba otras</span>
                                        )}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            ))}
        </Card>
    );
};

export default CursablesPanel;
