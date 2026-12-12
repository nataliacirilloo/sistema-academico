import { useEffect, useState } from 'react';
import { FileText, LoaderCircle, Search, Sparkles } from 'lucide-react';
import api, { TIEMPO_ESPERA_IA_MS } from '../../services/api';
import { useApiQuery } from '../../hooks/useApiQuery';
import { getErrorMessage } from '../../utils/apiError';
import { datosDelPlan, esCurado } from '../../constants/planes';
import Banner from '../ui/Banner';
import Button from '../ui/Button';
import Input from '../ui/Input';
import LogoGemini from '../ui/LogoGemini';
import ZonaArchivo from '../ui/ZonaArchivo';
import PlanIaResultado from './PlanIaResultado';
import './BuscadorPlanIa.css';

const TAMANIO_MAXIMO_PDF = 10 * 1024 * 1024;
const MINIMO_PARA_SUGERIR = 3;
const MAXIMO_SUGERENCIAS = 5;

/** Devuelve el valor recién cuando el usuario deja de tipear. */
function useValorDiferido(valor, demoraMs = 300) {
    const [diferido, setDiferido] = useState(valor);
    useEffect(() => {
        const temporizador = setTimeout(() => setDiferido(valor), demoraMs);
        return () => clearTimeout(temporizador);
    }, [valor, demoraMs]);
    return diferido;
}

/**
 * Encuentra el plan de cualquier carrera: primero en el catálogo compartido y, si no está,
 * buscándolo en la web o leyendo el PDF oficial con IA (con un límite diario de consultas).
 */
