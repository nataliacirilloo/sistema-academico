package com.example.sistemaacademico.dto;

import com.example.sistemaacademico.entity.EstadoMateria;
import com.example.sistemaacademico.entity.HorarioMateria;
import com.fasterxml.jackson.annotation.JsonFormat;

import java.time.LocalTime;

public record HorarioResponse(
        Long id,
        Long materiaId,
        String materiaNombre,
        String materiaCodigo,
        EstadoMateria estado,
        Integer diaSemana,
        @JsonFormat(pattern = "HH:mm") LocalTime horaInicio,
        @JsonFormat(pattern = "HH:mm") LocalTime horaFin,
        String comision) {

    public static HorarioResponse de(HorarioMateria horario) {
        var materia = horario.getMateria();
        return new HorarioResponse(horario.getId(), materia.getId(), materia.getNombre(), materia.getCodigo(),
                materia.getEstado(), horario.getDiaSemana(), horario.getHoraInicio(), horario.getHoraFin(),
                horario.getComision());
    }
}
