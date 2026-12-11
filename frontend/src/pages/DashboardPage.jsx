import { useCallback, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CloudUpload, RotateCcw, Share2, Upload, X } from 'lucide-react';
import AppHeader from '../components/layout/AppHeader';
import SiteFooter from '../components/layout/SiteFooter';
import AdSlot from '../components/ads/AdSlot';
import StatsPanel from '../components/dashboard/StatsPanel';
import PlanUpload from '../components/dashboard/PlanUpload';
import PlanesBaseQuickStart from '../components/dashboard/PlanesBaseQuickStart';
import ShareProgressModal from '../components/dashboard/ShareProgressModal';
import VistaPlan from '../components/dashboard/VistaPlan';
import Banner from '../components/ui/Banner';
import Button from '../components/ui/Button';
import Select from '../components/ui/Select';
import api from '../services/api';
import { useApiQuery } from '../hooks/useApiQuery';
import { useMigracionInvitado } from '../hooks/useMigracionInvitado';
import { usePageMeta } from '../hooks/usePageMeta';
import { useToast } from '../hooks/useToast';
import { NOTA_APROBACION_POR_DEFECTO } from '../utils/correlativas';
import './DashboardPage.css';

const actualizarMateria = (materia, cambios) =>
    api.patch(`/materias/${materia.id}`, cambios).then(({ data }) => data);

const DashboardPage = () => {
    const location = useLocation();
    const toast = useToast();
    // null: el backend usa la carrera creada más recientemente
    const [carreraElegida, setCarreraElegida] = useState(location.state?.carreraId ?? null);
    const [mostrarImportacion, setMostrarImportacion] = useState(false);
    const [mostrarCompartir, setMostrarCompartir] = useState(false);
    const [advertencias, setAdvertencias] = useState([]);
    usePageMeta('Mi panel');

    const params = carreraElegida ? { carreraId: carreraElegida } : undefined;
    const carreras = useApiQuery('/carreras');
    const dashboard = useApiQuery('/materias/dashboard', params);
    const materias = useApiQuery('/materias', params);
    const { reload: recargarCarreras } = carreras;
    const { reload: recargarDashboard } = dashboard;
    const { reload: recargarMaterias } = materias;

    const listaCarreras = carreras.data ?? [];
    const sinCarreras = carreras.data !== undefined && listaCarreras.length === 0;
    const carreraActualId = carreraElegida ?? dashboard.data?.carreraId ?? null;
    const notaMinima = dashboard.data?.notaMinimaAprobacion ?? NOTA_APROBACION_POR_DEFECTO;
    const errorDeCarga = carreras.error || dashboard.error || materias.error;
    const hayMaterias = (dashboard.data?.totalMaterias ?? 0) > 0;

    const recargarProgreso = () => {
        recargarDashboard();
        recargarMaterias();
    };

    const handleImportado = useCallback((resultado) => {
        setAdvertencias(resultado.advertencias ?? []);
        setMostrarImportacion(false);
        setCarreraElegida(resultado.carreraId);
        recargarCarreras();
        recargarDashboard();
        recargarMaterias();
    }, [recargarCarreras, recargarDashboard, recargarMaterias]);

    const handleMigrado = useCallback((resultado) => {
        handleImportado(resultado);
        toast.success(`Guardamos tu progreso del modo invitado en ${resultado.carrera}.`);
    }, [handleImportado, toast]);

    const migracion = useMigracionInvitado(handleMigrado);

    return (
        <>
            <AppHeader />
            <main className="page">
                <div className="page-header">
                    <div className="page-header__titles">
                        <p className="eyebrow">Mi carrera</p>
                        <h1>{dashboard.data?.carrera ?? 'Progreso académico'}</h1>
                    </div>
                    <div className="page-header__actions">
                        {listaCarreras.length > 1 && (
                            <Select
                                label="Carrera"
                                className="page-header__carrera"
                                value={carreraActualId ?? ''}
                                onChange={(e) => setCarreraElegida(Number(e.target.value))}
                            >
                                {listaCarreras.map((c) => (
                                    <option key={c.id} value={c.id}>{c.nombre}</option>
                                ))}
                            </Select>
                        )}
                        {hayMaterias && (
                            <Button variant="secondary" icon={Share2} onClick={() => setMostrarCompartir(true)}>
                                Compartir mi avance
                            </Button>
                        )}
                        {!sinCarreras && (
                            <Button
                                variant={mostrarImportacion ? 'ghost' : 'secondary'}
                                icon={mostrarImportacion ? X : Upload}
                                onClick={() => setMostrarImportacion((v) => !v)}
                                aria-expanded={mostrarImportacion}
                            >
                                {mostrarImportacion ? 'Cerrar' : 'Agregar plan'}
                            </Button>
                        )}
                    </div>
                </div>

                {migracion.migrando && (
                    <Banner tone="info" title="Guardando tu progreso del modo invitado…">
                        <p>En unos segundos vas a ver tus materias en el panel.</p>
                    </Banner>
                )}

                {migracion.error && (
                    <Banner tone="error" title="No pudimos guardar tu progreso del modo invitado">
                        <p>{migracion.error} Tu progreso sigue guardado en este navegador.</p>
                        <Button variant="secondary" size="sm" icon={CloudUpload} onClick={migracion.reintentar} className="banner__action">
                            Reintentar
                        </Button>
                    </Banner>
                )}

                {errorDeCarga && (
                    <Banner tone="error" title="No se pudieron cargar tus datos">
                        <p>{errorDeCarga}</p>
                        <Button
                            variant="secondary"
                            size="sm"
                            icon={RotateCcw}
                            onClick={() => {
                                recargarCarreras();
                                recargarProgreso();
                            }}
                            className="banner__action"
                        >
                            Reintentar
                        </Button>
                    </Banner>
                )}

                {advertencias.length > 0 && (
                    <Banner
                        tone="warning"
                        title={`Revisá ${advertencias.length === 1 ? 'un aviso' : `${advertencias.length} avisos`} de la importación`}
                        onDismiss={() => setAdvertencias([])}
                    >
                        <ul>
                            {advertencias.map((texto) => <li key={texto}>{texto}</li>)}
                        </ul>
                    </Banner>
                )}

                {(mostrarImportacion || (sinCarreras && !migracion.migrando)) && (
                    <>
                        <PlanesBaseQuickStart carreras={listaCarreras} onImported={handleImportado} />
                        <PlanUpload
                            carreras={listaCarreras}
                            carreraActualId={carreraActualId}
                            primerPlan={sinCarreras}
                            onImported={handleImportado}
                        />
                    </>
                )}

                {!sinCarreras && (
                    <>
                        <StatsPanel
                            dashboard={dashboard.data}
                            materias={materias.data}
                            loading={dashboard.loading && !dashboard.data}
                        />
                        <VistaPlan
                            materias={materias.data}
                            loading={materias.loading}
                            notaMinima={notaMinima}
                            onActualizar={actualizarMateria}
                            onChanged={recargarProgreso}
                        />
                    </>
                )}

                <AdSlot slot="dashboard" variant="banner" />
            </main>
            <SiteFooter />

            <ShareProgressModal
                open={mostrarCompartir}
                onClose={() => setMostrarCompartir(false)}
                dashboard={dashboard.data}
            />
        </>
    );
};

export default DashboardPage;
