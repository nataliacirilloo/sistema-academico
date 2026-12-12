import { Link } from 'react-router-dom';
import { ArrowRight, FileSpreadsheet, LayoutDashboard, Sparkles } from 'lucide-react';
import PublicLayout from '../components/layout/PublicLayout';
import AdSlot from '../components/ads/AdSlot';
import Banner from '../components/ui/Banner';
import EstadoBadge from '../components/ui/EstadoBadge';
import { useApiQuery } from '../hooks/useApiQuery';
import { useAuth } from '../hooks/useAuth';
import { usePageMeta } from '../hooks/usePageMeta';
import { PLANTILLA_EXCEL_URL } from '../services/api';
import { datosDelPlan, esCurado } from '../constants/planes';
import './PublicPages.css';

const PASOS = [
    {
        titulo: 'Elegí tu plan',
        texto: 'Usá un plan verificado, buscá el de tu universidad con IA o subí el Excel de tu carrera con la plantilla.',
    },
    {
        titulo: 'Marcá tu avance',
        texto: 'Indicá qué materias aprobaste, cuáles estás cursando y con qué nota. Las correlativas se destraban solas.',
    },
    {
        titulo: 'Planificá el próximo cuatrimestre',
        texto: 'Mirá qué podés cursar ahora y cuáles materias destraban más del resto de la carrera.',
    },
];

// Vista previa ilustrativa del panel (datos de ejemplo)
const EJEMPLO = [
    { nombre: 'Programación y Estructuras de Datos', estado: 'APROBADA', nota: 8 },
    { nombre: 'Programación Orientada a Objetos', estado: 'CURSANDO', nota: null },
    { nombre: 'Base de Datos', estado: 'HABILITADA', nota: null },
    { nombre: 'Desarrollo y Arquitectura de Software', estado: 'BLOQUEADA', nota: null },
];

const LandingPage = () => {
    const { token } = useAuth();
    const planes = useApiQuery('/planes-base');
    usePageMeta(null, 'Seguí tu carrera universitaria materia por materia: correlativas, promedio con y sin aplazos y planes de estudio listos para usar.');

    return (
        <PublicLayout className="landing">
            <section className="hero" aria-labelledby="hero-titulo">
                <div className="hero__texto">
                    <p className="eyebrow">Seguimiento académico</p>
                    <h1 id="hero-titulo">Tu carrera, materia por materia.</h1>
                    <p className="hero__bajada">
                        Marcá lo que aprobaste y lo que estás cursando, mirá qué correlativas se destraban
                        y calculá tu promedio con y sin aplazos.
                    </p>
                    <div className="hero__acciones">
                        {token ? (
                            <Link to="/dashboard" className="btn btn--primary">
                                <LayoutDashboard size={16} aria-hidden="true" /> Ir a mi panel
                            </Link>
                        ) : (
                            <>
                                <Link to="/register" className="btn btn--primary">Crear cuenta</Link>
                                <Link to="/login" className="btn btn--secondary">Ingresar</Link>
                            </>
                        )}
                    </div>
                </div>

                <div className="hero__vista card" aria-hidden="true">
                    <div className="hero__vista-cabecera">
                        <span className="eyebrow">Avance de la carrera</span>
                        <span className="hero__vista-valor num">38,5<span>%</span></span>
                        <span className="progress"><span className="progress__fill" style={{ width: '38.5%' }} /></span>
                    </div>
                    <ul className="hero__vista-lista">
                        {EJEMPLO.map((m) => (
                            <li key={m.nombre}>
                                <span className="hero__vista-nombre">{m.nombre}</span>
                                <EstadoBadge estado={m.estado} />
                                <span className="num hero__vista-nota">{m.nota ?? '—'}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            <section className="landing__seccion" aria-labelledby="planes-titulo">
                <header className="landing__seccion-header">
                    <h2 id="planes-titulo">Planes verificados</h2>
                    <p className="text-secondary">Con materias, cuatrimestres y correlativas cargados. Elegí uno y empezá en un clic.</p>
                </header>

                {planes.error && <Banner tone="error">{planes.error}</Banner>}

                <ul className="planes-grid">
                    {planes.loading && !planes.data && [0, 1].map((i) => (
                        <li key={i} className="card plan-card"><span className="skeleton skeleton--block" /></li>
                    ))}
                    {(planes.data ?? []).filter(esCurado).map((plan) => (
                        <li key={plan.slug} className="card plan-card">
                            <p className="eyebrow">{datosDelPlan(plan)}</p>
                            <h3>{plan.nombre}</h3>
                            <p className="plan-card__datos">
                                <span className="num">{plan.cantidadMaterias}</span> materias ·{' '}
                                <span className="num">{plan.duracionAnios}</span> años
                            </p>
                            <div className="plan-card__acciones">
                                <Link to={`/planes/${plan.slug}`} className="btn btn--ghost btn--sm">
                                    Ver plan completo <ArrowRight size={14} aria-hidden="true" />
                                </Link>
                            </div>
                        </li>
                    ))}
                </ul>

                <aside className="landing__ia" aria-labelledby="ia-titulo">
                    <span className="landing__ia-icono"><Sparkles size={18} aria-hidden="true" /></span>
                    <div>
                        <h3 id="ia-titulo">¿Tu carrera no está en la lista?</h3>
                        <p className="text-secondary">
                            Con tu cuenta podés buscar el plan de cualquier universidad: Eska lo encuentra en la web
                            oficial o lo lee del PDF que publica tu facultad, y te lo muestra para revisarlo antes de usarlo.
                        </p>
                    </div>
                    <Link to={token ? '/dashboard' : '/register'} className="btn btn--secondary btn--sm">
                        {token ? 'Buscar mi carrera' : 'Crear cuenta gratis'}
                    </Link>
                </aside>
            </section>

            <AdSlot slot="landing" variant="banner" />

            <section className="landing__seccion" aria-labelledby="pasos-titulo">
                <header className="landing__seccion-header">
                    <h2 id="pasos-titulo">Cómo funciona</h2>
                </header>
                <ol className="pasos">
                    {PASOS.map((paso, i) => (
                        <li key={paso.titulo} className="paso">
                            <span className="paso__numero num">{String(i + 1).padStart(2, '0')}</span>
                            <h3>{paso.titulo}</h3>
                            <p>{paso.texto}</p>
                        </li>
                    ))}
                </ol>
            </section>

            <section className="card landing__plantilla" aria-labelledby="plantilla-titulo">
                <div>
                    <h2 id="plantilla-titulo">¿Preferís cargarlo a mano?</h2>
                    <p className="text-secondary">
                        Descargá la plantilla, completá una materia por fila con su año, cuatrimestre, código y
                        correlativas, y subila desde tu panel.
                    </p>
                </div>
                <a href={PLANTILLA_EXCEL_URL} className="btn btn--secondary">
                    <FileSpreadsheet size={16} aria-hidden="true" /> Descargar plantilla Excel
                </a>
            </section>
        </PublicLayout>
    );
};

export default LandingPage;
