package com.example.sistemaacademico.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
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

    // VARCHAR y no ENUM de MySQL: agregar un estado no requiere alterar la columna
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(length = 32)
    private EstadoMateria estado = EstadoMateria.HABILITADA;

    // Nota final de 1 a 10: solo en materias APROBADA
    private Integer nota;

    // Día en que se registró la aprobación: solo en materias APROBADA
    private LocalDate fechaAprobacion;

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
