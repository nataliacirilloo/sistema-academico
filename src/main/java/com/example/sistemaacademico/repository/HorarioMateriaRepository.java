package com.example.sistemaacademico.repository;

import com.example.sistemaacademico.entity.HorarioMateria;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface HorarioMateriaRepository extends JpaRepository<HorarioMateria, Long> {

    @EntityGraph(attributePaths = "materia")
    List<HorarioMateria> findByMateria_Carrera_IdOrderByDiaSemanaAscHoraInicioAsc(Long carreraId);

    // Busca el horario solo dentro de las materias del usuario indicado
    Optional<HorarioMateria> findByIdAndMateria_Carrera_Usuario_Id(Long id, Long usuarioId);
}
