package com.example.sistemaacademico.controller;

import com.example.sistemaacademico.dto.ImportacionPlanResponse;
import com.example.sistemaacademico.dto.ImportarPlanBaseRequest;
import com.example.sistemaacademico.dto.PlanBase;
import com.example.sistemaacademico.dto.PlanBaseResumen;
import com.example.sistemaacademico.service.PlanBaseCatalogo;
import com.example.sistemaacademico.service.PlanEstudioService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Planes precargados: consultarlos es público, importarlos requiere sesión. */
@RestController
@RequestMapping("/api/planes-base")
@RequiredArgsConstructor
public class PlanBaseController {

    private final PlanBaseCatalogo planBaseCatalogo;
    private final PlanEstudioService planEstudioService;

    @GetMapping
    public List<PlanBaseResumen> listar() {
        return planBaseCatalogo.listar();
    }

    @GetMapping("/{slug}")
    public PlanBase obtener(@PathVariable String slug) {
        return planBaseCatalogo.obtener(slug);
    }

    /** Agrega el plan a la cuenta. El cuerpo es opcional y trae el progreso del modo invitado. */
    @PostMapping("/{slug}/importar")
    public ImportacionPlanResponse importar(
            @PathVariable String slug,
            @Valid @RequestBody(required = false) ImportarPlanBaseRequest request) {
        return planEstudioService.importarPlanBase(slug, request);
    }
}
