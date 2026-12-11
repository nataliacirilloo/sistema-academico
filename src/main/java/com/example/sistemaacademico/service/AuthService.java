package com.example.sistemaacademico.service;

import com.example.sistemaacademico.dto.AuthenticationRequest;
import com.example.sistemaacademico.dto.AuthenticationResponse;
import com.example.sistemaacademico.dto.RegisterRequest;
import com.example.sistemaacademico.entity.Rol;
import com.example.sistemaacademico.entity.Usuario;
import com.example.sistemaacademico.exception.BusinessRuleException;
import com.example.sistemaacademico.repository.UsuarioRepository;
import com.example.sistemaacademico.security.JwtService;
import com.example.sistemaacademico.security.CustomUserDetailsService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final CustomUserDetailsService userDetailsService;

    public AuthenticationResponse register(RegisterRequest request) {
        if (usuarioRepository.existsByEmail(request.getEmail())) {
            throw new BusinessRuleException("El email ya está registrado.");
        }

        Usuario user = new Usuario();
        user.setNombre(request.getNombre());
        user.setApellido(request.getApellido());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRoles(Collections.singleton(Rol.USER));

        usuarioRepository.save(user);
        return emitirToken(user);
    }

    public AuthenticationResponse authenticate(AuthenticationRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail(),
                        request.getPassword()));
        Usuario user = usuarioRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new BadCredentialsException("Credenciales inválidas"));
        return emitirToken(user);
    }

    // El nombre viaja en el token para que el frontend lo muestre sin otra petición
    private AuthenticationResponse emitirToken(Usuario user) {
        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getEmail());
        Map<String, Object> claims = new HashMap<>();
        claims.put("nombre", Objects.toString(user.getNombre(), ""));
        claims.put("apellido", Objects.toString(user.getApellido(), ""));

        return AuthenticationResponse.builder()
                .token(jwtService.generateToken(claims, userDetails))
                .build();
    }
}
