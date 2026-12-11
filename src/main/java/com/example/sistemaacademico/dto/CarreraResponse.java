package com.example.sistemaacademico.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class CarreraResponse {
    private Long id;
    private String nombre;
    private long cantidadMaterias;
}
