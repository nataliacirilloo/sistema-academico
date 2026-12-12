package com.example.sistemaacademico.util;

import java.text.Normalizer;
import java.util.Locale;

/** Normalización de texto para comparar nombres de carreras y armar slugs. */
public final class Textos {

    private Textos() {
    }

    /** Minúsculas, sin tildes ni signos y con espacios simples: "Ingeniería  en Sistemas" → "ingenieria en sistemas". */
    public static String normalizar(String texto) {
        if (texto == null) {
            return "";
        }
        String sinTildes = Normalizer.normalize(texto, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return sinTildes.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", " ").trim();
    }

    /** Clave de caché de una búsqueda: universidad y carrera normalizadas. */
    public static String claveBusqueda(String universidad, String carrera) {
        return normalizar(universidad) + "|" + normalizar(carrera);
    }

    public static String slug(String texto, int largoMaximo) {
        String slug = normalizar(texto).replace(' ', '-');
        if (slug.length() > largoMaximo) {
            slug = slug.substring(0, largoMaximo).replaceAll("-+$", "");
        }
        return slug.isEmpty() ? "plan" : slug;
    }

    /** Recorta espacios repetidos y extremos; null si queda vacío. */
    public static String limpiar(String texto) {
        if (texto == null) {
            return null;
        }
        String limpio = texto.replaceAll("\\s+", " ").trim();
        return limpio.isEmpty() ? null : limpio;
    }

    public static String recortar(String texto, int largoMaximo) {
        return texto == null || texto.length() <= largoMaximo ? texto : texto.substring(0, largoMaximo).trim();
    }
}
