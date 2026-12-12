package com.example.sistemaacademico.dto;

import com.example.sistemaacademico.entity.EstadoMateria;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class MateriaResponse {
    private Long id;
    private String codigo;
    private String nombre;
    private Integer anio;
    private Integer cuatrimestre;
    private Integer creditos;
    private EstadoMateria estado;
    private Integer nota;
    private LocalDate fechaAprobacion;
    private boolean esCursable;
    // Códigos de las correlativas: permiten calcular qué materias destraba cada una
    private List<String> correlativas;
    private List<String> correlativasFaltantes;
}
