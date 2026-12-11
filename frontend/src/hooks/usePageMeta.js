import { useEffect } from 'react';

const TITULO_SITIO = 'Sistema Académico';

/** Título y descripción de la página para buscadores y para compartir el enlace. */
export function usePageMeta(titulo, descripcion) {
    useEffect(() => {
        document.title = titulo ? `${titulo} · ${TITULO_SITIO}` : TITULO_SITIO;
        if (descripcion) {
            let meta = document.querySelector('meta[name="description"]');
            if (!meta) {
                meta = document.createElement('meta');
                meta.name = 'description';
                document.head.appendChild(meta);
            }
            meta.content = descripcion;
        }
    }, [titulo, descripcion]);
}
