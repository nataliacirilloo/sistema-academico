package com.example.sistemaacademico.security;

import com.example.sistemaacademico.exception.CredencialGoogleException;
import com.example.sistemaacademico.exception.ServicioNoDisponibleException;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.util.List;

/**
 * Valida el ID token de Google: firma (claves públicas de Google), emisor, vencimiento
 * y que haya sido emitido para el client ID de Eska.
 */
@Component
public class GoogleTokenVerifier {

    private final String clientId;
    private final GoogleIdTokenVerifier verifier;

    public GoogleTokenVerifier(@Value("${app.google.client-id:}") String clientId) {
        this.clientId = clientId == null ? "" : clientId.trim();
        this.verifier = new GoogleIdTokenVerifier.Builder(new NetHttpTransport(), GsonFactory.getDefaultInstance())
                .setAudience(List.of(this.clientId))
                .build();
    }

    public GoogleIdToken.Payload verificar(String credential) {
        if (clientId.isEmpty()) {
            throw new ServicioNoDisponibleException("El ingreso con Google no está configurado.");
        }
        GoogleIdToken token;
        try {
            token = verifier.verify(credential);
        } catch (GeneralSecurityException | IOException | IllegalArgumentException e) {
            throw new CredencialGoogleException("Credencial de Google inválida.");
        }
        if (token == null) {
            throw new CredencialGoogleException("Credencial de Google inválida.");
        }
        GoogleIdToken.Payload payload = token.getPayload();
        if (!Boolean.TRUE.equals(payload.getEmailVerified())) {
            throw new CredencialGoogleException("El email de Google no está verificado.");
        }
        return payload;
    }
}
