import { useMemo, useState } from 'react';
import { CalendarDays, Plus, TriangleAlert, X } from 'lucide-react';
import api from '../../services/api';
import { useApiQuery } from '../../hooks/useApiQuery';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage } from '../../utils/apiError';
import { DIAS, TONOS_MATERIA, aMinutos, asignarCarriles, detectarChoques, rangoHoras } from '../../utils/horarios';
import Banner from '../ui/Banner';
import Button from '../ui/Button';
import Card from '../ui/Card';
import EmptyState from '../ui/EmptyState';
import './HorariosPanel.css';

const PERIODOS = [
    { id: 'actual', label: 'Este cuatri', estado: 'CURSANDO' },
    { id: 'proximo', label: 'Próximo', estado: 'PROXIMO_CUATRIMESTRE' },
];

const FORM_INICIAL = { materiaId: '', diaSemana: '1', horaInicio: '18:30', horaFin: '22:00', comision: '' };

const nombreDia = (valor) => DIAS.find((d) => d.valor === valor)?.largo ?? '';

/** Formulario compacto para sumar un bloque a una de las materias del período. */
const FormHorario = ({ materias, onAgregado }) => {
    const toast = useToast();
    const [form, setForm] = useState(FORM_INICIAL);
    const [enviando, setEnviando] = useState(false);
    const materiaId = form.materiaId || String(materias[0]?.id ?? '');
    const campo = (nombre) => (e) => setForm({ ...form, [nombre]: e.target.value });

    const enviar = async (e) => {
        e.preventDefault();
        if (form.horaFin <= form.horaInicio) {
            toast.error('La hora de fin tiene que ser posterior a la de inicio.');
            return;
        }
        setEnviando(true);
        try {
            await api.post(`/materias/${materiaId}/horarios`, {
                diaSemana: Number(form.diaSemana),
                horaInicio: form.horaInicio,
                horaFin: form.horaFin,
                comision: form.comision.trim() || null,
            });
            setForm({ ...form, comision: '' });
            onAgregado();
        } catch (error) {
            toast.error(getErrorMessage(error, 'No se pudo agregar el horario.'));
        } finally {
            setEnviando(false);
        }
    };

    return (
        <form className="horario-form" onSubmit={enviar}>
            <label className="field horario-form__materia">
                <span className="field__label">Materia</span>
                <select className="control" value={materiaId} onChange={campo('materiaId')} required>
                    {materias.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
                </select>
            </label>
            <label className="field">
                <span className="field__label">Día</span>
                <select className="control" value={form.diaSemana} onChange={campo('diaSemana')}>
                    {DIAS.map((d) => <option key={d.valor} value={d.valor}>{d.largo}</option>)}
                </select>
            </label>
            <label className="field">
                <span className="field__label">Desde</span>
                <input type="time" className="control num" value={form.horaInicio} onChange={campo('horaInicio')} required />
            </label>
            <label className="field">
                <span className="field__label">Hasta</span>
                <input type="time" className="control num" value={form.horaFin} onChange={campo('horaFin')} required />
            </label>
            <label className="field">
                <span className="field__label">Comisión</span>
                <input className="control" maxLength={40} placeholder="Opcional" value={form.comision} onChange={campo('comision')} />
            </label>
            <Button type="submit" icon={Plus} loading={enviando} className="horario-form__enviar">Agregar</Button>
        </form>
    );
};

/** Grilla semanal Lun–Sáb. En el celular se muestra como lista por día. */
const GrillaSemanal = ({ horarios, tonoDe, choques, onEliminar }) => {
    const { desde, hasta } = rangoHoras(horarios);
    const duracion = hasta - desde;
    const horas = [];
    for (let m = desde; m < hasta; m += 60) horas.push(m / 60);

    return (
        <>
            <div className="grilla" style={{ '--filas': horas.length }}>
                <div className="grilla__horas" aria-hidden="true">
                    {horas.map((h) => <span key={h} className="num">{String(h).padStart(2, '0')}:00</span>)}
                </div>
                {DIAS.map((dia) => {
                    const delDia = horarios.filter((h) => h.diaSemana === dia.valor);
                    const carriles = asignarCarriles(delDia);
                    return (
                        <div key={dia.valor} className="grilla__dia">
                            <p className="grilla__dia-titulo">{dia.corto}</p>
                            <div className="grilla__dia-cuerpo">
                                {delDia.map((h) => {
                                    const { carril, carriles: total } = carriles.get(h.id);
                                    return (
                                        <div
                                            key={h.id}
                                            className={`bloque bloque--${tonoDe(h.materiaId)} ${choques.has(h.id) ? 'is-choque' : ''}`}
                                            style={{
                                                top: `${((aMinutos(h.horaInicio) - desde) / duracion) * 100}%`,
                                                height: `${((aMinutos(h.horaFin) - aMinutos(h.horaInicio)) / duracion) * 100}%`,
                                                left: `calc(${(carril / total) * 100}% + 3px)`,
                                                width: `calc(${100 / total}% - 6px)`,
                                            }}
                                        >
                                            <span className="bloque__nombre">{h.materiaNombre}</span>
                                            <span className="bloque__hora num">{h.horaInicio}–{h.horaFin}</span>
                                            {h.comision && <span className="bloque__comision">Com. {h.comision}</span>}
                                            <button
                                                type="button"
                                                className="bloque__quitar"
                                                aria-label={`Quitar ${h.materiaNombre}, ${dia.largo} ${h.horaInicio}`}
                                                onClick={() => onEliminar(h)}
                                            >
                                                <X size={12} aria-hidden="true" />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>

            <ul className="agenda">
                {DIAS.filter((dia) => horarios.some((h) => h.diaSemana === dia.valor)).map((dia) => (
                    <li key={dia.valor}>
                        <p className="agenda__dia">{dia.largo}</p>
                        <ul>
                            {horarios.filter((h) => h.diaSemana === dia.valor).map((h) => (
                                <li key={h.id} className={`agenda__item bloque--${tonoDe(h.materiaId)} ${choques.has(h.id) ? 'is-choque' : ''}`}>
                                    <span className="agenda__hora num">{h.horaInicio}–{h.horaFin}</span>
                                    <span className="agenda__nombre">
                                        {h.materiaNombre}
                                        {h.comision && <span className="bloque__comision"> · Com. {h.comision}</span>}
                                    </span>
                                    <button
                                        type="button"
                                        className="agenda__quitar"
                                        aria-label={`Quitar ${h.materiaNombre}, ${dia.largo} ${h.horaInicio}`}
                                        onClick={() => onEliminar(h)}
                                    >
                                        <X size={16} aria-hidden="true" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </li>
                ))}
            </ul>
        </>
    );
};

const HorariosPanel = ({ materias = [], carreraId }) => {
    const toast = useToast();
    const [periodo, setPeriodo] = useState('actual');
    const horariosQuery = useApiQuery('/horarios', carreraId ? { carreraId } : undefined);
    const { reload } = horariosQuery;
    const estado = PERIODOS.find((p) => p.id === periodo).estado;

    const delPeriodo = useMemo(() => materias.filter((m) => m.estado === estado), [materias, estado]);
    const horarios = useMemo(
        () => (horariosQuery.data ?? []).filter((h) => h.estado === estado),
        [horariosQuery.data, estado],
    );
    const { choques, pares } = useMemo(() => detectarChoques(horarios), [horarios]);

    // Color estable por materia, en el orden del plan
    const tonoDe = useMemo(() => {
        const orden = new Map(materias.map((m, i) => [m.id, TONOS_MATERIA[i % TONOS_MATERIA.length]]));
        return (materiaId) => orden.get(materiaId) ?? TONOS_MATERIA[0];
    }, [materias]);

    const eliminar = async (horario) => {
        try {
            await api.delete(`/horarios/${horario.id}`);
            reload();
        } catch (error) {
            toast.error(getErrorMessage(error, 'No se pudo quitar el horario.'));
        }
    };

    return (
        <Card className="horarios-card" title="Horarios">
            <div className="segmented horarios-periodo" role="radiogroup" aria-label="Período">
                {PERIODOS.map(({ id, label }) => (
                    <label key={id} className={`segmented__option ${periodo === id ? 'is-active' : ''}`}>
                        <input type="radio" name="periodo-horarios" value={id} checked={periodo === id} onChange={() => setPeriodo(id)} />
                        {label}
                    </label>
                ))}
            </div>

            {delPeriodo.length === 0 ? (
                <EmptyState
                    icon={CalendarDays}
                    title={periodo === 'actual' ? 'Sin materias en curso' : 'Sin materias para el próximo cuatri'}
                />
            ) : (
                <>
                    <FormHorario key={periodo} materias={delPeriodo} onAgregado={reload} />

                    {pares.length > 0 && (
                        <div className="horarios-choques" role="alert">
                            <TriangleAlert size={18} aria-hidden="true" />
                            <ul>
                                {pares.map(([a, b]) => (
                                    <li key={`${a.id}-${b.id}`}>
                                        {a.materiaNombre} y {b.materiaNombre} se superponen el {nombreDia(a.diaSemana).toLowerCase()}.
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {horariosQuery.error && <Banner tone="error">{horariosQuery.error}</Banner>}

                    <GrillaSemanal horarios={horarios} tonoDe={tonoDe} choques={choques} onEliminar={eliminar} />
                </>
            )}
        </Card>
    );
};

export default HorariosPanel;
