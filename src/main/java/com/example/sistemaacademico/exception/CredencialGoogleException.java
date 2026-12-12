package com.example.sistemaacademico.exception;

import org.springframework.security.core.AuthenticationException;

/** El ID token de Google no es válido o su email no está verificado (HTTP 401). */
public class CredencialGoogleException extends AuthenticationException {

    public CredencialGoogleException(String message) {
        super(message);
    }
}
