package com.example.sistemaacademico.dto;

import com.example.sistemaacademico.entity.EstadoMateria;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * Cambio de estado y/o nota de una materia.
 * Si "nota" no viene en el JSON se conserva la actual; si viene en null se borra.
 */
@Getter
@NoArgsConstructor
public class ActualizarMateriaRequest {

    private EstadoMateria estado;

    @Min(value = 1, message = "La nota debe estar entre 1 y 10.")
    @Max(value = 10, message = "La nota debe estar entre 1 y 10.")
    private Integer nota;

    @JsonIgnore
    private boolean notaInformada;

    public ActualizarMateriaRequest(EstadoMateria estado) {
        this.estado = estado;
    }

    public ActualizarMateriaRequest(EstadoMateria estado, Integer nota) {
        this.estado = estado;
        setNota(nota);
    }

    public void setEstado(EstadoMateria estado) {
        this.estado = estado;
    }

    // Jackson llama al setter también cuando el JSON trae "nota": null
    public void setNota(Integer nota) {
        this.nota = nota;
        this.notaInformada = true;
    }

    @JsonIgnore
    @AssertTrue(message = "Indicá el estado, la nota o ambos.")
    public boolean isAlgunCampoInformado() {
        return estado != null || notaInformada;
    }
}
