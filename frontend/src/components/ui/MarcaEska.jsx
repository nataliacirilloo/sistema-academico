/**
 * Isotipo de Eska: tres barras escalonadas en tonos de esmeralda, de la más clara a la más
 * intensa, como las materias que se van aprobando. El último escalón lleva un nodo: la meta.
 */
const MarcaEska = ({ size = 20 }) => (
    <span className="brand__mark" aria-hidden="true">
        <svg width={size} height={size} viewBox="0 0 20 20" focusable="false">
            <rect className="brand__barra brand__barra--1" x="2.5" y="11" width="3.5" height="6.5" rx="1.75" />
            <rect className="brand__barra brand__barra--2" x="8.25" y="7.5" width="3.5" height="10" rx="1.75" />
            <rect className="brand__barra brand__barra--3" x="14" y="6" width="3.5" height="11.5" rx="1.75" />
            <circle className="brand__barra brand__barra--3" cx="15.75" cy="3" r="1.75" />
        </svg>
    </span>
);

export default MarcaEska;
