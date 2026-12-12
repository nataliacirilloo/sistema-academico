package com.example.sistemaacademico.repository;

import com.example.sistemaacademico.entity.PlanCatalogo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PlanCatalogoRepository extends JpaRepository<PlanCatalogo, Long> {

    Optional<PlanCatalogo> findBySlug(String slug);

    boolean existsBySlug(String slug);

    Optional<PlanCatalogo> findFirstByClaveBusqueda(String claveBusqueda);

    Optional<PlanCatalogo> findByHashPdf(String hashPdf);

    List<PlanCatalogo> findAllByOrderByNombreAsc();
}
