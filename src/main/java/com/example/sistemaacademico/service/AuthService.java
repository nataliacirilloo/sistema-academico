package com.example.sistemaacademico.service;

import com.example.sistemaacademico.dto.AuthenticationRequest;
import com.example.sistemaacademico.dto.AuthenticationResponse;
import com.example.sistemaacademico.entity.AuthProvider;
import com.example.sistemaacademico.security.GoogleTokenVerifier;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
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

import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final CustomUserDetailsService userDetailsService;
    private final GoogleTokenVerifier googleTokenVerifier;

    public AuthenticationResponse register(RegisterRequest request) {
        if (usuarioRepository.existsByEmail(request.getEmail())) {
            throw new BusinessRuleException("El email ya está registrado.");
        }

        Usuario user = new Usuario();
        user.setNombre(request.getNombre());
        user.setApellido(request.getApellido());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setAuthProvider(AuthProvider.LOCAL);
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

    /**
     * Ingreso con Google: busca la cuenta por el "sub" de Google y, si no existe, por el email
     * verificado (vincula una cuenta local existente). Si no hay ninguna, la crea.
     */
    @Transactional
    public AuthenticationResponse authenticateWithGoogle(String credential) {
        GoogleIdToken.Payload payload = googleTokenVerifier.verificar(credential);
        String email = payload.getEmail().trim().toLowerCase(Locale.ROOT);

        Usuario user = usuarioRepository.findByGoogleSub(payload.getSubject())
                .or(() -> usuarioRepository.findByEmail(email))
                .orElseGet(() -> nuevoUsuarioDeGoogle(payload, email));
        if (user.getGoogleSub() == null) {
            user.setGoogleSub(payload.getSubject());
        }
        usuarioRepository.save(user);
        return emitirToken(user);
    }

    private Usuario nuevoUsuarioDeGoogle(GoogleIdToken.Payload payload, String email) {
        Usuario user = new Usuario();
        user.setEmail(email);
        user.setNombre(Objects.toString(payload.get("given_name"), ""));
        user.setApellido(Objects.toString(payload.get("family_name"), ""));
        user.setAuthProvider(AuthProvider.GOOGLE);
        user.setRoles(new HashSet<>(Set.of(Rol.USER)));
        return user;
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
