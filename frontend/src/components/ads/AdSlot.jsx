import { useEffect } from 'react';
import { AUSPICIANTES } from '../../config/auspiciantes';
import './AdSlot.css';

const ADS_ACTIVOS = import.meta.env.VITE_ENABLE_ADS === 'true';
const PROVEEDOR = import.meta.env.VITE_ADS_PROVIDER || 'auspiciantes';
const ADSENSE_CLIENT = import.meta.env.VITE_ADSENSE_CLIENT || '';
const ADSENSE_SCRIPT_ID = 'adsense-script';

/**
 * Espacio publicitario con altura reservada desde el primer render, así que cuando el
 * anuncio carga no mueve el contenido (CLS = 0). Con VITE_ENABLE_ADS distinto de "true"
 * no se renderiza nada ni se carga ningún script.
 *
 * slot: identificador de la ubicación (por ejemplo "sidebar" o "landing").
 * variant: banner (horizontal), rectangle (300x250) o sidebar (columna lateral en desktop).
 */
const AdSlot = ({ slot, variant = 'banner', className = '' }) => {
    if (!ADS_ACTIVOS) return null;

    return (
        <aside className={`ad-slot ad-slot--${variant} ${className}`.trim()} aria-label="Espacio patrocinado">
            <span className="ad-slot__label">Espacio patrocinado</span>
            <div className="ad-slot__content">
                {PROVEEDOR === 'adsense' && ADSENSE_CLIENT
                    ? <AdsenseUnit slot={slot} />
                    : <Auspiciante slot={slot} />}
            </div>
        </aside>
    );
};

const AdsenseUnit = ({ slot }) => {
    const adSlotId = import.meta.env[`VITE_ADSENSE_SLOT_${slot.toUpperCase()}`] || '';

    useEffect(() => {
        if (!document.getElementById(ADSENSE_SCRIPT_ID)) {
            const script = document.createElement('script');
            script.id = ADSENSE_SCRIPT_ID;
            script.async = true;
            script.crossOrigin = 'anonymous';
            script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
            document.head.appendChild(script);
        }
        try {
            (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch {
            // Bloqueador de anuncios o script sin cargar: el espacio queda reservado y vacío
        }
    }, []);

    return (
        <ins
            className="adsbygoogle ad-slot__adsense"
            data-ad-client={ADSENSE_CLIENT}
            data-ad-slot={adSlotId}
            data-ad-format="auto"
            data-full-width-responsive="true"
        />
    );
};

const Auspiciante = ({ slot }) => {
    const auspiciante = AUSPICIANTES.find((a) => a.slots.includes(slot)) ?? AUSPICIANTES.find((a) => a.slots.includes('*'));
    if (!auspiciante) {
        return <p className="ad-slot__vacio">Este espacio está disponible para auspiciantes.</p>;
    }
    return (
        <a className="ad-slot__auspiciante" href={auspiciante.url} target="_blank" rel="sponsored noopener noreferrer">
            {auspiciante.imagen && (
                <img src={auspiciante.imagen} alt="" width={auspiciante.ancho} height={auspiciante.alto} loading="lazy" />
            )}
            <span>
                <strong>{auspiciante.nombre}</strong>
                {auspiciante.texto && <span>{auspiciante.texto}</span>}
            </span>
        </a>
    );
};

export default AdSlot;
