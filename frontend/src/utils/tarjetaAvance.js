import { formatearPorcentaje, formatearPromedio } from './formato';
import { NOMBRE_SITIO } from '../constants/sitio';

/**
 * Tarjeta para historias (1080x1920) dibujada con canvas nativo, sin dependencias: fondo blanco,
 * tarjeta con un hero apenas teñido de verde (anillo de avance y carrera) y la lista de aprobadas
 * en pills pastel. Las medidas equivalen a una tarjeta de 360px a escala 3.
 */
export const ANCHO = 1080;
export const ALTO = 1920;

/** Cuántas aprobadas entran en la lista; el resto se resume en "+N más". */
export const MAXIMO_LISTA = 8;

const MARGEN = 66;
const TARJETA = { x: MARGEN, ancho: ANCHO - MARGEN * 2, radio: 84 };
const PADDING = 48;
const INTERIOR = TARJETA.ancho - PADDING * 2;
const X = TARJETA.x + PADDING;

const HERO = { padding: 54, radio: 60, pildora: 84, separacion: 44, anillo: 270 };
const FILA = { alto: 84, separacion: 14, radio: 36 };
const ALTO_MARCA = 168; // espacio debajo de la tarjeta para la píldora de la marca

const COLOR = {
    texto: '#1a1f1c',
    secundario: '#4b5550',
    tenue: '#676e69',
    blanco: '#ffffff',
    acento: '#1f8266', // texto blanco encima: 4,7:1
    borde: '#e4ebe7',
    // Tinte casi imperceptible del bloque de arriba
    heroDesde: '#f5fbf8',
    heroHasta: '#eef8f3',
    pistaAnillo: '#e1f2ea',
    porcentaje: ['#258e6f', '#144d3c'],
    anillo: ['#2ec492', '#1f8266'],
    marca: ['#9ad5be', '#4faf8b', '#258e6f'],
};

// Pills de las materias: fondo, check relleno y texto del badge de año (≥ 6:1 sobre blanco)
const PASTELES = [
    { fondo: '#e6f7f0', check: '#2ec492', texto: '#1b6649' },
    { fondo: '#efeaff', check: '#9b7ede', texto: '#5a3fae' },
    { fondo: '#e6f3fe', check: '#5bb5f5', texto: '#1d5a8c' },
    { fondo: '#fdf0e8', check: '#f59e7e', texto: '#8a3e20' },
    { fondo: '#fceaf2', check: '#f48fb1', texto: '#8a2c52' },
];

const SANS = "'Inter', system-ui, sans-serif";
const MONO = "'JetBrains Mono', ui-monospace, monospace";

// Mismo isotipo que MarcaEska.jsx (viewBox de 20 × 20)
const BARRAS_MARCA = [
    { x: 2.5, y: 11, alto: 6.5 },
    { x: 8.25, y: 7.5, alto: 10 },
    { x: 14, y: 6, alto: 11.5 },
];
const NODO_MARCA = { x: 15.75, y: 3, radio: 1.75 };

/** Espera las fuentes web para que el canvas no dibuje con la tipografía de respaldo. */
export async function cargarFuentes() {
    if (!document.fonts?.load) return;
    await Promise.all([
        document.fonts.load(`600 26px ${SANS}`),
        document.fonts.load(`700 26px ${SANS}`),
        document.fonts.load(`800 66px ${SANS}`),
        document.fonts.load(`700 54px ${SANS}`),
        document.fonts.load(`600 32px ${MONO}`),
    ]).catch(() => undefined);
}

/**
 * datos: { carrera, periodo, aprobadas: [{ nombre, anio, nota (null para ocultarla) }],
 *          porcentajeAvance, materiasAprobadas, totalMaterias, promedio (null para ocultarlo), fecha }
 */
