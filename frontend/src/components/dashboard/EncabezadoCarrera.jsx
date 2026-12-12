import ProgresoRadial from '../ui/ProgresoRadial';
import { formatearPorcentaje } from '../../utils/formato';

/**
 * Encabezado de la carrera activa: anillo con el avance general, título y resumen.
 * `children` son los controles de la derecha (selector de carrera, reiniciar…).
 */
const EncabezadoCarrera = ({ eyebrow, titulo, dashboard, children }) => {
    const total = dashboard?.totalMaterias ?? 0;
    const avance = dashboard?.porcentajeAvance ?? 0;

    return (
        <header className="encabezado-carrera">
            <div className="encabezado-carrera__principal">
                {total > 0 && (
                    <ProgresoRadial
                        valor={avance}
                        etiqueta={`${formatearPorcentaje(avance)} % de la carrera aprobada`}
                    />
                )}
                <div className="encabezado-carrera__textos">
                    {eyebrow && <p className="eyebrow">{eyebrow}</p>}
                    <h1>{titulo}</h1>
                    {total > 0 && (
                        <p className="encabezado-carrera__detalle num" aria-label={`${dashboard.materiasAprobadas} de ${total} aprobadas`}>
                            {dashboard.materiasAprobadas}/{total}
                        </p>
                    )}
                </div>
            </div>
            {children && <div className="encabezado-carrera__acciones">{children}</div>}
        </header>
    );
};

export default EncabezadoCarrera;
