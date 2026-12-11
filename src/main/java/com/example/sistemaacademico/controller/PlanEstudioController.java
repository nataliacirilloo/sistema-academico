package com.example.sistemaacademico.controller;

import com.example.sistemaacademico.dto.ImportacionPlanResponse;
import com.example.sistemaacademico.service.PlanEstudioService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/plan")
@RequiredArgsConstructor
public class PlanEstudioController {

    private final PlanEstudioService planEstudioService;

    /**
     * Importa o reimporta el plan de una carrera. Si "carrera" no se envía, se
     * actualiza la carrera más reciente del usuario (o se crea una nueva).
     */
    @PostMapping("/upload")
    public ImportacionPlanResponse uploadPlan(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "carrera", required = false) String carrera) {
        return planEstudioService.importarPlan(file, carrera);
    }
}
