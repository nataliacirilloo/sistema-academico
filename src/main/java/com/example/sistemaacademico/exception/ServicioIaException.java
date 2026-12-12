package com.example.sistemaacademico.exception;

/** La IA no está configurada o no respondió como se esperaba (HTTP 503). */
public class ServicioIaException extends ServicioNoDisponibleException {

    public ServicioIaException(String message) {
        super(message);
    }

    public ServicioIaException(String message, Throwable cause) {
        super(message, cause);
    }
}
