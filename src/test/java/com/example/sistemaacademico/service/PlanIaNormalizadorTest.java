package com.example.sistemaacademico.service;

import com.example.sistemaacademico.dto.MateriaPlanBase;
import com.example.sistemaacademico.dto.PlanBase;
import com.example.sistemaacademico.dto.PlanExtraido;
import com.example.sistemaacademico.dto.PlanExtraido.MateriaExtraida;
import com.example.sistemaacademico.exception.BusinessRuleException;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PlanIaNormalizadorTest {

    @Test
    void corrigeLoQueDevuelveLaIaYAnotaCadaCorreccion() {
        PlanExtraido extraido = plan(List.of(
                new MateriaExtraida("A1", " Álgebra   I ", 1, 1, List.of()),
                new MateriaExtraida("A1", "Programación I", 1, 1, List.of()),       // código repetido
                new MateriaExtraida(null, "Programación II", 1, 2, List.of("Programacion I", "A1")),
                new MateriaExtraida("B1", "Bases de Datos", 2, 3, List.of("99", "B1", "B2")), // 3 → 1.er cuatrimestre
                new MateriaExtraida("B2", "Redes", 2, 2, List.of("B1")),             // ciclo B1 ↔ B2
                new MateriaExtraida("B3", "  ", 2, 2, List.of())));                  // sin nombre: se descarta

        PlanBase plan = PlanIaNormalizador.normalizar(extraido, "Universidad Tecnológica Nacional",
                "Ingeniería en Sistemas", "https://www.frba.utn.edu.ar/plan).", null);

        assertEquals(5, plan.materias().size());
        assertEquals("Álgebra I", materia(plan, "A1").nombre());
        assertEquals("M01", codigoDe(plan, "Programación I"));
        assertEquals("M02", codigoDe(plan, "Programación II"));
        assertEquals(List.of("M01", "A1"), correlativasDe(plan, "Programación II"));
        assertEquals(1, materia(plan, "B1").cuatrimestre());
        // 99 no existe y B1 es ella misma; B2 → B1 cerraba el ciclo y se corta
        assertEquals(List.of("B2"), materia(plan, "B1").correlativas());
        assertEquals(List.of(), materia(plan, "B2").correlativas());

        assertEquals(PlanBase.ORIGEN_IA, plan.origen());
        assertEquals("UTN", plan.sigla());
        assertEquals(2, plan.duracionAnios());
        assertEquals("https://www.frba.utn.edu.ar/plan", plan.fuente());
        assertEquals(PlanIaNormalizador.AVISO_IA, plan.notas().get(0));
        assertTrue(plan.notas().contains("2 materias no tenían un código único y se les asignó uno (M01, M02…)."));
        assertTrue(plan.notas().contains("2 correlativas no coincidían con ninguna materia del plan y se omitieron."));
        assertTrue(plan.notas().contains("1 correlativa formaba un ciclo y se omitió."));
    }

    @Test
    void rechazaUnaRespuestaSinPlan() {
        PlanExtraido vacio = new PlanExtraido(false, null, null, null, null, null, null, null, null, List.of());
        BusinessRuleException ex = assertThrows(BusinessRuleException.class,
                () -> PlanIaNormalizador.normalizar(vacio, "UBA", "Medicina", null, "plan.pdf"));
        assertTrue(ex.getMessage().contains("PDF"));
    }

    @Test
    void ignoraUrlsInvalidas() {
        PlanBase plan = PlanIaNormalizador.normalizar(plan(List.of(new MateriaExtraida("1", "Única", 1, 0, null))),
                "UBA", "Medicina", "no es una url", null);
        assertNull(plan.fuente());
        assertEquals("UBA", plan.sigla());
        assertEquals(0, plan.materias().get(0).cuatrimestre());
    }

    private static PlanExtraido plan(List<MateriaExtraida> materias) {
        return new PlanExtraido(true, null, null, null, "Plan 2023", null, null, "sin fuente", List.of(), materias);
    }

    private static MateriaPlanBase materia(PlanBase plan, String codigo) {
        return plan.materias().stream().filter(m -> m.codigo().equals(codigo)).findFirst().orElseThrow();
    }

    private static String codigoDe(PlanBase plan, String nombre) {
        return plan.materias().stream().filter(m -> m.nombre().equals(nombre)).findFirst().orElseThrow().codigo();
    }

    private static List<String> correlativasDe(PlanBase plan, String nombre) {
        return plan.materias().stream().filter(m -> m.nombre().equals(nombre)).findFirst().orElseThrow()
                .correlativas();
    }
}
