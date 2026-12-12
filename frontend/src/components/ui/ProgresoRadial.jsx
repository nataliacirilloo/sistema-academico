import { formatearPorcentaje } from '../../utils/formato';

/** Anillo de progreso con el porcentaje en el centro. `valor` va de 0 a 100. */
const ProgresoRadial = ({ valor, tamano = 76, grosor = 7, etiqueta }) => {
    const acotado = Math.min(Math.max(valor ?? 0, 0), 100);
    const centro = tamano / 2;
    const radio = (tamano - grosor) / 2;
    const circunferencia = 2 * Math.PI * radio;

    return (
        <div
            className="progreso-radial"
            style={{ width: tamano, height: tamano }}
            role="img"
            aria-label={etiqueta ?? `${formatearPorcentaje(acotado)} % completado`}
        >
            <svg width={tamano} height={tamano} viewBox={`0 0 ${tamano} ${tamano}`} aria-hidden="true" focusable="false">
                <circle className="progreso-radial__pista" cx={centro} cy={centro} r={radio} strokeWidth={grosor} />
                {acotado > 0 && (
                    <circle
                        className="progreso-radial__valor"
                        cx={centro}
                        cy={centro}
                        r={radio}
                        strokeWidth={grosor}
                        strokeDasharray={circunferencia}
                        strokeDashoffset={circunferencia * (1 - acotado / 100)}
                        transform={`rotate(-90 ${centro} ${centro})`}
                    />
                )}
            </svg>
            <span className="progreso-radial__texto num" aria-hidden="true">
                {formatearPorcentaje(acotado)}<span className="progreso-radial__unidad">%</span>
            </span>
        </div>
    );
};

export default ProgresoRadial;
