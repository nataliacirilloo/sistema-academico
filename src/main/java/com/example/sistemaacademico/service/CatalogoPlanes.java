package com.example.sistemaacademico.service;

import com.example.sistemaacademico.dto.PlanBase;
import com.example.sistemaacademico.dto.PlanBaseResumen;
import com.example.sistemaacademico.entity.PlanCatalogo;
import com.example.sistemaacademico.entity.TipoConsultaIa;
import com.example.sistemaacademico.exception.ResourceNotFoundException;
import com.example.sistemaacademico.repository.PlanCatalogoRepository;
import com.example.sistemaacademico.util.Textos;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

/**
 * Catálogo compartido de planes: los curados (JSON del proyecto) primero y después los
 * generados con IA que quedaron guardados en MySQL. Es la caché que evita repetir consultas.
 */
@Service
@RequiredArgsConstructor
public class CatalogoPlanes {

    private static final int LARGO_MAXIMO_SLUG = 120;

    private final PlanBaseCatalogo curados;
    private final PlanCatalogoRepository repository;
    private final ObjectMapper objectMapper;

    /** Lista el catálogo; con consulta, solo los planes cuyo nombre, universidad o sigla contienen todas sus palabras. */
    public List<PlanBaseResumen> listar(String consulta) {
        Stream<PlanBaseResumen> generados = repository.findAllByOrderByNombreAsc().stream().map(CatalogoPlanes::resumen);
        Stream<PlanBaseResumen> todos = Stream.concat(curados.listar().stream(), generados);
        String[] palabras = Textos.normalizar(consulta).split(" ");
        if (palabras.length == 1 && palabras[0].isEmpty()) {
            return todos.toList();
        }
        return todos.filter(plan -> {
            String texto = Textos.normalizar(plan.nombre() + " " + plan.universidad() + " " + plan.sigla());
            return Arrays.stream(palabras).allMatch(texto::contains);
        }).toList();
    }

    public PlanBase obtener(String slug) {
        return curados.buscar(slug)
                .or(() -> repository.findBySlug(slug).map(this::leer))
                .orElseThrow(() -> new ResourceNotFoundException("No encontramos ese plan de estudios."));
    }

    /**
     * Plan ya conocido para esa universidad y carrera: por la clave exacta de una búsqueda anterior
     * o porque el nombre de la carrera coincide y la universidad coincide por nombre o por sigla.
     */
    public Optional<PlanBase> buscarCoincidencia(String universidad, String carrera) {
        Optional<PlanBase> porClave = repository.findFirstByClaveBusqueda(Textos.claveBusqueda(universidad, carrera))
                .map(this::leer);
        if (porClave.isPresent()) {
            return porClave;
        }
        String carreraNormalizada = Textos.normalizar(carrera);
        String universidadNormalizada = Textos.normalizar(universidad);
        return listar(null).stream()
                .filter(plan -> Textos.normalizar(plan.nombre()).equals(carreraNormalizada))
                .filter(plan -> Textos.normalizar(plan.universidad()).equals(universidadNormalizada)
                        || Textos.normalizar(plan.sigla()).equals(universidadNormalizada))
                .findFirst()
                .map(plan -> obtener(plan.slug()));
    }

    public Optional<PlanBase> buscarPorHashPdf(String hashPdf) {
        return repository.findByHashPdf(hashPdf).map(this::leer);
    }

    /** Guarda un plan generado con un slug libre y lo devuelve con ese slug. */
    public PlanBase guardar(PlanBase plan, TipoConsultaIa tipo, String claveBusqueda, String hashPdf, Long usuarioId) {
        PlanBase conSlug = plan.conSlug(slugLibre(plan.nombre() + " " + plan.sigla()));

        PlanCatalogo entidad = new PlanCatalogo();
        entidad.setSlug(conSlug.slug());
        entidad.setClaveBusqueda(claveBusqueda);
        entidad.setHashPdf(hashPdf);
        entidad.setNombre(conSlug.nombre());
        entidad.setUniversidad(conSlug.universidad());
        entidad.setSigla(conSlug.sigla());
        entidad.setPlan(conSlug.plan());
        entidad.setTitulo(conSlug.titulo());
        entidad.setDuracionAnios(conSlug.duracionAnios());
        entidad.setCantidadMaterias(conSlug.materias().size());
        entidad.setTipoOrigen(tipo);
        entidad.setContenido(escribir(conSlug));
        entidad.setCreadoPorId(usuarioId);
        entidad.setCreadoEn(Instant.now());
        repository.save(entidad);
        return conSlug;
    }

    private String slugLibre(String texto) {
        String base = Textos.slug(texto, LARGO_MAXIMO_SLUG);
        String slug = base;
        for (int i = 2; curados.buscar(slug).isPresent() || repository.existsBySlug(slug); i++) {
            slug = base + "-" + i;
        }
        return slug;
    }

    private static PlanBaseResumen resumen(PlanCatalogo plan) {
        return new PlanBaseResumen(plan.getSlug(), plan.getNombre(), plan.getUniversidad(), plan.getSigla(),
                plan.getPlan(), plan.getTitulo(), plan.getDuracionAnios(), plan.getCantidadMaterias(),
                PlanBase.ORIGEN_IA);
    }

    private PlanBase leer(PlanCatalogo entidad) {
        try {
            return objectMapper.readValue(entidad.getContenido(), PlanBase.class);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Plan del catálogo ilegible: " + entidad.getSlug(), e);
        }
    }

    private String escribir(PlanBase plan) {
        try {
            return objectMapper.writeValueAsString(plan);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("No se pudo serializar el plan " + plan.slug(), e);
        }
    }
}
