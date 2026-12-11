import { ESTADOS, ORDEN_ESTADOS } from '../constants/estados';
import { formatearPorcentaje, formatearPromedio } from './formato';

/**
 * Dibuja la tarjeta para historias (1080x1920) con canvas nativo, sin dependencias.
 * Los textos usan las tintas del sistema; el color solo identifica los estados.
 */
export const ANCHO = 1080;
export const ALTO = 1920;

const MARGEN = 96;
const CONTENIDO = ANCHO - MARGEN * 2;

const COLOR = {
    fondo: '#fafaf9',
    superficie: '#ffffff',
    borde: '#e7e5e4',
    pista: '#efeeec',
    texto: '#1c1917',
    secundario: '#57534e',
    tenue: '#736c66',
    acento: '#1f3b5c',
    sobreAcento: '#fafaf9',
};

const SANS = "'Inter', system-ui, sans-serif";
const MONO = "'JetBrains Mono', ui-monospace, monospace";

// Trazos del ícono GraduationCap de lucide (viewBox 24x24)
const ICONO_BIRRETE = [
    'M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z',
    'M22 10v6',
    'M6 12.5V16a6 3 0 0 0 12 0v-3.5',
];

/** Espera las fuentes web para que el canvas no dibuje con la tipografía de respaldo. */
export async function cargarFuentes() {
    if (!document.fonts?.load) return;
    await Promise.all([
        document.fonts.load(`600 40px ${SANS}`),
        document.fonts.load(`700 76px ${SANS}`),
        document.fonts.load(`500 40px ${SANS}`),
        document.fonts.load(`500 280px ${MONO}`),
    ]).catch(() => undefined);
}

/**
 * datos: { carrera, porcentajeAvance, materiasAprobadas, totalMaterias, materiasPorEstado,
 *          promedio (null para ocultarlo), sitio, fecha }
 */
export function dibujarTarjeta(canvas, datos) {
    canvas.width = ANCHO;
    canvas.height = ALTO;
    const ctx = canvas.getContext('2d');
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = COLOR.fondo;
    ctx.fillRect(0, 0, ANCHO, ALTO);

    dibujarMarca(ctx, MARGEN, MARGEN);

    let y = 360;
    texto(ctx, `MI AVANCE · ${datos.fecha.toUpperCase()}`, MARGEN, y, `600 30px ${SANS}`, COLOR.tenue, '0.12em');

    y += 92;
    const lineas = partirEnLineas(ctx, datos.carrera, `700 76px ${SANS}`, CONTENIDO, 3);
    lineas.forEach((linea, i) => texto(ctx, linea, MARGEN, y + i * 90, `700 76px ${SANS}`, COLOR.texto, '-0.02em'));
    y += (lineas.length - 1) * 90;

    // Porcentaje principal
    y += 310;
    const porcentaje = formatearPorcentaje(Math.min(Math.max(datos.porcentajeAvance ?? 0, 0), 100));
    ctx.font = `500 280px ${MONO}`;
    texto(ctx, porcentaje, MARGEN - 12, y, `500 280px ${MONO}`, COLOR.texto, '-0.06em');
    const anchoPorcentaje = medir(ctx, porcentaje, `500 280px ${MONO}`, '-0.06em');
    texto(ctx, '%', MARGEN + anchoPorcentaje + 4, y, `500 120px ${MONO}`, COLOR.secundario);

    // Barra de avance
    y += 64;
    rectanguloRedondeado(ctx, MARGEN, y, CONTENIDO, 24, 12, COLOR.pista);
    const avance = Math.min(Math.max(datos.porcentajeAvance ?? 0, 0), 100) / 100;
    if (avance > 0) rectanguloRedondeado(ctx, MARGEN, y, Math.max(CONTENIDO * avance, 24), 24, 12, COLOR.acento);

    y += 90;
    texto(ctx, `${datos.materiasAprobadas} de ${datos.totalMaterias} materias aprobadas`, MARGEN, y,
        `500 40px ${SANS}`, COLOR.secundario);

    // Métricas secundarias
    y += 110;
    linea(ctx, MARGEN, y, CONTENIDO);
    y += 92;
    const restantes = Math.max(datos.totalMaterias - datos.materiasAprobadas, 0);
    const metricas = [
        datos.promedio != null && { etiqueta: 'PROMEDIO', valor: formatearPromedio(datos.promedio) },
        { etiqueta: 'CURSANDO', valor: String(datos.materiasPorEstado?.CURSANDO ?? 0) },
        { etiqueta: 'RESTAN', valor: String(restantes) },
    ].filter(Boolean);
    const columna = CONTENIDO / metricas.length;
    metricas.forEach((m, i) => {
        const x = MARGEN + i * columna;
        texto(ctx, m.etiqueta, x, y, `600 28px ${SANS}`, COLOR.tenue, '0.1em');
        texto(ctx, m.valor, x, y + 108, `500 96px ${MONO}`, COLOR.texto, '-0.04em');
    });

    // Distribución por estado
    y += 210;
    dibujarDistribucion(ctx, MARGEN, y, datos.materiasPorEstado ?? {}, datos.totalMaterias);

    // Pie con la URL
    const pie = ALTO - MARGEN;
    linea(ctx, MARGEN, pie - 120, CONTENIDO);
    texto(ctx, 'Seguí tu carrera en', MARGEN, pie - 52, `500 30px ${SANS}`, COLOR.tenue);
    texto(ctx, datos.sitio, MARGEN, pie, `600 40px ${SANS}`, COLOR.acento);
}

