package com.example.sistemaacademico.dto;

import java.util.List;

/**
 * Plan de estudios del catálogo compartido, público y de solo lectura. Los curados viven en
 * resources/planes/*.json; los generados con IA, en la tabla plan_catalogo.
 */
public record PlanBase(
        String slug,
        String nombre,
        String universidad,
        String sigla,
        String plan,
        String titulo,
        String tituloIntermedio,
        int duracionAnios,
        String descripcion,
        String fuente,
        List<String> notas,
        List<MateriaPlanBase> materias,
        String origen) {

    /** Plan revisado a mano a partir de la fuente oficial. */
    public static final String ORIGEN_CURADO = "CURADO";
    /** Plan extraído automáticamente: puede tener errores y se muestra con un aviso. */
    public static final String ORIGEN_IA = "IA";

    public PlanBase {
        notas = notas == null ? List.of() : List.copyOf(notas);
        materias = materias == null ? List.of() : List.copyOf(materias);
        origen = origen == null ? ORIGEN_CURADO : origen;
    }

    /** Nombre con el que se guarda la carrera en la cuenta del usuario. */
    public String nombreCarrera() {
        return nombre + " (" + sigla + ")";
    }

    public PlanBaseResumen resumen() {
        return new PlanBaseResumen(slug, nombre, universidad, sigla, plan, titulo, duracionAnios,
                materias.size(), origen);
    }

    public PlanBase conSlug(String nuevoSlug) {
        return new PlanBase(nuevoSlug, nombre, universidad, sigla, plan, titulo, tituloIntermedio,
                duracionAnios, descripcion, fuente, notas, materias, origen);
    }
}
