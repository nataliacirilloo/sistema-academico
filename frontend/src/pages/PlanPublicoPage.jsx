import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ExternalLink, Plus, SearchX, UserPlus } from 'lucide-react';
import PublicLayout from '../components/layout/PublicLayout';
import AdSlot from '../components/ads/AdSlot';
import Banner from '../components/ui/Banner';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { useApiQuery } from '../hooks/useApiQuery';
import { useAuth } from '../hooks/useAuth';
import { usePageMeta } from '../hooks/usePageMeta';
import { useToast } from '../hooks/useToast';
import api, { urlExcelDelPlan } from '../services/api';
import { getErrorMessage } from '../utils/apiError';
import { anioEnPalabras, cuatrimestreEnPalabras } from '../constants/sitio';
import { datosDelPlan, esCurado } from '../constants/planes';
import './PublicPages.css';

const ORDEN_CUATRIMESTRE = { 1: 0, 2: 1, 0: 2 };

/** Agrupa las materias por año y, dentro de cada año, por cuatrimestre (anuales al final). */
function agruparPlan(materias) {
    const anios = new Map();
    for (const materia of materias) {
        if (!anios.has(materia.anio)) anios.set(materia.anio, new Map());
        const cuatrimestres = anios.get(materia.anio);
        if (!cuatrimestres.has(materia.cuatrimestre)) cuatrimestres.set(materia.cuatrimestre, []);
        cuatrimestres.get(materia.cuatrimestre).push(materia);
    }
    return [...anios.entries()]
        .sort(([a], [b]) => a - b)
        .map(([anio, cuatrimestres]) => ({
            anio,
            cuatrimestres: [...cuatrimestres.entries()]
                .sort(([a], [b]) => ORDEN_CUATRIMESTRE[a] - ORDEN_CUATRIMESTRE[b])
                .map(([cuatrimestre, lista]) => ({ cuatrimestre, materias: lista })),
        }));
}

const PlanPublicoPage = () => {
    const { slug } = useParams();
    const plan = useApiQuery(`/planes-base/${slug}`);
    const datos = plan.data;

    usePageMeta(
        datos ? `Plan de estudios de ${datos.nombre} (${datos.sigla})` : 'Plan de estudios',
        datos
            ? `Materias, cuatrimestres y correlativas de ${datos.nombre} de ${datos.universidad}${datos.plan ? ` (${datos.plan})` : ''}: `
            + `${datos.materias.length} materias en ${datos.duracionAnios} años.`
            : undefined
    );

    if (plan.error) {
        return (
            <PublicLayout>
                <EmptyState
                    icon={SearchX}
                    title="No encontramos ese plan de estudios"
                    action={<Link to="/" className="btn btn--secondary btn--sm">Ver los planes disponibles</Link>}
                >
                    {plan.error}
                </EmptyState>
            </PublicLayout>
        );
    }

    return (
        <PublicLayout className="plan-publico">
            <nav className="migas" aria-label="Ruta">
                <Link to="/">Inicio</Link>
                <span aria-hidden="true">/</span>
                <span aria-current="page">{datos?.nombre ?? 'Plan de estudios'}</span>
            </nav>

            {!datos ? (
                <div aria-busy="true" aria-label="Cargando plan" className="plan-publico__cargando">
                    <span className="skeleton skeleton--hero" />
                    <span className="skeleton skeleton--block" />
                </div>
            ) : (
                <div className="plan-publico__layout">
                    <article className="plan-publico__contenido">
                        <header className="plan-publico__header">
                            <p className="eyebrow">{datosDelPlan(datos)}</p>
                            <h1>Plan de estudios de {datos.nombre}</h1>
                            <p className="text-secondary">{datos.descripcion}</p>
                            {!esCurado(datos) && (
                                <Banner tone="warning" title="Plan generado automáticamente con IA">
                                    Puede tener errores en códigos o correlativas. Revisalo con el plan oficial de tu facultad.
                                </Banner>
                            )}
                            <dl className="plan-datos">
                                {datos.titulo && <div><dt>Título</dt><dd>{datos.titulo}</dd></div>}
                                {datos.tituloIntermedio && <div><dt>Título intermedio</dt><dd>{datos.tituloIntermedio}</dd></div>}
                                <div><dt>Duración</dt><dd><span className="num">{datos.duracionAnios}</span> años</dd></div>
                                <div><dt>Materias</dt><dd className="num">{datos.materias.length}</dd></div>
                            </dl>
                        </header>

                        <SeguirCarrera plan={datos} />

                        <PlanPorAnio materias={datos.materias} />

                        <section className="plan-publico__notas" aria-labelledby="notas-titulo">
                            <h2 id="notas-titulo">Sobre este plan</h2>
                            <ul>
                                {datos.notas.map((nota) => <li key={nota}>{nota}</li>)}
                                {datos.fuente && (
                                    <li>
                                        Fuente:{' '}
                                        <a href={datos.fuente} target="_blank" rel="noopener noreferrer nofollow">
                                            {esCurado(datos) ? 'publicación oficial de la universidad' : 'página consultada'}{' '}
                                            <ExternalLink size={12} aria-hidden="true" />
                                        </a>
                                        . Confirmá siempre las correlativas vigentes con tu facultad.
                                    </li>
                                )}
                                <li>
                                    <a href={urlExcelDelPlan(datos.slug)} download>Descargar este plan en Excel</a> para
                                    corregirlo o importarlo con otro nombre.
                                </li>
                            </ul>
                        </section>
                    </article>

                    <div className="plan-publico__lateral">
                        <AdSlot slot="sidebar" variant="sidebar" />
                    </div>
                </div>
            )}
        </PublicLayout>
    );
};

