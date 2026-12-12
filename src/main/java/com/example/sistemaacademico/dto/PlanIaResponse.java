package com.example.sistemaacademico.dto;

/**
 * Resultado de buscar o leer un plan con IA. desdeCatalogo indica que ya estaba guardado
 * y no se consumió ninguna consulta.
 */
public record PlanIaResponse(PlanBase plan, boolean desdeCatalogo, int consultasRestantes) {
}
