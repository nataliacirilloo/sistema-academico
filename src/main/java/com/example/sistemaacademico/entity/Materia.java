package com.example.sistemaacademico.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

// Getter/Setter en lugar de @Data: equals/hashCode/toString generados recorrerían
// las correlativas (relación sobre la misma entidad) y pueden entrar en ciclo.
@Entity
@Getter
@Setter
@NoArgsConstructor
@Table(uniqueConstraints = @UniqueConstraint(
        name = "uk_materia_carrera_codigo",
        columnNames = { "carrera_id", "codigo" }))
public class Materia {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nombre;

    // Único dentro de la carrera (ver @Table), no en todo el sistema
    @Column(nullable = false)
    private String codigo;

    @Column(nullable = false)
    private Integer anio;

    @Column(nullable = false)
    private Integer cuatrimestre;

    @Column(nullable = false)
    private Integer creditos;

    @Enumerated(EnumType.STRING)
    private EstadoMateria estado = EstadoMateria.PENDIENTE;

    // Nota final de 1 a 10. Debajo de la mínima de aprobación se considera aplazo.
    private Integer nota;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "carrera_id")
    private Carrera carrera;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
        name = "materia_correlativas",
        joinColumns = @JoinColumn(name = "materia_id"),
        inverseJoinColumns = @JoinColumn(name = "correlativa_id")
    )
    private List<Materia> correlativas = new ArrayList<>();
}
