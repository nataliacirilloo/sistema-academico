import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react';

const ICONOS = {
    info: Info,
    warning: TriangleAlert,
    error: CircleAlert,
    success: CircleCheck,
};

const Banner = ({ tone = 'info', title, children, onDismiss, className = '' }) => {
    const Icono = ICONOS[tone];
    return (
        <div className={`banner banner--${tone} ${className}`.trim()} role={tone === 'error' ? 'alert' : 'status'}>
            <Icono size={18} aria-hidden="true" />
            <div className="banner__body">
                {title && <p className="banner__title">{title}</p>}
                {children}
            </div>
            {onDismiss && (
                <button type="button" className="btn btn--ghost btn--sm banner__close" onClick={onDismiss} aria-label="Cerrar">
                    <X size={16} aria-hidden="true" />
                </button>
            )}
        </div>
    );
};

export default Banner;
