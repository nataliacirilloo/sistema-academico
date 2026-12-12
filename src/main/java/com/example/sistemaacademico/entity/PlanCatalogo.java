package com.example.sistemaacademico.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

/**
 * Plan generado con IA y compartido entre todos los usuarios: cada carrera o PDF se procesa
 * una sola vez. El plan completo se guarda como JSON; las columnas sueltas sirven para
 * listar y buscar sin deserializarlo.
 */
@Entity
@Data
@NoArgsConstructor
@Table(name = "plan_catalogo", indexes = @Index(name = "idx_plan_catalogo_clave", columnList = "claveBusqueda"))
public class PlanCatalogo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 160)
    private String slug;

    /** Universidad y carrera normalizadas tal como se buscaron (null si vino de un PDF). */
    @Column(length = 320)
    private String claveBusqueda;

    /** SHA-256 del PDF de origen, para no procesar dos veces el mismo archivo. */
    @Column(unique = true, length = 64)
    private String hashPdf;

    @Column(nullable = false)
    private String nombre;

    @Column(nullable = false)
    private String universidad;

    @Column(nullable = false, length = 20)
    private String sigla;

    private String plan;

    private String titulo;

    private int duracionAnios;

    private int cantidadMaterias;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TipoConsultaIa tipoOrigen;

    @Lob
    @Column(nullable = false, columnDefinition = "LONGTEXT")
    private String contenido;

    private Long creadoPorId;

    @Column(nullable = false)
    private Instant creadoEn;
}
