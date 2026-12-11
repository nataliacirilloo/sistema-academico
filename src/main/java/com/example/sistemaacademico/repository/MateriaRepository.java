package com.example.sistemaacademico.repository;

import com.example.sistemaacademico.entity.Materia;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MateriaRepository extends JpaRepository<Materia, Long> {

    // Trae las correlativas en la misma consulta: el cálculo de estados las recorre todas
    @EntityGraph(attributePaths = "correlativas")
    List<Materia> findByCarreraId(Long carreraId);

    // Busca la materia solo dentro de las carreras del usuario indicado
    Optional<Materia> findByIdAndCarrera_Usuario_Id(Long id, Long usuarioId);

    long countByCarreraId(Long carreraId);
}
