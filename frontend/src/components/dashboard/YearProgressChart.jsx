import { useMemo } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { GRUPOS_GRAFICO } from '../../constants/estados';
import { formatearAnio } from '../../utils/formato';

const ALTO_FILA = 36;
const COLOR_TEXTO_SECUNDARIO = '#4b5550';
const COLOR_SUPERFICIE = '#ffffff';
const COLOR_CURSOR = '#f1f4f3';

const GRUPO_DE_ESTADO = Object.fromEntries(
    GRUPOS_GRAFICO.flatMap((g) => g.estados.map((estado) => [estado, g.id])),
);

function agruparPorAnio(materias) {
    const porAnio = new Map();
    for (const { anio, estado } of materias) {
        if (!porAnio.has(anio)) {
            const fila = { anio, etiqueta: formatearAnio(anio), total: 0 };
            GRUPOS_GRAFICO.forEach((g) => { fila[g.id] = 0; });
            porAnio.set(anio, fila);
        }
        const fila = porAnio.get(anio);
        fila.total += 1;
        const grupo = GRUPO_DE_ESTADO[estado];
        if (grupo) fila[grupo] += 1;
    }
    return [...porAnio.values()].sort((a, b) => a.anio - b.anio);
}

const Muestra = ({ grupo }) => (
    <span
        className="chart-swatch"
        style={{ background: `linear-gradient(135deg, ${grupo.desde}, ${grupo.hasta})` }}
        aria-hidden="true"
    />
);

const TooltipAnio = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const fila = payload[0].payload;
    return (
        <div className="chart-tooltip">
            <p className="chart-tooltip__title">{fila.etiqueta}</p>
            <ul>
                {GRUPOS_GRAFICO.map((grupo) => (
                    <li key={grupo.id}>
                        <Muestra grupo={grupo} />
                        <span>{grupo.label}</span>
                        <span className="num">{fila[grupo.id]}</span>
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
    const totales = useMemo(
        () => Object.fromEntries(GRUPOS_GRAFICO.map((g) => [g.id, datos.reduce((suma, f) => suma + f[g.id], 0)])),
        [datos],
    );
    const resumen = datos.map((f) => `${f.etiqueta}: ${f.aprobadas} de ${f.total} aprobadas`).join('; ');

    return (
        <figure className="year-chart" aria-label={`Avance por año. ${resumen}.`}>
            <ul className="chart-legend">
                {GRUPOS_GRAFICO.map((grupo) => (
                    <li key={grupo.id}>
                        <Muestra grupo={grupo} />
                        {grupo.label}
                        <span className="chart-legend__cuenta num">{totales[grupo.id]}</span>
                    </li>
                ))}
            </ul>
            <div className="year-chart__plot">
                <ResponsiveContainer width="100%" height={datos.length * ALTO_FILA + 8}>
                    <BarChart data={datos} layout="vertical" margin={{ top: 4, right: 4, bottom: 4, left: 0 }} barCategoryGap="30%">
                        <defs>
                            {GRUPOS_GRAFICO.map((grupo) => (
                                <linearGradient key={grupo.id} id={`grad-${grupo.id}`} x1="0" y1="0" x2="1" y2="1">
                                    <stop offset="0%" stopColor={grupo.desde} />
                                    <stop offset="100%" stopColor={grupo.hasta} />
                                </linearGradient>
                            ))}
                        </defs>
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
                        {GRUPOS_GRAFICO.map((grupo) => (
                            <Bar
                                key={grupo.id}
                                dataKey={grupo.id}
                                name={grupo.label}
                                stackId="estados"
                                fill={`url(#grad-${grupo.id})`}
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
