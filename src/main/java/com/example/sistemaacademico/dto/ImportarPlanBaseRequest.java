package com.example.sistemaacademico.dto;

import com.example.sistemaacademico.entity.EstadoMateria;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Cuerpo opcional al importar un plan precargado: el progreso que la persona cargó
 * en el modo invitado y que se guarda en su cuenta.
 */
public record ImportarPlanBaseRequest(@Valid @Size(max = 300) List<ProgresoMateria> progreso) {

    public ImportarPlanBaseRequest {
        progreso = progreso == null ? List.of() : List.copyOf(progreso);
    }

    public record ProgresoMateria(
            @NotBlank String codigo,
            @NotNull EstadoMateria estado,
            @Min(1) @Max(10) Integer nota) {
    }
}
