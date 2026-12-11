import { LoaderCircle, Lock } from 'lucide-react';
import EstadoBadge from '../ui/EstadoBadge';
import NotaInput from './NotaInput';
import { ESTADOS, ESTADOS_EDITABLES } from '../../constants/estados';
import { formatearAnio, formatearCuatrimestre } from '../../utils/formato';

const MateriaRow = ({ materia, saving, onEstado, onNota }) => {
    const { id, codigo, nombre, anio, cuatrimestre, estado, nota, correlativasFaltantes = [] } = materia;
    const bloqueada = estado === 'BLOQUEADA';

    return (
        <tr className={`materia-row ${saving ? 'is-saving' : ''}`} aria-busy={saving || undefined}>
            <td className="col-codigo num">{codigo || '—'}</td>
            <td className="col-nombre">
                <span className="materia-row__nombre">{nombre}</span>
                {bloqueada && correlativasFaltantes.length > 0 && (
                    <span className="materia-row__requisitos">
                        <Lock size={12} aria-hidden="true" />
                        Requiere {correlativasFaltantes.join(', ')}
                    </span>
                )}
            </td>
            <td className="col-anio" data-label="Año">
                <span className="num">{anio}</span>
                <span className="materia-row__periodo-mobile">{formatearAnio(anio)}</span>
            </td>
            <td className="col-cuatrimestre" data-label="Cuatrimestre">
                <span className="num">{cuatrimestre === 0 ? 'Anual' : cuatrimestre}</span>
                <span className="materia-row__periodo-mobile">{formatearCuatrimestre(cuatrimestre)}</span>
            </td>
            <td className="col-estado">
                {bloqueada ? (
                    <EstadoBadge estado={estado} />
                ) : (
                    <select
                        className={`control estado-select ${ESTADOS[estado]?.className ?? ''}`}
                        value={estado}
                        disabled={saving}
                        aria-label={`Estado de ${nombre}`}
                        onChange={(e) => onEstado(materia, e.target.value)}
                    >
                        {ESTADOS_EDITABLES.map((opcion) => (
                            <option key={opcion} value={opcion}>{ESTADOS[opcion].label}</option>
                        ))}
                    </select>
                )}
            </td>
            <td className="col-nota">
                <span className="materia-row__nota-label" aria-hidden="true">Nota</span>
                <NotaInput
                    key={`${id}-${nota ?? ''}`}
                    nota={nota}
                    disabled={bloqueada || saving}
                    label={`Nota de ${nombre}`}
                    onCommit={(valor) => onNota(materia, valor)}
                />
                {saving && <LoaderCircle size={16} className="spin materia-row__spinner" aria-label="Guardando" />}
            </td>
        </tr>
    );
};

export default MateriaRow;
