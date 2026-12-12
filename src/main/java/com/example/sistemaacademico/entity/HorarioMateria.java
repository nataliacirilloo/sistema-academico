package com.example.sistemaacademico.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.LocalTime;

/** Bloque semanal de cursada de una materia (por ejemplo, lunes de 18:30 a 22:00, comisión A). */
@Entity
@Table(name = "horario_materia")
@Getter
@Setter
@NoArgsConstructor
public class HorarioMateria {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Al borrar la materia (o reimportar el plan) se borran sus horarios
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "materia_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Materia materia;

    /** 1 = lunes … 6 = sábado. */
    @Column(nullable = false)
    private Integer diaSemana;

    @Column(nullable = false)
    private LocalTime horaInicio;

    @Column(nullable = false)
    private LocalTime horaFin;

    @Column(length = 40)
    private String comision;
}
