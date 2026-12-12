package com.example.sistemaacademico.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record BuscarPlanIaRequest(
        @NotBlank(message = "Indicá la universidad.")
        @Size(max = 150, message = "El nombre de la universidad es demasiado largo.")
        String universidad,
        @NotBlank(message = "Indicá la carrera.")
        @Size(max = 150, message = "El nombre de la carrera es demasiado largo.")
        String carrera) {
}
