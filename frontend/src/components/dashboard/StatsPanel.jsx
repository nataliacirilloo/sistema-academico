import Card from '../ui/Card';
import YearProgressChart from './YearProgressChart';
import { ESTADOS, ORDEN_ESTADOS } from '../../constants/estados';
import { formatearPorcentaje, formatearPromedio } from '../../utils/formato';

const StatsPanel = ({ dashboard, materias, loading }) => {
    if (loading || !dashboard) {
        return (
            <div className="stats-grid" aria-busy="true" aria-label="Cargando métricas">
                <div className="card stat-hero"><span className="skeleton skeleton--hero" /></div>
                <div className="card stat-promedios"><span className="skeleton skeleton--block" /></div>
                <div className="card stat-estados"><span className="skeleton skeleton--block" /></div>
            </div>
        );
    }

    const {
        porcentajeAvance,
        materiasAprobadas,
        totalMaterias,
        materiasPorEstado = {},
        promedioSinAplazos,
        promedioConAplazos,
        cantidadAplazos,
        notaMinimaAprobacion,
    } = dashboard;
    const avance = Math.min(Math.max(porcentajeAvance ?? 0, 0), 100);

    return (
        <>
            <div className="stats-grid">
                <Card as="section" className="stat-hero" aria-labelledby="avance-titulo">
                    <p id="avance-titulo" className="eyebrow">Avance de la carrera</p>
                    <p className="stat-hero__value num">
                        {formatearPorcentaje(avance)}<span className="stat-hero__unit">%</span>
                    </p>
                    <div
                        className="progress"
                        role="progressbar"
                        aria-valuenow={avance}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label="Porcentaje de materias aprobadas"
                    >
                        <span className="progress__fill" style={{ width: `${avance}%` }} />
                    </div>
                    <p className="stat-hero__caption">
                        <span className="num">{materiasAprobadas}</span> de <span className="num">{totalMaterias}</span> materias aprobadas
                    </p>
                </Card>

                <Card as="section" className="stat-promedios" aria-label="Promedios">
                    <div className="stat-promedio">
                        <p className="eyebrow">Promedio</p>
                        <p className="stat-promedio__value num">{formatearPromedio(promedioSinAplazos)}</p>
                        <p className="stat-promedio__caption">Sin aplazos</p>
                    </div>
                    <div className="stat-promedio">
                        <p className="eyebrow">Con aplazos</p>
                        <p className="stat-promedio__value num">{formatearPromedio(promedioConAplazos)}</p>
                        <p className="stat-promedio__caption" title={`Una nota menor a ${notaMinimaAprobacion} cuenta como aplazo`}>
                            <span className="num">{cantidadAplazos}</span> aplazo{cantidadAplazos === 1 ? '' : 's'}
                        </p>
                    </div>
                </Card>

                <Card as="section" className="stat-estados" aria-label="Materias por estado">
                    <ul className="estado-tiles">
                        {ORDEN_ESTADOS.map((estado) => {
                            const { label, icon: Icono, className } = ESTADOS[estado];
                            return (
                                <li key={estado} className="estado-tile">
                                    <span className={`estado-tile__icon ${className}`}>
                                        <Icono size={16} aria-hidden="true" />
                                    </span>
                                    <span className="estado-tile__label">{label}</span>
                                    <span className="estado-tile__count num">{materiasPorEstado[estado] ?? 0}</span>
                                </li>
                            );
                        })}
                    </ul>
                </Card>
            </div>

            {materias?.length > 0 && (
                <Card title="Avance por año" subtitle="Cantidad de materias en cada estado, por año del plan." className="chart-card">
                    <YearProgressChart materias={materias} />
                </Card>
            )}
        </>
    );
};

export default StatsPanel;
