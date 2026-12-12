package com.example.sistemaacademico.controller;

import com.example.sistemaacademico.dto.ImportacionPlanResponse;
import com.example.sistemaacademico.dto.PlanBase;
import com.example.sistemaacademico.dto.PlanBaseResumen;
import com.example.sistemaacademico.service.CatalogoPlanes;
import com.example.sistemaacademico.service.PlanEstudioService;
import com.example.sistemaacademico.service.PlantillaExcelService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Catálogo compartido de planes: consultarlo es público, importarlo requiere sesión. */
@RestController
@RequestMapping("/api/planes-base")
@RequiredArgsConstructor
public class PlanBaseController {

    private final CatalogoPlanes catalogoPlanes;
    private final PlanEstudioService planEstudioService;
    private final PlantillaExcelService plantillaExcelService;

    /** Todo el catálogo, o solo los planes que coinciden con q (carrera, universidad o sigla). */
    @GetMapping
    public List<PlanBaseResumen> listar(@RequestParam(required = false) String q) {
        return catalogoPlanes.listar(q);
    }

    @GetMapping("/{slug}")
    public PlanBase obtener(@PathVariable String slug) {
        return catalogoPlanes.obtener(slug);
    }

    /** El plan en el formato del importador, para corregirlo en Excel y volver a subirlo. */
    @GetMapping("/{slug}/excel")
    public ResponseEntity<byte[]> descargarExcel(@PathVariable String slug) {
        PlanBase plan = catalogoPlanes.obtener(slug);
        return ResponseEntity.ok()
                .contentType(PlantillaExcelController.XLSX)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(plan.slug() + ".xlsx").build().toString())
                .body(plantillaExcelService.generarPlan(plan));
    }

    /** Agrega el plan a la cuenta del usuario. */
    @PostMapping("/{slug}/importar")
    public ImportacionPlanResponse importar(@PathVariable String slug) {
        return planEstudioService.importarPlanBase(slug);
    }
}
