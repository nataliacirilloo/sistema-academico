package com.example.sistemaacademico.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

/** Una llamada real al modelo de IA; se cuentan por usuario y por día para aplicar el límite. */
@Entity
@Data
@NoArgsConstructor
@Table(name = "consulta_ia", indexes = @Index(name = "idx_consulta_ia_usuario_fecha",
        columnList = "usuarioId, creadoEn"))
public class ConsultaIa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long usuarioId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TipoConsultaIa tipo;

    @Column(nullable = false)
    private Instant creadoEn;

    public ConsultaIa(Long usuarioId, TipoConsultaIa tipo, Instant creadoEn) {
        this.usuarioId = usuarioId;
        this.tipo = tipo;
        this.creadoEn = creadoEn;
    }
}
