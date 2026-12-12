import { Award, CircleCheck, NotebookPen, TrendingUp } from 'lucide-react';
import Card from '../ui/Card';
import YearProgressChart from './YearProgressChart';
import { GRUPOS_GRAFICO, NOTA_MAXIMA } from '../../constants/estados';
import { formatearPorcentaje, formatearPromedio } from '../../utils/formato';

const TOTAL_KPIS = 4;

/** Tarjeta de métrica: etiqueta, ícono en un chip pastel, número grande e indicador visual. */
const Kpi = ({ etiqueta, icono, tono, valor, unidad, children }) => {
    const Icono = icono;
    return (
        <Card as="article" className={`kpi kpi--${tono}`}>
            <div className="kpi__cabecera">
                <p className="kpi__etiqueta">{etiqueta}</p>
                <span className="kpi__icono" aria-hidden="true">
                    <Icono size={14} />
                </span>
            </div>
            <p className="kpi__valor num">
                {valor}
                {unidad && <span className="kpi__unidad">{unidad}</span>}
            </p>
            <div className="kpi__indicador">{children}</div>
        </Card>
    );
};

/** Barra fina de avance. */
const BarraKpi = ({ valor }) => (
    <span className="kpi-barra" aria-hidden="true">
        <span className="kpi-barra__relleno" style={{ width: `${valor}%` }} />
    </span>
);

const contar = (materiasPorEstado, estados) => estados.reduce((suma, e) => suma + (materiasPorEstado[e] ?? 0), 0);

/** Distribución de las materias en los 5 grupos del gráfico, en segmentos proporcionales. */
const SegmentosEstado = ({ materiasPorEstado, total }) => (
    <span className="kpi-segmentos" aria-hidden="true">
        {GRUPOS_GRAFICO.map((grupo) => ({ grupo, cantidad: contar(materiasPorEstado, grupo.estados) }))
            .filter(({ cantidad }) => cantidad > 0)
            .map(({ grupo, cantidad }) => (
                <span
                    key={grupo.id}
                    className="kpi-segmentos__parte"
                    style={{
                        flexGrow: cantidad / Math.max(total, 1),
                        background: `linear-gradient(90deg, ${grupo.desde}, ${grupo.hasta})`,
                    }}
                />
            ))}
    </span>
);

/** Regla de 1 a 10 con las marcas llenas hasta el promedio. */
const ReglaNota = ({ promedio }) => {
    const llenas = promedio == null ? 0 : Math.round(promedio);
    return (
        <span className="kpi-regla" aria-hidden="true">
            {Array.from({ length: NOTA_MAXIMA }, (_, i) => (
                <span key={i} className={`kpi-regla__marca ${i < llenas ? 'is-llena' : ''}`} />
            ))}
        </span>
    );
};

const StatsPanel = ({ dashboard, materias, loading }) => {
    if (loading || !dashboard) {
        return (
            <div className="kpi-grid" aria-busy="true" aria-label="Cargando métricas">
                {Array.from({ length: TOTAL_KPIS }, (_, i) => (
                    <div key={i} className="card kpi"><span className="skeleton skeleton--kpi" /></div>
                ))}
            </div>
        );
    }

    const {
        porcentajeAvance,
        materiasAprobadas,
        totalMaterias,
        materiasPorEstado = {},
        promedioSinAplazos,
    } = dashboard;
    const avance = Math.min(Math.max(porcentajeAvance ?? 0, 0), 100);
    // Regularizadas o para rendir libre: el final es lo único que falta
    const finales = contar(materiasPorEstado, ['CURSADA_APROBADA', 'RENDIR_LIBRE']);

    return (
        <>
            <section className="kpi-grid" aria-label="Métricas de la carrera">
                <Kpi etiqueta="Avance" icono={TrendingUp} tono="menta" valor={formatearPorcentaje(avance)} unidad="%">
                    <BarraKpi valor={avance} />
                </Kpi>
                <Kpi etiqueta="Aprobadas" icono={CircleCheck} tono="celeste" valor={materiasAprobadas} unidad={`/ ${totalMaterias}`}>
                    <SegmentosEstado materiasPorEstado={materiasPorEstado} total={totalMaterias} />
                </Kpi>
                <Kpi etiqueta="Promedio" icono={Award} tono="lavanda" valor={formatearPromedio(promedioSinAplazos)}>
                    <ReglaNota promedio={promedioSinAplazos} />
                </Kpi>
                <Kpi etiqueta="Finales" icono={NotebookPen} tono="durazno" valor={finales}>
                    <BarraKpi valor={totalMaterias > 0 ? (finales / totalMaterias) * 100 : 0} />
                </Kpi>
            </section>

            {materias?.length > 0 && (
                <Card title="Por año" className="chart-card">
                    <YearProgressChart materias={materias} />
                </Card>
            )}
        </>
    );
};

export default StatsPanel;