export function dibujarTarjeta(canvas, datos) {
    canvas.width = ANCHO;
    canvas.height = ALTO;
    const ctx = canvas.getContext('2d');
    ctx.textBaseline = 'alphabetic';

    dibujarFondo(ctx);

    // Medidas previas: la tarjeta toma el alto de su contenido y queda centrada con la marca
    const anchoNombre = INTERIOR - HERO.padding * 2 - HERO.anillo - 44;
    const carrera = ajustarCarrera(ctx, datos.carrera, anchoNombre);
    const altoHero = HERO.padding * 2 + HERO.pildora + HERO.separacion + HERO.anillo;
    const filas = Math.max(Math.min(datos.aprobadas.length, MAXIMO_LISTA), 1);
    const altoLista = filas * FILA.alto + (filas - 1) * FILA.separacion;
    const altoTarjeta = PADDING * 2 + altoHero + 56 + 64 + 30 + altoLista;
    const yTarjeta = Math.max((ALTO - altoTarjeta - ALTO_MARCA) / 2, 60);

    dibujarCristal(ctx, yTarjeta, altoTarjeta);

    let y = yTarjeta + PADDING;
    dibujarHero(ctx, y, altoHero, carrera, datos);
    y += altoHero + 56;

    // Encabezado de la sección: badge con la cantidad y el período
    const badge = `${datos.aprobadas.length} ${datos.aprobadas.length === 1 ? 'APROBADA' : 'APROBADAS'}`;
    const anchoBadge = pastilla(ctx, badge, X, y, `700 26px ${SANS}`, COLOR.acento, COLOR.blanco, '0.08em', 64);
    if (datos.periodo) {
        texto(ctx, datos.periodo, X + anchoBadge + 22, y + 43, `600 30px ${SANS}`, COLOR.secundario);
    }
    y += 64 + 30;

    dibujarLista(ctx, datos.aprobadas, y);
    dibujarMarcaAlPie(ctx, yTarjeta + altoTarjeta + 56);
}

function dibujarFondo(ctx) {
    ctx.fillStyle = COLOR.blanco;
    ctx.fillRect(0, 0, ANCHO, ALTO);
}

/** Tarjeta blanca con borde fino y sombra suave, para separarse del fondo blanco. */
function dibujarCristal(ctx, y, alto) {
    ctx.save();
    ctx.shadowColor = 'rgba(20, 60, 45, 0.08)';
    ctx.shadowBlur = 60;
    ctx.shadowOffsetY = 18;
    rectanguloRedondeado(ctx, TARJETA.x, y, TARJETA.ancho, alto, TARJETA.radio, COLOR.blanco);
    ctx.restore();

    ctx.lineWidth = 3;
    ctx.strokeStyle = COLOR.borde;
    ctx.beginPath();
    ctx.roundRect?.(TARJETA.x, y, TARJETA.ancho, alto, TARJETA.radio);
    ctx.stroke();
}

/** Bloque hero: píldora con el período, anillo de avance y nombre de la carrera. */
function dibujarHero(ctx, y, alto, carrera, datos) {
    const { lineas: lineasCarrera, tamano } = carrera;
    const interlineado = Math.round(tamano * 1.18);
    const tinte = ctx.createLinearGradient(X, y, X + INTERIOR, y + alto);
    tinte.addColorStop(0, COLOR.heroDesde);
    tinte.addColorStop(1, COLOR.heroHasta);
    rectanguloRedondeado(ctx, X, y, INTERIOR, alto, HERO.radio, tinte);

    const x = X + HERO.padding;
    let cursor = y + HERO.padding;
    pastilla(ctx, `MI AVANCE · ${datos.fecha.toUpperCase()}`, x, cursor, `700 32px ${SANS}`,
        'rgba(255, 255, 255, 0.9)', '#1b6649', '0.08em', HERO.pildora);
    cursor += HERO.pildora + HERO.separacion;

    dibujarAnillo(ctx, x + HERO.anillo / 2, cursor + HERO.anillo / 2, HERO.anillo, datos);

    // Nombre (y promedio opcional) centrados verticalmente respecto del anillo
    const xTexto = x + HERO.anillo + 44;
    const conPromedio = datos.promedio != null;
    const altoBloque = (lineasCarrera.length - 1) * interlineado + (conPromedio ? 70 : 0);
    let base = cursor + HERO.anillo / 2 - altoBloque / 2 + 18;
    lineasCarrera.forEach((l, i) => texto(ctx, l, xTexto, base + i * interlineado, `700 ${tamano}px ${SANS}`, COLOR.texto, '-0.02em'));
    if (conPromedio) {
        base += (lineasCarrera.length - 1) * interlineado + 70;
        const etiqueta = 'PROMEDIO';
        texto(ctx, etiqueta, xTexto, base, `700 24px ${SANS}`, COLOR.tenue, '0.1em');
        texto(ctx, formatearPromedio(datos.promedio), xTexto + medir(ctx, etiqueta, `700 24px ${SANS}`, '0.1em') + 16,
            base + 2, `700 40px ${SANS}`, '#1b6649', '-0.01em');
    }
}

