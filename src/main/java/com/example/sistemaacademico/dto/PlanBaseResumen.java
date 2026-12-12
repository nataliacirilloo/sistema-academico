package com.example.sistemaacademico.dto;

public record PlanBaseResumen(
        String slug,
        String nombre,
        String universidad,
        String sigla,
        String plan,
        String titulo,
        int duracionAnios,
        int cantidadMaterias,
        String origen) {
}