const BuscadorPlanIa = ({ carreras, onImported }) => {
    const estado = useApiQuery('/ia/estado');
    const [modo, setModo] = useState('buscar');
    const [universidad, setUniversidad] = useState('');
    const [carrera, setCarrera] = useState('');
    const [archivo, setArchivo] = useState(null);
    const [consultando, setConsultando] = useState(false);
    const [error, setError] = useState('');
    const [resultado, setResultado] = useState(null);
    const [restantes, setRestantes] = useState(null);

    const consulta = useValorDiferido(`${carrera} ${universidad}`.trim());
    const hayConsulta = consulta.length >= MINIMO_PARA_SUGERIR;
    const catalogo = useApiQuery('/planes-base', { q: hayConsulta ? consulta : '' });
    const sugerencias = hayConsulta && !resultado ? (catalogo.data ?? []).slice(0, MAXIMO_SUGERENCIAS) : [];

    const habilitada = estado.data?.habilitada ?? false;
    const disponibles = restantes ?? estado.data?.consultasRestantes ?? 0;
    const sinCupo = habilitada && disponibles === 0;

    const consultar = async (peticion) => {
        setConsultando(true);
        setError('');
        setResultado(null);
        try {
            const { data } = await peticion();
            setResultado({ plan: data.plan, desdeCatalogo: data.desdeCatalogo });
            setRestantes(data.consultasRestantes);
        } catch (err) {
            setError(getErrorMessage(err, 'No se pudo obtener el plan.'));
            if (err.response?.status === 429) setRestantes(0);
        } finally {
            setConsultando(false);
        }
    };

    const buscar = (e) => {
        e.preventDefault();
        if (universidad.trim().length < 2 || carrera.trim().length < 2) {
            setError('Completá ambos campos.');
            return;
        }
        consultar(() => api.post('/ia/planes/buscar',
            { universidad: universidad.trim(), carrera: carrera.trim() },
            { timeout: TIEMPO_ESPERA_IA_MS }));
    };

    const leerPdf = (e) => {
        e.preventDefault();
        if (!archivo) {
            setError('Elegí el PDF.');
            return;
        }
        const formData = new FormData();
        formData.append('file', archivo);
        consultar(() => api.post('/ia/planes/pdf', formData, { timeout: TIEMPO_ESPERA_IA_MS }));
    };

    const elegirPdf = (seleccionado) => {
        setError('');
        setArchivo(null);
        if (!seleccionado) return;
        if (!seleccionado.name.toLowerCase().endsWith('.pdf')) {
            setError('El archivo debe ser un PDF.');
        } else if (seleccionado.size > TAMANIO_MAXIMO_PDF) {
            setError('El PDF supera los 10 MB.');
        } else {
            setArchivo(seleccionado);
        }
    };

    const verDelCatalogo = (slug) => consultar(async () => {
        const { data } = await api.get(`/planes-base/${slug}`);
        return { data: { plan: data, desdeCatalogo: true, consultasRestantes: restantes ?? estado.data?.consultasRestantes } };
    });

    const cambiarModo = (nuevo) => {
        setModo(nuevo);
        setError('');
        setResultado(null);
    };

    return (
        <section className="buscador-ia" aria-label="Buscar con Gemini">
            <p className="buscador-ia__bajada">Buscá tu plan con ayuda de la IA</p>
            <div className="buscador-ia__cabecera">
                <fieldset className="segmented-field" aria-label="Buscar por">
                    <div className="segmented">
                        <label className={`segmented__option ${modo === 'buscar' ? 'is-active' : ''}`}>
                            <input type="radio" name="modo-ia" value="buscar" checked={modo === 'buscar'} onChange={() => cambiarModo('buscar')} />
                            Carrera
                        </label>
                        <label className={`segmented__option ${modo === 'pdf' ? 'is-active' : ''}`}>
                            <input type="radio" name="modo-ia" value="pdf" checked={modo === 'pdf'} onChange={() => cambiarModo('pdf')} />
                            PDF
                        </label>
                    </div>
                </fieldset>
                <span className="buscador-ia__marca">
                    <LogoGemini size={16} conNombre />
                    {habilitada && (
                        <span className="cupo-ia num" title="Consultas disponibles hoy" aria-label={`${disponibles} de ${estado.data.limiteDiario} consultas disponibles hoy`}>
                            {disponibles}/{estado.data.limiteDiario}
                        </span>
                    )}
                </span>
                </div>

            {estado.data && !habilitada && (
                <Banner tone="info">Gemini no está disponible</Banner>
            )}

            {modo === 'buscar' ? (
                <form className="buscador-ia__form" onSubmit={buscar}>
                    <div className="buscador-ia__campos">
                        <Input
                            label="Universidad"
                            value={universidad}
                            maxLength={150}
                            autoComplete="off"
                            onChange={(e) => setUniversidad(e.target.value)}
                        />
                        <Input
                            label="Carrera"
                            value={carrera}
                            maxLength={150}
                            autoComplete="off"
                            onChange={(e) => setCarrera(e.target.value)}
                        />
                    </div>

                    {sugerencias.length > 0 && (
                        <div className="sugerencias">
                            <p className="field__label">En catálogo</p>
                            <ul>
                                {sugerencias.map((plan) => (
                                    <li key={plan.slug}>
                                        <button type="button" className="sugerencia" onClick={() => verDelCatalogo(plan.slug)} disabled={consultando}>
                                            <span className="sugerencia__texto">
                                                <strong>{plan.nombre}</strong>
                                                <span className="text-muted">{datosDelPlan(plan)}</span>
                                            </span>
                                            {esCurado(plan) ? (
                                                <span className="origen-tag origen-tag--curado">Verificado</span>
                                            ) : (
                                                <span className="origen-tag origen-tag--ia"><LogoGemini size={12} conNombre /></span>
                                            )}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className="buscador-ia__acciones">
                        <Button type="submit" icon={Search} loading={consultando} disabled={!habilitada || sinCupo}>
                            Buscar
                        </Button>
                    </div>
                </form>
            ) : (
                <form className="buscador-ia__form" onSubmit={leerPdf}>
                    <ZonaArchivo
                        accept=".pdf,application/pdf"
                        archivo={archivo}
                        icono={FileText}
                        titulo="PDF"
                        className="dropzone--gemini"
                        onArchivo={elegirPdf}
                    />
                    <div className="buscador-ia__acciones">
                        <Button type="submit" icon={Sparkles} loading={consultando} disabled={!habilitada || sinCupo}>
                            Leer
                        </Button>
                    </div>
                </form>
            )}

            {consultando && (
                <p className="buscador-ia__progreso" role="status">
                    <LoaderCircle size={16} className="spin" aria-hidden="true" />
                    {modo === 'buscar' ? 'Buscando…' : 'Leyendo…'}
                </p>
            )}
            {sinCupo && !error && (
                <Banner tone="info">Sin consultas hoy</Banner>
            )}
            {error && <Banner tone="error">{error}</Banner>}

            {resultado && (
                <PlanIaResultado
                    plan={resultado.plan}
                    desdeCatalogo={resultado.desdeCatalogo}
                    carreras={carreras}
                    onImported={onImported}
                />
            )}
        </section>
    );
};

export default BuscadorPlanIa;
