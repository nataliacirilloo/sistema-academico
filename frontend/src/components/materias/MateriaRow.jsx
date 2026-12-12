import { LoaderCircle, Lock, Unlock } from 'lucide-react';
import EstadoBadge from '../ui/EstadoBadge';
import NotaInput from './NotaInput';
import { ESTADOS, ESTADOS_EDITABLES } from '../../constants/estados';

const enumeracion = new Intl.ListFormat('es', { type: 'conjunction' });

const MateriaRow = ({ materia, saving, destraba, nombrePorCodigo, onEstado, onNota }) => {
    const { id, codigo, nombre, estado, nota, correlativasFaltantes = [] } = materia;
    const bloqueada = estado === 'BLOQUEADA';
    const aprobada = estado === 'APROBADA';
    const faltantes = correlativasFaltantes.map((c) => nombrePorCodigo?.get(c) ?? c);

    return (
        <tr className={`materia-row ${saving ? 'is-saving' : ''}`} aria-busy={saving || undefined}>
            <td className="col-codigo num">{codigo || '—'}</td>
            <td className="col-nombre">
                <span className="materia-row__titulo">
                    <span className="materia-row__nombre">{nombre}</span>
                    {!aprobada && destraba > 0 && (
                        <span className="destraba" title={`Aprobarla habilita ${destraba} materias del plan`}>
                            <Unlock size={11} aria-hidden="true" />
                            Destraba <span className="num">{destraba}</span>
                        </span>
                    )}
                </span>
                {bloqueada && faltantes.length > 0 && (
                    <span className="materia-row__requisitos" aria-label={`Falta ${enumeracion.format(faltantes)}`}>
                        <Lock size={12} aria-hidden="true" />
                        <span>{enumeracion.format(faltantes)}</span>
                    </span>
                )}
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
                    key={`${id}-${estado}-${nota ?? ''}`}
                    nota={aprobada ? nota : null}
                    disabled={!aprobada || saving}
                    label={aprobada ? `Nota de ${nombre}` : `Nota de ${nombre}: solo en materias aprobadas`}
                    onCommit={(valor) => onNota(materia, valor)}
                />
                {saving && <LoaderCircle size={16} className="spin materia-row__spinner" aria-label="Guardando" />}
            </td>
        </tr>
    );
};

export default MateriaRow;
