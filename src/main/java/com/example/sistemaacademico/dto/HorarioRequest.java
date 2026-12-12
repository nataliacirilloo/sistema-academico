package com.example.sistemaacademico.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalTime;

/** Bloque horario nuevo. Las horas llegan como "HH:mm". */
public record HorarioRequest(
        @NotNull(message = "Elegí el día.")
        @Min(value = 1, message = "El día va de lunes (1) a sábado (6).")
        @Max(value = 6, message = "El día va de lunes (1) a sábado (6).")
        Integer diaSemana,
        @NotNull(message = "Falta la hora de inicio.") LocalTime horaInicio,
        @NotNull(message = "Falta la hora de fin.") LocalTime horaFin,
        @Size(max = 40, message = "La comisión admite hasta 40 caracteres.") String comision) {
}
