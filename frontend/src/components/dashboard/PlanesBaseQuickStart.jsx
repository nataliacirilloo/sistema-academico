import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Plus } from 'lucide-react';
import Banner from '../ui/Banner';
import Button from '../ui/Button';
import api from '../../services/api';
import { useApiQuery } from '../../hooks/useApiQuery';
import { getErrorMessage } from '../../utils/apiError';
import { esCurado } from '../../constants/planes';

/** Agrega en un clic un plan verificado del catálogo (los generados con IA se encuentran con el buscador). */
const PlanesBaseQuickStart = ({ carreras = [], onImported }) => {
    const planes = useApiQuery('/planes-base');
    const [agregando, setAgregando] = useState(null);
    const [error, setError] = useState('');
    const verificados = (planes.data ?? []).filter(esCurado);
    const nombresEnCuenta = new Set(carreras.map((c) => c.nombre));

    const agregar = async (plan) => {
        setAgregando(plan.slug);
        setError('');
        try {
            const { data } = await api.post(`/planes-base/${plan.slug}/importar`);
            onImported(data);
        } catch (err) {
            setError(getErrorMessage(err, 'No se pudo agregar el plan.'));
        } finally {
            setAgregando(null);
        }
    };

    if (planes.data && verificados.length === 0) return null;

    return (
        <section aria-label="Planes verificados">
            {(error || planes.error) && <Banner tone="error">{error || planes.error}</Banner>}
            <ul className="planes-rapidos">
                {verificados.map((plan) => {
                    const enCuenta = nombresEnCuenta.has(`${plan.nombre} (${plan.sigla})`);
                    return (
                        <li key={plan.slug} className="plan-rapido">
                            <span className="plan-rapido__texto">
                                <strong>{plan.nombre}</strong>
                                <span className="text-muted">
                                    {plan.sigla} · {plan.plan} · <span className="num">{plan.cantidadMaterias}</span> ·{' '}
                                    <Link to={`/planes/${plan.slug}`}>Ver</Link>
                                </span>
                            </span>
                            {enCuenta ? (
                                <span className="plan-rapido__en-cuenta"><Check size={14} aria-hidden="true" /> Agregado</span>
                            ) : (
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    icon={Plus}
                                    loading={agregando === plan.slug}
                                    disabled={agregando !== null}
                                    onClick={() => agregar(plan)}
                                >
                                    Agregar
                                </Button>
                            )}
                        </li>
                    );
                })}
            </ul>
        </section>
    );
};

export default PlanesBaseQuickStart;