const SeguirCarrera = ({ plan }) => {
    const { token } = useAuth();
    const toast = useToast();
    const navigate = useNavigate();
    const [agregando, setAgregando] = useState(false);
    const [error, setError] = useState('');

    const agregarACuenta = async () => {
        setAgregando(true);
        setError('');
        try {
            const { data } = await api.post(`/planes-base/${plan.slug}/importar`);
            toast.success(`${data.carrera} ya está en tu panel.`);
            navigate('/dashboard', { state: { carreraId: data.carreraId } });
        } catch (err) {
            setError(getErrorMessage(err, 'No se pudo agregar la carrera.'));
            setAgregando(false);
        }
    };

    return (
        <section className="card seguir-carrera" aria-label="Seguir esta carrera">
            <div>
                <h2>Seguí tu avance en esta carrera</h2>
                <p className="text-secondary">
                    Marcá materias aprobadas y en curso: las correlativas se destraban solas y el promedio se calcula al instante.
                </p>
                {error && <Banner tone="error">{error}</Banner>}
            </div>
            <div className="seguir-carrera__acciones">
                {token ? (
                    <Button icon={Plus} loading={agregando} onClick={agregarACuenta}>Agregar a mi cuenta</Button>
                ) : (
                    <Link to="/register" className="btn btn--primary">
                        <UserPlus size={16} aria-hidden="true" /> Crear cuenta
                    </Link>
                )}
            </div>
        </section>
    );
};

const PlanPorAnio = ({ materias }) => {
    const nombres = useMemo(() => new Map(materias.map((m) => [m.codigo, m.nombre])), [materias]);
    const grupos = useMemo(() => agruparPlan(materias), [materias]);

    return grupos.map(({ anio, cuatrimestres }) => (
        <section key={anio} className="plan-anio" aria-labelledby={`anio-${anio}`}>
            <h2 id={`anio-${anio}`}>{anioEnPalabras(anio)}</h2>
            {cuatrimestres.map(({ cuatrimestre, materias: lista }) => (
                <div key={cuatrimestre} className="plan-cuatrimestre">
                    <h3>{cuatrimestreEnPalabras(cuatrimestre)}</h3>
                    <table className="plan-tabla">
                        <thead>
                            <tr>
                                <th scope="col">Código</th>
                                <th scope="col">Materia</th>
                                <th scope="col">Correlativas</th>
                            </tr>
                        </thead>
                        <tbody>
                            {lista.map((materia) => (
                                <tr key={materia.codigo}>
                                    <td className="num plan-tabla__codigo">{materia.codigo}</td>
                                    <th scope="row" className="plan-tabla__nombre">{materia.nombre}</th>
                                    <td className="plan-tabla__correlativas">
                                        {materia.correlativas.length === 0
                                            ? <span className="text-muted">Sin correlativas</span>
                                            : materia.correlativas
                                                .map((c) => `${nombres.get(c)} (${c})`)
                                                .join(' · ')}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ))}
        </section>
    ));
};

export default PlanPublicoPage;
