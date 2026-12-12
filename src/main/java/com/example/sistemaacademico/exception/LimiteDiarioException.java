package com.example.sistemaacademico.exception;

/** El usuario agotó las consultas a la IA del día (HTTP 429). */
public class LimiteDiarioException extends RuntimeException {

    public LimiteDiarioException(String message) {
        super(message);
    }
}
