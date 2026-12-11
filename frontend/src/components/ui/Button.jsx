import { LoaderCircle } from 'lucide-react';

const Button = ({
    children,
    type = 'button',
    variant = 'primary',
    size = 'md',
    icon: Icon,
    loading = false,
    fullWidth = false,
    disabled = false,
    className = '',
    ...rest
}) => {
    const clases = [
        'btn',
        `btn--${variant}`,
        size === 'sm' && 'btn--sm',
        fullWidth && 'btn--full',
        className,
    ].filter(Boolean).join(' ');

    return (
        <button type={type} className={clases} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
            {loading
                ? <LoaderCircle size={16} className="spin" aria-hidden="true" />
                : Icon && <Icon size={16} aria-hidden="true" />}
            {children}
        </button>
    );
};

export default Button;
