import { ESTADOS } from '../../constants/estados';

const EstadoBadge = ({ estado }) => {
    const meta = ESTADOS[estado];
    if (!meta) return null;
    const Icono = meta.icon;
    return (
        <span className={`badge ${meta.className}`}>
            <Icono size={14} aria-hidden="true" />
            {meta.label}
        </span>
    );
};

export default EstadoBadge;
