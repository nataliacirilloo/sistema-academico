package com.example.sistemaacademico.controller;

import com.example.sistemaacademico.dto.CarreraResponse;
import com.example.sistemaacademico.service.AcademicTrackingService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/carreras")
@RequiredArgsConstructor
public class CarreraController {

    private final AcademicTrackingService academicTrackingService;

    @GetMapping
    public List<CarreraResponse> listarCarreras() {
        return academicTrackingService.listarCarreras();
    }
}
