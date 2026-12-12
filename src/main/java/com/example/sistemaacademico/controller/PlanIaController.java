package com.example.sistemaacademico.controller;

import com.example.sistemaacademico.dto.BuscarPlanIaRequest;
import com.example.sistemaacademico.dto.EstadoIaResponse;
import com.example.sistemaacademico.dto.PlanIaResponse;
import com.example.sistemaacademico.service.PlanIaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** Búsqueda y lectura de planes con IA. Requiere sesión: cada consulta descuenta del límite diario. */
@RestController
@RequestMapping("/api/ia")
@RequiredArgsConstructor
public class PlanIaController {

    private final PlanIaService planIaService;

    @GetMapping("/estado")
    public EstadoIaResponse estado() {
        return planIaService.estado();
    }

    @PostMapping("/planes/buscar")
    public PlanIaResponse buscar(@Valid @RequestBody BuscarPlanIaRequest request) {
        return planIaService.buscar(request);
    }

    @PostMapping(value = "/planes/pdf", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public PlanIaResponse leerPdf(@RequestParam("file") MultipartFile file) {
        return planIaService.leerPdf(file);
    }
}
