package com.example.sistemaacademico.service;

import com.example.sistemaacademico.entity.Usuario;
import com.example.sistemaacademico.exception.ResourceNotFoundException;
import com.example.sistemaacademico.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

/** Resuelve el usuario autenticado a partir del contexto de seguridad (JWT). */
@Service
@RequiredArgsConstructor
public class CurrentUserService {

    private final UsuarioRepository usuarioRepository;

    public Usuario getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return usuarioRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado."));
    }
}
