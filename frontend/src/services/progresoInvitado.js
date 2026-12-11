/**
 * Progreso del modo invitado en localStorage. Forma guardada:
 * { ultimoSlug, porSlug: { [slug]: { [codigo]: { estado, nota } } }, pendiente: { slug, progreso[] } | null }
 * `pendiente` es lo que se guarda en la cuenta en cuanto la persona inicia sesión.
 */
const CLAVE = 'invitado:v1';

function leer() {
    try {
        const valor = JSON.parse(localStorage.getItem(CLAVE));
        if (valor && typeof valor === 'object' && typeof valor.porSlug === 'object') return valor;
    } catch {
        // Datos corruptos o de otra versión: se empieza de cero
    }
    return { ultimoSlug: null, porSlug: {}, pendiente: null };
}

function escribir(datos) {
    try {
        localStorage.setItem(CLAVE, JSON.stringify(datos));
    } catch {
        // Modo privado o cuota llena: el progreso queda solo en memoria
    }
}

export function leerProgreso(slug) {
    return leer().porSlug[slug] ?? {};
}

export function guardarProgreso(slug, progreso) {
    const datos = leer();
    escribir({ ...datos, ultimoSlug: slug, porSlug: { ...datos.porSlug, [slug]: progreso } });
}

export function ultimoSlug() {
    return leer().ultimoSlug;
}

/** Deja el progreso listo para migrarse a la cuenta al iniciar sesión o registrarse. */
export function marcarParaGuardar(slug, progreso) {
    escribir({ ...leer(), pendiente: { slug, progreso } });
}

/** Al crear una cuenta se guarda lo último que se probó, aunque no haya usado el banner. */
export function marcarUltimoParaGuardar() {
    const datos = leer();
    if (datos.pendiente || !datos.ultimoSlug) return;
    const progreso = Object.entries(datos.porSlug[datos.ultimoSlug] ?? {})
        .map(([codigo, { estado, nota }]) => ({ codigo, estado, nota }));
    if (progreso.length > 0) marcarParaGuardar(datos.ultimoSlug, progreso);
}

export function progresoPendiente() {
    return leer().pendiente;
}

export function limpiarProgresoInvitado() {
    try {
        localStorage.removeItem(CLAVE);
    } catch {
        // Nada que limpiar
    }
}
