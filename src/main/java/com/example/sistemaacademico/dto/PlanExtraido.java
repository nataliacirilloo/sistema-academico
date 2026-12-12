package com.example.sistemaacademico.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;

/** Plan tal como lo devuelve la IA (Structured Outputs), antes de normalizarlo y validarlo. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record PlanExtraido(
        Boolean encontrado,
        String universidad,
        String sigla,
        String carrera,
        String plan,
        String titulo,
        Integer duracionAnios,
        String fuente,
        List<String> observaciones,
        List<MateriaExtraida> materias) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record MateriaExtraida(
            String codigo,
            String nombre,
            Integer anio,
            Integer cuatrimestre,
            List<String> correlativas) {
    }
}
