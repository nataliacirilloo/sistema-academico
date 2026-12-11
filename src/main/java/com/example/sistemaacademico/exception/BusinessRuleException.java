package com.example.sistemaacademico.exception;

/**
 * Operación rechazada por una regla de negocio o por datos de entrada inválidos
 * (transición de estado no permitida, nota incoherente, Excel mal formado).
 */
public class BusinessRuleException extends RuntimeException {

    public BusinessRuleException(String message) {
        super(message);
    }
}