function dibujarMarca(ctx, x, y) {
    rectanguloRedondeado(ctx, x, y, 72, 72, 16, COLOR.acento);
    ctx.save();
    ctx.translate(x + 15, y + 15);
    ctx.scale(42 / 24, 42 / 24);
    ctx.strokeStyle = COLOR.sobreAcento;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ICONO_BIRRETE.forEach((d) => ctx.stroke(new Path2D(d)));
    ctx.restore();
    texto(ctx, 'Sistema Académico', x + 96, y + 48, `600 36px ${SANS}`, COLOR.texto, '-0.01em');
}

function dibujarDistribucion(ctx, x, y, porEstado, total) {
    const alto = 32;
    const separacion = 6;
    const presentes = ORDEN_ESTADOS.filter((e) => (porEstado[e] ?? 0) > 0);
    const disponible = CONTENIDO - separacion * Math.max(presentes.length - 1, 0);
    let cursor = x;
    if (total > 0) {
        presentes.forEach((estado) => {
            const ancho = disponible * (porEstado[estado] / total);
            rectanguloRedondeado(ctx, cursor, y, ancho, alto, 6, ESTADOS[estado].color);
            cursor += ancho + separacion;
        });
    } else {
        rectanguloRedondeado(ctx, x, y, CONTENIDO, alto, 6, COLOR.pista);
    }

    // Leyenda en dos columnas: el color acompaña al nombre, nunca lo reemplaza
    const columna = CONTENIDO / 2;
    ORDEN_ESTADOS.forEach((estado, i) => {
        const lx = x + (i % 2) * columna;
        const ly = y + 100 + Math.floor(i / 2) * 64;
        rectanguloRedondeado(ctx, lx, ly - 26, 28, 28, 6, ESTADOS[estado].color);
        texto(ctx, ESTADOS[estado].label, lx + 48, ly, `500 34px ${SANS}`, COLOR.secundario);
        const cantidad = String(porEstado[estado] ?? 0);
        const ancho = medir(ctx, cantidad, `500 34px ${MONO}`);
        texto(ctx, cantidad, lx + columna - 48 - ancho, ly, `500 34px ${MONO}`, COLOR.texto);
    });
}

function texto(ctx, valor, x, y, fuente, color, espaciado = '0px') {
    ctx.font = fuente;
    ctx.fillStyle = color;
    if ('letterSpacing' in ctx) ctx.letterSpacing = espaciado;
    ctx.fillText(valor, x, y);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

function medir(ctx, valor, fuente, espaciado = '0px') {
    ctx.font = fuente;
    if ('letterSpacing' in ctx) ctx.letterSpacing = espaciado;
    const ancho = ctx.measureText(valor).width;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    return ancho;
}

function linea(ctx, x, y, ancho) {
    ctx.fillStyle = COLOR.borde;
    ctx.fillRect(x, y, ancho, 2);
}

function rectanguloRedondeado(ctx, x, y, ancho, alto, radio, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(x, y, ancho, alto, Math.min(radio, ancho / 2));
    } else {
        ctx.rect(x, y, ancho, alto);
    }
    ctx.fill();
}

/** Corta el texto en hasta `maximo` líneas; la última termina en "…" si no entra. */
function partirEnLineas(ctx, valor, fuente, ancho, maximo) {
    ctx.font = fuente;
    const palabras = (valor || 'Mi carrera').split(/\s+/);
    const lineas = [];
    let actual = '';
    for (const palabra of palabras) {
        const prueba = actual ? `${actual} ${palabra}` : palabra;
        if (ctx.measureText(prueba).width <= ancho || !actual) {
            actual = prueba;
        } else {
            lineas.push(actual);
            actual = palabra;
        }
    }
    if (actual) lineas.push(actual);
    if (lineas.length <= maximo) return lineas;

    const visibles = lineas.slice(0, maximo);
    let ultima = `${visibles[maximo - 1]} ${lineas.slice(maximo).join(' ')}`;
    while (ultima.length > 1 && ctx.measureText(`${ultima}…`).width > ancho) ultima = ultima.slice(0, -1);
    visibles[maximo - 1] = `${ultima.trimEnd()}…`;
    return visibles;
}
