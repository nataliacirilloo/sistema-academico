package com.example.sistemaacademico.exception;

/**
 * Recurso inexistente o que no pertenece al usuario autenticado.
 * Ambos casos responden 404 para no revelar datos de otros usuarios.
 */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }
}
