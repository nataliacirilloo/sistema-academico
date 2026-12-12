package com.example.sistemaacademico.repository;

import com.example.sistemaacademico.entity.ConsultaIa;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;

@Repository
public interface ConsultaIaRepository extends JpaRepository<ConsultaIa, Long> {

    long countByUsuarioIdAndCreadoEnGreaterThanEqual(Long usuarioId, Instant desde);
}
