package com.example.sistemaacademico.dto;

import java.util.List;

/** Plan de estudios precargado (resources/planes/*.json), público y de solo lectura. */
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
        List<MateriaPlanBase> materias) {

    public PlanBase {
        notas = notas == null ? List.of() : List.copyOf(notas);
        materias = materias == null ? List.of() : List.copyOf(materias);
    }

    /** Nombre con el que se guarda la carrera en la cuenta del usuario. */
    public String nombreCarrera() {
        return nombre + " (" + sigla + ")";
    }

    public PlanBaseResumen resumen() {
        return new PlanBaseResumen(slug, nombre, universidad, sigla, plan, titulo, duracionAnios, materias.size());
    }
}
