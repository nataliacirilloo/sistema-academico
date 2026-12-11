package com.example.sistemaacademico.controller;

import com.example.sistemaacademico.dto.ActualizarMateriaRequest;
import com.example.sistemaacademico.dto.DashboardResponse;
import com.example.sistemaacademico.dto.MateriaResponse;
import com.example.sistemaacademico.service.AcademicTrackingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Materias de la carrera indicada en ?carreraId=. Si no se indica, se usa
 * la carrera creada más recientemente por el usuario.
 */
@RestController
@RequestMapping("/api/materias")
@RequiredArgsConstructor
public class MateriaController {

    private final AcademicTrackingService academicTrackingService;

    @GetMapping
    public List<MateriaResponse> listarMaterias(@RequestParam(required = false) Long carreraId) {
        return academicTrackingService.obtenerMateriasConEstado(carreraId);
    }

    @GetMapping("/dashboard")
    public DashboardResponse obtenerDashboard(@RequestParam(required = false) Long carreraId) {
        return academicTrackingService.obtenerDashboard(carreraId);
    }

    @PatchMapping("/{id}")
    public MateriaResponse actualizarMateria(
            @PathVariable Long id, @Valid @RequestBody ActualizarMateriaRequest request) {
        return academicTrackingService.actualizarMateria(id, request);
    }

    // Ruta original, se mantiene para el frontend actual
    @PutMapping("/{id}/estado")
    public MateriaResponse actualizarEstado(
            @PathVariable Long id, @Valid @RequestBody ActualizarMateriaRequest request) {
        return academicTrackingService.actualizarMateria(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminarMateria(@PathVariable Long id) {
        academicTrackingService.eliminarMateria(id);
        return ResponseEntity.noContent().build();
    }
}
