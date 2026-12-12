import { useCallback, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { BookOpen, CloudUpload, Plus, RotateCcw, Share2 } from 'lucide-react';
import AppHeader from '../components/layout/AppHeader';
import SiteFooter from '../components/layout/SiteFooter';
import AdSlot from '../components/ads/AdSlot';
import StatsPanel from '../components/dashboard/StatsPanel';
import EncabezadoCarrera from '../components/dashboard/EncabezadoCarrera';
import ImportarPlan from '../components/dashboard/ImportarPlan';
import ShareProgressModal from '../components/dashboard/ShareProgressModal';
import VistaPlan from '../components/dashboard/VistaPlan';
import Banner from '../components/ui/Banner';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import Select from '../components/ui/Select';
import api from '../services/api';
import { useApiQuery } from '../hooks/useApiQuery';
import { usePageMeta } from '../hooks/usePageMeta';
import './DashboardPage.css';

const actualizarMateria = (materia, cambios) =>
    api.patch(`/materias/${materia.id}`, cambios).then(({ data }) => data);

const DashboardPage = () => {
    const location = useLocation();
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

    return (
        <>
            <AppHeader>
                {hayMaterias && (
                    <Button variant="secondary" icon={Share2} onClick={() => setMostrarCompartir(true)} aria-label="Compartir mi avance" title="Compartir mi avance">
                        <span className="app-header__accion-texto">Compartir</span>
                    </Button>
                )}
                {!sinCarreras && (
                    <Button icon={Plus} onClick={() => setMostrarImportacion(true)} aria-haspopup="dialog" aria-label="Importar plan" title="Importar plan">
                        <span className="app-header__accion-texto">Plan</span>
                    </Button>
                )}
            </AppHeader>
            <main className="page">
                {!sinCarreras && (
                    <EncabezadoCarrera titulo={dashboard.data?.carrera ?? ''} dashboard={dashboard.data}>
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
                    </EncabezadoCarrera>
                )}

                {errorDeCarga && (
                    <Banner tone="error">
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
                        title={`Avisos (${advertencias.length})`}
                        onDismiss={() => setAdvertencias([])}
                    >
                        <ul>
                            {advertencias.map((texto) => <li key={texto}>{texto}</li>)}
                        </ul>
                    </Banner>
                )}

                {sinCarreras && (
                    <EmptyState
                        icon={BookOpen}
                        title="Sin plan cargado"
                        action={<Button icon={Plus} onClick={() => setMostrarImportacion(true)}>Importar plan</Button>}
                    />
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
                            carreraId={carreraActualId}
                            onActualizar={actualizarMateria}
                            onChanged={recargarProgreso}
                        />
                    </>
                )}

                <AdSlot slot="dashboard" variant="banner" />
            </main>
            <SiteFooter />

            <Modal
                open={mostrarImportacion}
                onClose={() => setMostrarImportacion(false)}
                titulo="Importar plan"
                ancho="lg"
                className="import-dialog"
            >
                {mostrarImportacion && (
                    <ImportarPlan carreras={listaCarreras} carreraActualId={carreraActualId} onImported={handleImportado} />
                )}
            </Modal>

            <ShareProgressModal
                open={mostrarCompartir}
                onClose={() => setMostrarCompartir(false)}
                dashboard={dashboard.data}
                materias={materias.data}
            />
        </>
    );
};

export default DashboardPage;
