import { useId } from 'react';

/** Isotipo de Gemini (estrella de cuatro puntas en degradé) para señalar las funciones que lo usan. */
const LogoGemini = ({ size = 18, conNombre = false, className = '' }) => {
    const id = useId();
    return (
        <span className={`logo-gemini ${className}`}>
            <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <defs>
                    <linearGradient id={id} x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
                        <stop offset="0" stopColor="#4285f4" />
                        <stop offset="0.55" stopColor="#9b72cb" />
                        <stop offset="1" stopColor="#d96570" />
                    </linearGradient>
                </defs>
                <path
                    fill={`url(#${id})`}
                    d="M12 0C12 6.63 17.37 12 24 12C17.37 12 12 17.37 12 24C12 17.37 6.63 12 0 12C6.63 12 12 6.63 12 0Z"
                />
            </svg>
            {conNombre ? <span className="logo-gemini__nombre">Gemini</span> : <span className="visually-hidden">Gemini</span>}
        </span>
    );
};

export default LogoGemini;
