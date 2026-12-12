package com.example.sistemaacademico.dto;

import jakarta.validation.constraints.NotBlank;

/** ID token que entrega el botón de Google en el frontend. */
public record GoogleLoginRequest(@NotBlank(message = "Falta la credencial de Google.") String credential) {
}
