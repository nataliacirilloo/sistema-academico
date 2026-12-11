package com.example.sistemaacademico.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ImportacionPlanResponse {
    private Long carreraId;
    private String carrera;
    private int materiasCreadas;
    private int materiasActualizadas;
    private int materiasEliminadas;
    // Problemas no bloqueantes, por ejemplo correlativas que no existen en el plan
    private List<String> advertencias;
}
