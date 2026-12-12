package com.example.sistemaacademico.dto;

import java.util.List;

/** Materia de un plan precargado. Cuatrimestre 0 = anual. */
public record MateriaPlanBase(
        String codigo,
        String nombre,
        int anio,
        int cuatrimestre,
        List<String> correlativas) {

    public MateriaPlanBase {
        correlativas = correlativas == null ? List.of() : List.copyOf(correlativas);
    }
}
