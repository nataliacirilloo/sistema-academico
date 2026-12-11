package com.example.sistemaacademico.repository;

import com.example.sistemaacademico.entity.Carrera;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CarreraRepository extends JpaRepository<Carrera, Long> {

    List<Carrera> findByUsuarioIdOrderByNombreAsc(Long usuarioId);

    Optional<Carrera> findByIdAndUsuarioId(Long id, Long usuarioId);

    Optional<Carrera> findByUsuarioIdAndNombre(Long usuarioId, String nombre);

    // Carrera creada más recientemente: se usa cuando el cliente no elige una
    Optional<Carrera> findFirstByUsuarioIdOrderByIdDesc(Long usuarioId);
}
