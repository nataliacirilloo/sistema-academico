import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Download, ExternalLink, Plus } from 'lucide-react';
import api, { urlExcelDelPlan } from '../../services/api';
import { getErrorMessage } from '../../utils/apiError';
import { anioEnPalabras } from '../../constants/sitio';
import { datosDelPlan, esCurado } from '../../constants/planes';
import Banner from '../ui/Banner';
import Button from '../ui/Button';
import LogoGemini from '../ui/LogoGemini';

function contarPorAnio(materias) {
    const conteo = new Map();
    materias.forEach((m) => conteo.set(m.anio, (conteo.get(m.anio) ?? 0) + 1));
    return [...conteo.entries()].sort(([a], [b]) => a - b);
}

function dominio(url) {
    try {
        return new URL(url).hostname;
    } catch {
        return url;
    }
}

const cuatrimestreCorto = (c) => (c === 0 ? 'Anual' : `${c}.º cuat.`);

/** Vista previa de un plan encontrado: lo que se va a agregar, con sus avisos y cómo corregirlo. */
const PlanIaResultado = ({ plan, desdeCatalogo, carreras, onImported }) => {
    const [agregando, setAgregando] = useState(false);
    const [error, setError] = useState('');
    const curado = esCurado(plan);
    const enCuenta = carreras.some((c) => c.nombre === `${plan.nombre} (${plan.sigla})`);
    // La primera nota de un plan generado es el aviso general, que ya muestra el título del banner
    const avisos = curado ? [] : plan.notas.slice(1);

    const agregar = async () => {
        setAgregando(true);
        setError('');
        try {
            const { data } = await api.post(`/planes-base/${plan.slug}/importar`);
            onImported(data);
        } catch (err) {
            setError(getErrorMessage(err, 'No se pudo agregar el plan.'));
            setAgregando(false);
        }
    };

    return (
        <section className="plan-ia" aria-label={`Plan encontrado: ${plan.nombre}`}>
            <header className="plan-ia__header">
                <div className="plan-ia__titulos">
                    <p className="eyebrow">{datosDelPlan(plan)}</p>
                    <h3>{plan.nombre}</h3>
                    <p className="text-muted">
                        <span className="num">{plan.materias.length}</span> materias ·{' '}
                        <span className="num">{plan.duracionAnios}</span> años
                        {desdeCatalogo && !curado && <> · catálogo</>}
                    </p>
                </div>
                {curado ? (
                    <span className="origen-tag origen-tag--curado">Verificado</span>
                ) : (
                    <span className="origen-tag origen-tag--ia"><LogoGemini size={12} conNombre /></span>
                )}
            </header>

            {!curado && (
                <Banner tone="warning" title="Revisar con el plan oficial">
                    {avisos.length > 0 && (
                        <ul className="plan-ia__avisos">
                            {avisos.map((aviso) => <li key={aviso}>{aviso}</li>)}
                        </ul>
                    )}
                </Banner>
            )}

            <ol className="plan-ia__anios">
                {contarPorAnio(plan.materias).map(([anio, cantidad]) => (
                    <li key={anio}>
                        <span>{anioEnPalabras(anio)}</span>
                        <span className="num">{cantidad}</span>
                    </li>
                ))}
            </ol>

            <details className="plan-ia__detalle">
                <summary>Materias (<span className="num">{plan.materias.length}</span>)</summary>
                <ul className="plan-ia__materias">
                    {plan.materias.map((m) => (
                        <li key={m.codigo}>
                            <span className="plan-ia__codigo num">{m.codigo}</span>
                            <span className="plan-ia__materia">
                                <strong>{m.nombre}</strong>
                                <span className="text-muted">
                                    {anioEnPalabras(m.anio)} · {cuatrimestreCorto(m.cuatrimestre)}
                                    {m.correlativas.length > 0 && <> · Correlativas: <span className="num">{m.correlativas.join(', ')}</span></>}
                                </span>
                            </span>
                        </li>
                    ))}
                </ul>
            </details>

            {plan.fuente && (
                <p className="plan-ia__fuente text-muted">
                    <a href={plan.fuente} target="_blank" rel="noopener noreferrer nofollow">
                        {dominio(plan.fuente)} <ExternalLink size={12} aria-hidden="true" />
                    </a>
                </p>
            )}

            {error && <Banner tone="error">{error}</Banner>}

            <div className="plan-ia__acciones">
                {enCuenta ? (
                    <span className="plan-rapido__en-cuenta"><Check size={14} aria-hidden="true" /> Agregado</span>
                ) : (
                    <Button icon={Plus} loading={agregando} onClick={agregar}>Agregar</Button>
                )}
                <a className="btn btn--secondary" href={urlExcelDelPlan(plan.slug)} download>
                    <Download size={16} aria-hidden="true" /> Excel
                </a>
                <Link className="btn btn--ghost" to={`/planes/${plan.slug}`}>Ver plan</Link>
            </div>
        </section>
    );
};

export default PlanIaResultado;
