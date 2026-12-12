package com.example.sistemaacademico.service;

import com.example.sistemaacademico.dto.MateriaPlanBase;
import com.example.sistemaacademico.dto.PlanBase;
import com.example.sistemaacademico.dto.PlanBaseResumen;
import com.example.sistemaacademico.exception.ResourceNotFoundException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Catálogo de planes precargados. Se lee una vez al arrancar desde resources/planes/*.json
 * y se valida completo: un JSON con códigos repetidos, correlativas inexistentes o ciclos
 * impide que la aplicación arranque en lugar de fallar frente al usuario.
 */
@Component
public class PlanBaseCatalogo {

    private static final String UBICACION = "classpath:planes/*.json";
    private static final String SLUG_VALIDO = "[a-z0-9]+(-[a-z0-9]+)*";

    private final Map<String, PlanBase> planesPorSlug;

    public PlanBaseCatalogo(ObjectMapper objectMapper) {
        this.planesPorSlug = cargar(objectMapper);
    }

    public List<PlanBaseResumen> listar() {
        return planesPorSlug.values().stream().map(PlanBase::resumen).toList();
    }

    public Optional<PlanBase> buscar(String slug) {
        return Optional.ofNullable(planesPorSlug.get(slug));
    }

    public PlanBase obtener(String slug) {
        return buscar(slug).orElseThrow(
                () -> new ResourceNotFoundException("No existe un plan precargado con ese nombre."));
    }

    // ---------------------------------------------------------------- carga y validación

    private static Map<String, PlanBase> cargar(ObjectMapper objectMapper) {
        try {
            Resource[] recursos = new PathMatchingResourcePatternResolver().getResources(UBICACION);
            Map<String, PlanBase> planes = new HashMap<>();
            for (Resource recurso : recursos) {
                try (InputStream in = recurso.getInputStream()) {
                    PlanBase plan = objectMapper.readValue(in, PlanBase.class);
                    validar(plan, recurso.getFilename());
                    if (planes.put(plan.slug(), plan) != null) {
                        throw new IllegalStateException("Slug de plan repetido: " + plan.slug());
                    }
                }
            }
            return planes.values().stream()
                    .sorted(Comparator.comparing(PlanBase::nombre))
                    .collect(Collectors.toMap(PlanBase::slug, Function.identity(), (a, b) -> a, LinkedHashMap::new));
        } catch (IOException e) {
            throw new IllegalStateException("No se pudieron leer los planes precargados", e);
        }
    }

    static void validar(PlanBase plan, String archivo) {
        if (plan.slug() == null || !plan.slug().matches(SLUG_VALIDO)) {
            throw new IllegalStateException(archivo + ": slug inválido");
        }
        if (plan.nombre() == null || plan.sigla() == null || plan.materias().isEmpty()) {
            throw new IllegalStateException(archivo + ": faltan nombre, sigla o materias");
        }
        Map<String, MateriaPlanBase> porCodigo = new HashMap<>();
        for (MateriaPlanBase materia : plan.materias()) {
            if (materia.codigo() == null || materia.nombre() == null || materia.anio() < 1
                    || materia.cuatrimestre() < 0 || materia.cuatrimestre() > 2) {
                throw new IllegalStateException(archivo + ": materia incompleta " + materia);
            }
            if (porCodigo.put(materia.codigo(), materia) != null) {
                throw new IllegalStateException(archivo + ": código repetido " + materia.codigo());
            }
        }
        for (MateriaPlanBase materia : plan.materias()) {
            for (String correlativa : materia.correlativas()) {
                if (!porCodigo.containsKey(correlativa) || correlativa.equals(materia.codigo())) {
                    throw new IllegalStateException(archivo + ": la correlativa " + correlativa + " de "
                            + materia.codigo() + " no es otra materia del plan");
                }
            }
        }
        Set<String> verificadas = new HashSet<>();
        for (MateriaPlanBase materia : plan.materias()) {
            verificarSinCiclos(materia.codigo(), porCodigo, new HashSet<>(), verificadas, archivo);
        }
    }

    private static void verificarSinCiclos(String codigo, Map<String, MateriaPlanBase> porCodigo,
                                           Set<String> camino, Set<String> verificadas, String archivo) {
        if (verificadas.contains(codigo)) {
            return;
        }
        if (!camino.add(codigo)) {
            throw new IllegalStateException(archivo + ": correlativas circulares en " + codigo);
        }
        for (String correlativa : porCodigo.get(codigo).correlativas()) {
            verificarSinCiclos(correlativa, porCodigo, camino, verificadas, archivo);
        }
        camino.remove(codigo);
        verificadas.add(codigo);
    }
}
