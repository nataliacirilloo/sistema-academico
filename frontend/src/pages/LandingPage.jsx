import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock, Calculator, Download, FileSpreadsheet, GraduationCap, LayoutDashboard, Share2, Unlock } from 'lucide-react';
import PublicLayout from '../components/layout/PublicLayout';
import AdSlot from '../components/ads/AdSlot';
import Banner from '../components/ui/Banner';
import EstadoBadge from '../components/ui/EstadoBadge';
import LogoGemini from '../components/ui/LogoGemini';
import ProgresoRadial from '../components/ui/ProgresoRadial';
import { useApiQuery } from '../hooks/useApiQuery';
import { useAuth } from '../hooks/useAuth';
import { usePageMeta } from '../hooks/usePageMeta';
import { PLANTILLA_EXCEL_URL } from '../services/api';
import { datosDelPlan, esCurado } from '../constants/planes';
import './PublicPages.css';

const FUNCIONES = [
    { titulo: 'Correlativas solas', icono: Unlock, tono: 'menta' },
    { titulo: 'Promedio al día', icono: Calculator, tono: 'lavanda' },
    { titulo: 'Horarios sin choques', icono: CalendarClock, tono: 'celeste' },
    { titulo: 'Compartí tu avance', icono: Share2, tono: 'durazno' },
];

// Vista previa ilustrativa del panel (datos de ejemplo)
const KPIS = [
    { etiqueta: 'Aprobadas', valor: '20/51', tono: 'menta' },
    { etiqueta: 'Promedio', valor: '8,1', tono: 'lavanda' },
    { etiqueta: 'Cursando', valor: '4', tono: 'celeste' },
    { etiqueta: 'Finales', valor: '2', tono: 'durazno' },
];

const EJEMPLO = [
    { nombre: 'Programación Orientada a Objetos', estado: 'APROBADA' },
    { nombre: 'Base de Datos', estado: 'CURSANDO' },
    { nombre: 'Ingeniería de Software', estado: 'BLOQUEADA' },
];

const LandingPage = () => {
    const { token } = useAuth();
    const planes = useApiQuery('/planes-base');
    usePageMeta(null, 'Seguí tu carrera universitaria materia por materia: correlativas, promedio y planes de estudio listos para usar.');

    return (
        <PublicLayout className="landing">
            <section className="hero" aria-labelledby="hero-titulo">
                <div className="hero__texto">
                    <h1 id="hero-titulo">Tu carrera, materia por materia.</h1>
                    <p className="hero__bajada">Correlativas, promedio y avance en un solo lugar.</p>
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
                        <ProgresoRadial valor={38.5} tamano={96} grosor={9} />
                        <div className="hero__vista-resumen">
                            <span className="hero__vista-carrera">Ingeniería en Sistemas</span>
                            <span className="hero__vista-detalle num">20/51</span>
                        </div>
                    </div>
                    <ul className="hero__kpis">
                        {KPIS.map((k) => (
                            <li key={k.etiqueta} className={`hero__kpi hero__kpi--${k.tono}`}>
                                <span className="num">{k.valor}</span>
                                {k.etiqueta}
                            </li>
                        ))}
                    </ul>
                    <ul className="hero__vista-lista">
                        {EJEMPLO.map((m) => (
                            <li key={m.nombre}>
                                <span className="hero__vista-nombre">{m.nombre}</span>
                                <EstadoBadge estado={m.estado} />
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            <ul className="funciones" aria-label="Funciones">
                {FUNCIONES.map(({ titulo, icono, tono }) => {
                    const Icono = icono;
                    return (
                        <li key={titulo} className={`funcion funcion--${tono}`}>
                            <span className="funcion__icono"><Icono size={20} aria-hidden="true" /></span>
                            {titulo}
                        </li>
                    );
                })}
            </ul>

            <section className="landing__seccion" aria-labelledby="planes-titulo">
                <h2 id="planes-titulo">Planes verificados</h2>

                {planes.error && <Banner tone="error">{planes.error}</Banner>}

                <ul className="planes-grid">
                    {planes.loading && !planes.data && [0, 1].map((i) => (
                        <li key={i} className="card plan-card"><span className="skeleton skeleton--block" /></li>
                    ))}
                    {(planes.data ?? []).filter(esCurado).map((plan) => (
                        <li key={plan.slug} className="card plan-card">
                            <span className="plan-card__icono"><GraduationCap size={20} aria-hidden="true" /></span>
                            <p className="eyebrow">{datosDelPlan(plan)}</p>
                            <h3>{plan.nombre}</h3>
                            <p className="plan-card__datos">
                                <span className="chip-dato"><span className="num">{plan.cantidadMaterias}</span> materias</span>
                                <span className="chip-dato"><span className="num">{plan.duracionAnios}</span> años</span>
                            </p>
                            <div className="plan-card__acciones">
                                <Link to={`/planes/${plan.slug}`} className="btn btn--ghost btn--sm">
                                    Ver plan <ArrowRight size={14} aria-hidden="true" />
                                </Link>
                            </div>
                        </li>
                    ))}
                </ul>

                <div className="origenes">
                    <Link to={token ? '/dashboard' : '/register'} className="origen origen--gemini">
                        <LogoGemini size={28} />
                        <span className="origen__texto">
                            <strong>¿No está tu carrera?</strong>
                            Buscala con Gemini
                        </span>
                        <ArrowRight size={18} aria-hidden="true" />
                    </Link>
                    <a href={PLANTILLA_EXCEL_URL} className="origen origen--excel">
                        <span className="origen__icono"><FileSpreadsheet size={24} aria-hidden="true" /></span>
                        <span className="origen__texto">
                            <strong>Plantilla Excel</strong>
                            Cargala a mano
                        </span>
                        <Download size={18} aria-hidden="true" />
                    </a>
                </div>
            </section>

            <AdSlot slot="landing" variant="banner" />
        </PublicLayout>
    );
};

export default LandingPage;