/** Nombre de la carrera en hasta 3 líneas: achica la letra antes de recortar con "…". */
function ajustarCarrera(ctx, nombre, ancho) {
    for (const tamano of [54, 48, 44]) {
        const lineas = partirEnLineas(ctx, nombre, `700 ${tamano}px ${SANS}`, ancho, 3);
        if (!lineas[lineas.length - 1].endsWith('…')) return { lineas, tamano };
    }
    return { lineas: partirEnLineas(ctx, nombre, `700 40px ${SANS}`, ancho, 3), tamano: 40 };
}

/** Anillo de avance con el porcentaje y aprobadas/total en el centro, como en el panel. */
function dibujarAnillo(ctx, cx, cy, diametro, datos) {
    const grosor = 30;
    const radio = (diametro - grosor) / 2;
    const avance = Math.min(Math.max(datos.porcentajeAvance ?? 0, 0), 100);

    ctx.lineWidth = grosor;
    ctx.lineCap = 'round';
    ctx.strokeStyle = COLOR.pistaAnillo;
    ctx.beginPath();
    ctx.arc(cx, cy, radio, 0, Math.PI * 2);
    ctx.stroke();
    if (avance > 0) {
        const degrade = ctx.createLinearGradient(cx - radio, cy - radio, cx + radio, cy + radio);
        degrade.addColorStop(0, COLOR.anillo[0]);
        degrade.addColorStop(1, COLOR.anillo[1]);
        ctx.strokeStyle = degrade;
        ctx.beginPath();
        ctx.arc(cx, cy, radio, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * avance) / 100);
        ctx.stroke();
    }

    const porcentaje = formatearPorcentaje(avance);
    const fuente = `800 66px ${SANS}`;
    const fuenteUnidad = `800 34px ${SANS}`;
    const anchoNumero = medir(ctx, porcentaje, fuente, '-0.03em');
    const ancho = anchoNumero + 4 + medir(ctx, '%', fuenteUnidad);
    const relleno = ctx.createLinearGradient(cx - ancho / 2, cy - 50, cx + ancho / 2, cy + 10);
    relleno.addColorStop(0, COLOR.porcentaje[0]);
    relleno.addColorStop(1, COLOR.porcentaje[1]);
    texto(ctx, porcentaje, cx - ancho / 2, cy + 10, fuente, relleno, '-0.03em');
    texto(ctx, '%', cx - ancho / 2 + anchoNumero + 4, cy + 10, fuenteUnidad, relleno);

    const detalle = `${datos.materiasAprobadas}/${datos.totalMaterias}`;
    const fuenteDetalle = `600 30px ${MONO}`;
    texto(ctx, detalle, cx - medir(ctx, detalle, fuenteDetalle) / 2, cy + 56, fuenteDetalle, COLOR.secundario);
}

function dibujarLista(ctx, aprobadas, desde) {
    if (aprobadas.length === 0) {
        rectanguloRedondeado(ctx, X, desde, INTERIOR, FILA.alto, FILA.radio, PASTELES[0].fondo);
        texto(ctx, 'Sin materias para mostrar.', X + 34, desde + 54, `500 32px ${SANS}`, COLOR.secundario);
        return;
    }
    const sobran = aprobadas.length > MAXIMO_LISTA ? aprobadas.length - (MAXIMO_LISTA - 1) : 0;
    const visibles = sobran > 0 ? aprobadas.slice(0, MAXIMO_LISTA - 1) : aprobadas;
    const fuente = `600 32px ${SANS}`;

    visibles.forEach(({ nombre, anio, nota }, i) => {
        const pastel = PASTELES[i % PASTELES.length];
        const y = desde + i * (FILA.alto + FILA.separacion);
        const base = y + FILA.alto / 2 + 11;
        rectanguloRedondeado(ctx, X, y, INTERIOR, FILA.alto, FILA.radio, pastel.fondo);
        dibujarCheck(ctx, X + 50, y + FILA.alto / 2, pastel.check);

        // Badge de año (blanco con el texto del tono) y nota opcional, alineados a la derecha
        let derecha = X + INTERIOR - 22;
        const valorAnio = `${anio}°`;
        const anchoAnio = medir(ctx, valorAnio, `700 26px ${SANS}`) + 32;
        rectanguloRedondeado(ctx, derecha - anchoAnio, y + 20, anchoAnio, 44, 22, COLOR.blanco);
        texto(ctx, valorAnio, derecha - anchoAnio + 16, y + 51, `700 26px ${SANS}`, pastel.texto);
        derecha -= anchoAnio + 20;
        if (nota != null) {
            const anchoNota = medir(ctx, String(nota), `600 32px ${MONO}`);
            texto(ctx, String(nota), derecha - anchoNota, base, `600 32px ${MONO}`, pastel.texto);
            derecha -= anchoNota + 22;
        }

        const [recortado] = partirEnLineas(ctx, nombre, fuente, derecha - (X + 92), 1);
        texto(ctx, recortado, X + 92, base, fuente, COLOR.texto);
    });

    if (sobran > 0) {
        const y = desde + visibles.length * (FILA.alto + FILA.separacion);
        rectanguloRedondeado(ctx, X, y, INTERIOR, FILA.alto, FILA.radio, 'rgba(255, 255, 255, 0.7)');
        texto(ctx, `+${sobran} más`, X + 34, y + FILA.alto / 2 + 11, `700 32px ${SANS}`, COLOR.acento);
    }
}

