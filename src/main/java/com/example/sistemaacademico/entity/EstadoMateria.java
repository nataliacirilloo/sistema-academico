package com.example.sistemaacademico.entity;

import java.util.EnumSet;
import java.util.Set;

/**
 * Estado de una materia para el alumno. HABILITADA y BLOQUEADA los calcula el sistema según
 * las correlativas; el resto los elige el alumno.
 */
public enum EstadoMateria {
    /** Final aprobado: único estado con nota. Cuenta para el promedio. */
    APROBADA,
    /** Cursada regularizada: falta el final. */
    CURSADA_APROBADA,
    CURSANDO,
    RECUPERATORIO,
    /** Preparando el final como libre. */
    RENDIR_LIBRE,
    /** Planificada para la próxima inscripción. */
    PROXIMO_CUATRIMESTRE,
    /** Calculado: tiene todas las correlativas regularizadas o aprobadas. */
    HABILITADA,
    /** Calculado: le faltan correlativas. */
    BLOQUEADA;

    /** Estados que asigna el motor de correlativas. */
    public static final Set<EstadoMateria> CALCULADOS = EnumSet.of(HABILITADA, BLOQUEADA);

    /** Estados que exigen tener las correlativas al menos regularizadas. */
    public static final Set<EstadoMateria> REQUIEREN_REGULARES =
            EnumSet.of(CURSADA_APROBADA, CURSANDO, RECUPERATORIO, RENDIR_LIBRE);

    /** Estados en los que la materia admite horarios de cursada. */
    public static final Set<EstadoMateria> CON_HORARIOS = EnumSet.of(CURSANDO, PROXIMO_CUATRIMESTRE);

    /** Una correlativa en este estado ya habilita cursar las materias que dependen de ella. */
    public boolean esRegular() {
        return this == APROBADA || this == CURSADA_APROBADA;
    }
}
