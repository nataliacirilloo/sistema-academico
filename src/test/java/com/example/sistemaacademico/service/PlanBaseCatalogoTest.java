package com.example.sistemaacademico.service;

import com.example.sistemaacademico.dto.MateriaPlanBase;
import com.example.sistemaacademico.dto.PlanBase;
import com.example.sistemaacademico.dto.PlanBaseResumen;
import com.example.sistemaacademico.exception.ResourceNotFoundException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PlanBaseCatalogoTest {

    private final PlanBaseCatalogo catalogo = new PlanBaseCatalogo(new ObjectMapper());

    @Test
    void cargaLosPlanesDeLaUaiCompletosYValidos() {
        List<String> slugs = catalogo.listar().stream().map(PlanBaseResumen::slug).toList();
        assertTrue(slugs.contains("ingenieria-sistemas-informaticos-uai"));
        assertTrue(slugs.contains("licenciatura-gestion-tecnologia-informatica-uai"));

        PlanBase sistemas = catalogo.obtener("ingenieria-sistemas-informaticos-uai");
        assertEquals(52, sistemas.materias().size());
        assertEquals(List.of("29", "37", "41"), materia(sistemas, "44").correlativas());
        assertEquals("Ingeniería en Sistemas Informáticos (UAI)", sistemas.nombreCarrera());

        PlanBase gestion = catalogo.obtener("licenciatura-gestion-tecnologia-informatica-uai");
        assertEquals(32, gestion.materias().size());
    }

    @Test
    void slugInexistenteDevuelve404() {
        assertThrows(ResourceNotFoundException.class, () -> catalogo.obtener("no-existe"));
    }

    @Test
    void rechazaCorrelativasCircularesOInexistentes() {
        PlanBase circular = plan(
                new MateriaPlanBase("1", "A", 1, 1, List.of("2")),
                new MateriaPlanBase("2", "B", 1, 2, List.of("1")));
        assertThrows(IllegalStateException.class, () -> PlanBaseCatalogo.validar(circular, "circular.json"));

        PlanBase inexistente = plan(new MateriaPlanBase("1", "A", 1, 1, List.of("99")));
        assertThrows(IllegalStateException.class, () -> PlanBaseCatalogo.validar(inexistente, "inexistente.json"));
    }

    private static MateriaPlanBase materia(PlanBase plan, String codigo) {
        return plan.materias().stream().filter(m -> m.codigo().equals(codigo)).findFirst().orElseThrow();
    }

    private static PlanBase plan(MateriaPlanBase... materias) {
        return new PlanBase("prueba", "Prueba", "Universidad", "U", "Plan 1", "Título", null, 1,
                "", "", List.of(), List.of(materias), null);
    }
}
