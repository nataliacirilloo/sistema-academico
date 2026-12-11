package com.example.sistemaacademico.dto;

import com.example.sistemaacademico.entity.EstadoMateria;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class DashboardResponse {
    private Long carreraId;
    private String carrera;
    private String alumno;

    private long totalMaterias;
    private long materiasAprobadas;
    private long materiasCursadas;
    private long materiasPendientes;
    private long materiasBloqueadas;
    private Map<EstadoMateria, Long> materiasPorEstado;

    // Materias aprobadas sobre el total, de 0 a 100
    private double porcentajeAvance;

    // Promedios con dos decimales; null si todavía no hay notas cargadas
    private Double promedioSinAplazos;
    private Double promedioConAplazos;
    private long cantidadAplazos;
    private int notaMinimaAprobacion;
}