/** Círculo relleno del color de la fila con un check blanco. */
function dibujarCheck(ctx, cx, cy, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLOR.blanco;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy + 1);
    ctx.lineTo(cx - 3, cy + 8);
    ctx.lineTo(cx + 10, cy - 7);
    ctx.stroke();
}

/** Píldora blanca centrada con el isotipo y el nombre: sin URL ni host. */
function dibujarMarcaAlPie(ctx, y) {
    const lado = 52;
    const fuente = `700 40px ${SANS}`;
    const anchoNombre = medir(ctx, NOMBRE_SITIO, fuente, '-0.02em');
    const ancho = 30 + lado + 16 + anchoNombre + 36;
    const alto = 84;
    const x = (ANCHO - ancho) / 2;

    ctx.save();
    ctx.shadowColor = 'rgba(20, 60, 45, 0.06)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 12;
    rectanguloRedondeado(ctx, x, y, ancho, alto, alto / 2, COLOR.blanco);
    ctx.restore();
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLOR.borde;
    ctx.beginPath();
    ctx.roundRect?.(x, y, ancho, alto, alto / 2);
    ctx.stroke();

    const escala = lado / 20;
    const origen = { x: x + 30, y: y + (alto - lado) / 2 };
    BARRAS_MARCA.forEach((barra, i) => {
        rectanguloRedondeado(ctx, origen.x + barra.x * escala, origen.y + barra.y * escala, 3.5 * escala,
            barra.alto * escala, 1.75 * escala, COLOR.marca[i]);
    });
    ctx.fillStyle = COLOR.marca[2];
    ctx.beginPath();
    ctx.arc(origen.x + NODO_MARCA.x * escala, origen.y + NODO_MARCA.y * escala, NODO_MARCA.radio * escala, 0, Math.PI * 2);
    ctx.fill();
    texto(ctx, NOMBRE_SITIO, origen.x + lado + 16, y + 56, fuente, COLOR.texto, '-0.02em');
}

/** Píldora con texto centrado en su alto; `y` es el borde superior. Devuelve el ancho. */
function pastilla(ctx, valor, x, y, fuente, fondo, color, espaciado, alto) {
    const relleno = alto * 0.45;
    const ancho = medir(ctx, valor, fuente, espaciado) + relleno * 2;
    rectanguloRedondeado(ctx, x, y, ancho, alto, alto / 2, fondo);
    ctx.font = fuente;
    const metrica = ctx.measureText(valor);
    const base = y + alto / 2 + (metrica.actualBoundingBoxAscent - metrica.actualBoundingBoxDescent) / 2;
    texto(ctx, valor, x + relleno, base, fuente, color, espaciado);
    return ancho;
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

function rectanguloRedondeado(ctx, x, y, ancho, alto, radio, relleno) {
    ctx.fillStyle = relleno;
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(x, y, ancho, alto, Math.min(radio, ancho / 2, alto / 2));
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
    if (lineas.length <= maximo && lineas.every((l) => ctx.measureText(l).width <= ancho)) return lineas;

    const visibles = lineas.slice(0, maximo);
    let ultima = lineas.slice(maximo - 1).join(' ');
    while (ultima.length > 1 && ctx.measureText(`${ultima}…`).width > ancho) ultima = ultima.slice(0, -1);
    visibles[maximo - 1] = `${ultima.trimEnd()}…`;
    return visibles;
}
