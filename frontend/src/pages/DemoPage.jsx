import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { CloudUpload, RotateCcw } from 'lucide-react';
import PublicLayout from '../components/layout/PublicLayout';
import AdSlot from '../components/ads/AdSlot';
import StatsPanel from '../components/dashboard/StatsPanel';
import VistaPlan from '../components/dashboard/VistaPlan';
import Banner from '../components/ui/Banner';
import Button from '../components/ui/Button';
import Select from '../components/ui/Select';
import { useApiQuery } from '../hooks/useApiQuery';
import { useAuth } from '../hooks/useAuth';
import { usePageMeta } from '../hooks/usePageMeta';
import { guardarProgreso, leerProgreso, marcarParaGuardar, ultimoSlug } from '../services/progresoInvitado';
import {
    actualizarProgreso,
    aplicarProgreso,
    NOTA_APROBACION_POR_DEFECTO,
    progresoParaGuardar,
    resumirAvance,
} from '../utils/correlativas';
import './DashboardPage.css';
import './PublicPages.css';

const NOTA_MINIMA = NOTA_APROBACION_POR_DEFECTO;

/** Modo invitado: probar un plan precargado guardando el progreso solo en el navegador. */
const DemoPage = () => {
    const { slug } = useParams();
    const navigate = useNavigate();
    const planes = useApiQuery('/planes-base');
    usePageMeta('Probá sin registrarte', 'Elegí tu carrera, marcá materias aprobadas y mirá cómo se destraban las correlativas y se calcula tu promedio. Sin crear una cuenta.');

    if (!slug) {
        const anterior = ultimoSlug();
        if (anterior) return <Navigate to={`/demo/${anterior}`} replace />;
    }

    return (
        <PublicLayout className="demo">
            {slug ? (
                <DemoPlan key={slug} slug={slug} planes={planes.data ?? []} onCambiarPlan={(nuevo) => navigate(`/demo/${nuevo}`)} />
            ) : (
                <ElegirPlan planes={planes} />
            )}
        </PublicLayout>
    );
};

const ElegirPlan = ({ planes }) => (
    <>
        <div className="page-header">
            <div className="page-header__titles">
                <p className="eyebrow">Modo invitado</p>
                <h1>Elegí una carrera para probar</h1>
                <p className="text-secondary">Tu progreso se guarda en este navegador. Podés pasarlo a una cuenta cuando quieras.</p>
            </div>
        </div>
        {planes.error && <Banner tone="error">{planes.error}</Banner>}
        <ul className="planes-grid">
            {(planes.data ?? []).map((plan) => (
                <li key={plan.slug} className="card plan-card">
                    <p className="eyebrow">{plan.universidad} · {plan.plan}</p>
                    <h3>{plan.nombre}</h3>
                    <p className="plan-card__datos">
                        <span className="num">{plan.cantidadMaterias}</span> materias · <span className="num">{plan.duracionAnios}</span> años
                    </p>
                    <div className="plan-card__acciones">
                        <Link to={`/demo/${plan.slug}`} className="btn btn--primary btn--sm">Probar este plan</Link>
                    </div>
                </li>
            ))}
        </ul>
    </>
);

const DemoPlan = ({ slug, planes, onCambiarPlan }) => {
    const { token } = useAuth();
    const navigate = useNavigate();
    const plan = useApiQuery(`/planes-base/${slug}`);
    const [progreso, setProgreso] = useState(() => leerProgreso(slug));

    useEffect(() => {
        guardarProgreso(slug, progreso);
    }, [slug, progreso]);

    const materiasPlan = plan.data?.materias;
    const materias = useMemo(
        () => (materiasPlan ? aplicarProgreso(materiasPlan, progreso) : undefined),
        [materiasPlan, progreso]
    );
    const resumen = useMemo(
        () => (materias ? resumirAvance(materias, NOTA_MINIMA, plan.data.nombre) : undefined),
        [materias, plan.data]
    );

    // Mismo contrato que el PATCH: valida, guarda y resuelve con la materia actualizada
    const actualizar = useCallback(async (materia, cambios) => {
        const siguiente = actualizarProgreso(progreso, materia, cambios, NOTA_MINIMA);
        setProgreso(siguiente);
        return aplicarProgreso(materiasPlan, siguiente).find((m) => m.codigo === materia.codigo);
    }, [progreso, materiasPlan]);

    const guardarEnLaNube = () => {
        marcarParaGuardar(slug, progresoParaGuardar(materias ?? []));
        navigate(token ? '/dashboard' : '/register?origen=invitado');
    };

    const reiniciar = () => {
        if (window.confirm('¿Borrar el progreso de prueba de esta carrera? No se puede deshacer.')) {
            setProgreso({});
        }
    };

    if (plan.error) {
        return <Banner tone="error" title="No se pudo cargar el plan">{plan.error}</Banner>;
    }

    const cantidadMarcadas = Object.keys(progreso).length;

    return (
        <>
            <div className="guest-bar" role="status">
                <p>
                    <strong>Modo invitado.</strong> Tu progreso se guarda solo en este navegador.
                </p>
                <div className="guest-bar__acciones">
                    {!token && <Link to="/login?origen=invitado" onClick={() => marcarParaGuardar(slug, progresoParaGuardar(materias ?? []))}>Ya tengo cuenta</Link>}
                    <Button size="sm" icon={CloudUpload} onClick={guardarEnLaNube} disabled={!materias}>
                        {token ? 'Guardar en mi cuenta' : 'Guardar mi progreso en la nube'}
                    </Button>
                </div>
            </div>

            <div className="page-header">
                <div className="page-header__titles">
                    <p className="eyebrow">{plan.data ? `${plan.data.universidad} · ${plan.data.plan}` : 'Modo invitado'}</p>
                    <h1>{plan.data?.nombre ?? 'Cargando plan…'}</h1>
                </div>
                <div className="page-header__actions">
                    {planes.length > 1 && (
                        <Select
                            label="Carrera"
                            className="page-header__carrera"
                            value={slug}
                            onChange={(e) => onCambiarPlan(e.target.value)}
                        >
                            {planes.map((p) => <option key={p.slug} value={p.slug}>{p.nombre} ({p.sigla})</option>)}
                        </Select>
                    )}
                    {cantidadMarcadas > 0 && (
                        <Button variant="ghost" icon={RotateCcw} onClick={reiniciar}>Reiniciar</Button>
                    )}
                </div>
            </div>

            <StatsPanel dashboard={resumen} materias={materias} loading={!resumen} />
            <VistaPlan
                materias={materias}
                loading={!materias}
                notaMinima={NOTA_MINIMA}
                onActualizar={actualizar}
            />
            <AdSlot slot="demo" variant="banner" />
        </>
    );
};

export default DemoPage;
