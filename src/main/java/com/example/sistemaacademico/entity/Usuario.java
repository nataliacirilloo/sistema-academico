package com.example.sistemaacademico.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.Set;

@Entity
@Data
@NoArgsConstructor
public class Usuario {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String email;

    // Null en las cuentas creadas con Google
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(length = 16)
    private AuthProvider authProvider = AuthProvider.LOCAL;

    // Identificador estable de la cuenta de Google ("sub" del ID token)
    @Column(unique = true, length = 64)
    private String googleSub;

    private String nombre;
    private String apellido;

    @ElementCollection(fetch = FetchType.EAGER)
    @Enumerated(EnumType.STRING)
    private Set<Rol> roles;
}
