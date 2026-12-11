import { useState } from 'react';
import { RotateCcw, Upload, X } from 'lucide-react';
import AppHeader from '../components/layout/AppHeader';
import StatsPanel from '../components/dashboard/StatsPanel';
import PlanUpload from '../components/dashboard/PlanUpload';
import MateriaList from '../components/materias/MateriaList';
import Banner from '../components/ui/Banner';
import Button from '../components/ui/Button';
import Select from '../components/ui/Select';
import { useApiQuery } from '../hooks/useApiQuery';
import './DashboardPage.css';

const NOTA_APROBACION_POR_DEFECTO = 4;

const DashboardPage = () => {
    // null: el backend usa la carrera creada más recientemente
    const [carreraElegida, setCarreraElegida] = useState(null);
    const [mostrarImportacion, setMostrarImportacion] = useState(false);
    const [advertencias, setAdvertencias] = useState([]);

    const params = carreraElegida ? { carreraId: carreraElegida } : undefined;
    const carreras = useApiQuery('/carreras');
    const dashboard = useApiQuery('/materias/dashboard', params);
    const materias = useApiQuery('/materias', params);

    const listaCarreras = carreras.data ?? [];
    const sinCarreras = carreras.data !== undefined && listaCarreras.length === 0;
    const carreraActualId = carreraElegida ?? dashboard.data?.carreraId ?? null;
    const notaMinima = dashboard.data?.notaMinimaAprobacion ?? NOTA_APROBACION_POR_DEFECTO;
    const errorDeCarga = carreras.error || dashboard.error || materias.error;

    const recargarProgreso = () => {
        dashboard.reload();
        materias.reload();
    };

    const recargarTodo = () => {
        carreras.reload();
        recargarProgreso();
    };

    const handleImportado = (resultado) => {
        setAdvertencias(resultado.advertencias ?? []);
        setMostrarImportacion(false);
        setCarreraElegida(resultado.carreraId);
        recargarTodo();
    };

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
                        {!sinCarreras && (
                            <Button
                                variant={mostrarImportacion ? 'ghost' : 'secondary'}
                                icon={mostrarImportacion ? X : Upload}
                                onClick={() => setMostrarImportacion((v) => !v)}
                                aria-expanded={mostrarImportacion}
                            >
                                {mostrarImportacion ? 'Cerrar' : 'Importar plan'}
                            </Button>
                        )}
                    </div>
                </div>

                {errorDeCarga && (
                    <Banner tone="error" title="No se pudieron cargar tus datos">
                        <p>{errorDeCarga}</p>
                        <Button variant="secondary" size="sm" icon={RotateCcw} onClick={recargarTodo} className="banner__action">
                            Reintentar
                        </Button>
                    </Banner>
                )}

                {advertencias.length > 0 && (
                    <Banner
                        tone="warning"
                        title={`Se ignoraron ${advertencias.length} correlativa${advertencias.length === 1 ? '' : 's'} al importar`}
                        onDismiss={() => setAdvertencias([])}
                    >
                        <ul>
                            {advertencias.map((texto) => <li key={texto}>{texto}</li>)}
                        </ul>
                    </Banner>
                )}

                {(mostrarImportacion || sinCarreras) && (
                    <PlanUpload
                        carreras={listaCarreras}
                        carreraActualId={carreraActualId}
                        primerPlan={sinCarreras}
                        onImported={handleImportado}
                    />
                )}

                {!sinCarreras && (
                    <>
                        <StatsPanel
                            dashboard={dashboard.data}
                            materias={materias.data}
                            loading={dashboard.loading && !dashboard.data}
                        />
                        <MateriaList
                            materias={materias.data}
                            loading={materias.loading}
                            notaMinima={notaMinima}
                            onChanged={recargarProgreso}
                        />
                    </>
                )}
            </main>
        </>
    );
};

export default DashboardPage;
