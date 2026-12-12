package com.example.sistemaacademico.controller;

import com.example.sistemaacademico.dto.HorarioRequest;
import com.example.sistemaacademico.dto.HorarioResponse;
import com.example.sistemaacademico.service.HorarioService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class HorarioController {

    private final HorarioService horarioService;

    @GetMapping("/horarios")
    public List<HorarioResponse> listar(@RequestParam(required = false) Long carreraId) {
        return horarioService.listar(carreraId);
    }

    @PostMapping("/materias/{materiaId}/horarios")
    public ResponseEntity<HorarioResponse> agregar(@PathVariable Long materiaId,
                                                   @Valid @RequestBody HorarioRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(horarioService.agregar(materiaId, request));
    }

    @DeleteMapping("/horarios/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        horarioService.eliminar(id);
        return ResponseEntity.noContent().build();
    }
}
