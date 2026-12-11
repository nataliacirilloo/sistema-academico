import { useMemo } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ESTADOS, ORDEN_ESTADOS } from '../../constants/estados';
import { formatearAnio } from '../../utils/formato';

const ALTO_FILA = 36;
const COLOR_TEXTO_SECUNDARIO = '#57534e';
const COLOR_SUPERFICIE = '#ffffff';
const COLOR_CURSOR = '#f5f5f4';

function agruparPorAnio(materias) {
    const porAnio = new Map();
    for (const { anio, estado } of materias) {
        if (!porAnio.has(anio)) {
            porAnio.set(anio, { anio, etiqueta: formatearAnio(anio), total: 0, APROBADA: 0, CURSANDO: 0, PENDIENTE: 0, BLOQUEADA: 0 });
        }
        const fila = porAnio.get(anio);
        fila.total += 1;
        if (estado in fila) fila[estado] += 1;
    }
    return [...porAnio.values()].sort((a, b) => a.anio - b.anio);
}

const TooltipAnio = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const fila = payload[0].payload;
    return (
        <div className="chart-tooltip">
            <p className="chart-tooltip__title">{fila.etiqueta}</p>
            <ul>
                {ORDEN_ESTADOS.map((estado) => (
                    <li key={estado}>
                        <span className={`chart-swatch chart-swatch--${estado.toLowerCase()}`} aria-hidden="true" />
                        <span>{ESTADOS[estado].label}</span>
                        <span className="num">{fila[estado]}</span>
                    </li>
                ))}
            </ul>
            <p className="chart-tooltip__total">
                Total <span className="num">{fila.total}</span>
            </p>
        </div>
    );
};

const YearProgressChart = ({ materias }) => {
    const datos = useMemo(() => agruparPorAnio(materias), [materias]);
    const resumen = datos
        .map((f) => `${f.etiqueta}: ${f.APROBADA} de ${f.total} aprobadas`)
        .join('; ');

    return (
        <figure className="year-chart" aria-label={`Avance por año. ${resumen}.`}>
            <ul className="chart-legend">
                {ORDEN_ESTADOS.map((estado) => (
                    <li key={estado}>
                        <span className={`chart-swatch chart-swatch--${estado.toLowerCase()}`} aria-hidden="true" />
                        {ESTADOS[estado].label}
                    </li>
                ))}
            </ul>
            <div className="year-chart__plot">
                <ResponsiveContainer width="100%" height={datos.length * ALTO_FILA + 8}>
                    <BarChart data={datos} layout="vertical" margin={{ top: 4, right: 4, bottom: 4, left: 0 }} barCategoryGap="30%">
                        <XAxis type="number" hide allowDecimals={false} domain={[0, 'dataMax']} />
                        <YAxis
                            type="category"
                            dataKey="etiqueta"
                            width={64}
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: COLOR_TEXTO_SECUNDARIO, fontSize: 12 }}
                        />
                        <Tooltip cursor={{ fill: COLOR_CURSOR }} content={<TooltipAnio />} isAnimationActive={false} />
                        {ORDEN_ESTADOS.map((estado) => (
                            <Bar
                                key={estado}
                                dataKey={estado}
                                name={ESTADOS[estado].label}
                                stackId="estados"
                                fill={ESTADOS[estado].color}
                                stroke={COLOR_SUPERFICIE}
                                strokeWidth={2}
                                maxBarSize={18}
                                isAnimationActive={false}
                            />
                        ))}
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </figure>
    );
};

export default YearProgressChart;
