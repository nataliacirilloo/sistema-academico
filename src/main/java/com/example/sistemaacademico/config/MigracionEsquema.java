package com.example.sistemaacademico.config;

import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Ajustes de esquema que "ddl-auto=update" no hace solo: cambiar el tipo de una columna
 * existente o quitarle el NOT NULL. Cada paso es idempotente y se puede correr siempre.
 */
@Component
@RequiredArgsConstructor
public class MigracionEsquema implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(MigracionEsquema.class);

    private final JdbcTemplate jdbc;

    @Override
    public void run(ApplicationArguments args) {
        // Los estados nuevos no entran en la columna ENUM que creó Hibernate con la lista anterior
        if ("enum".equalsIgnoreCase(columna("materia", "estado", "DATA_TYPE"))) {
            jdbc.execute("ALTER TABLE materia MODIFY estado VARCHAR(32)");
            log.info("materia.estado pasó a VARCHAR(32)");
        }
        int habilitadas = jdbc.update(
                "UPDATE materia SET estado = 'HABILITADA' WHERE estado = 'PENDIENTE' OR estado IS NULL");
        // La nota solo existe en materias aprobadas
        int notas = jdbc.update("UPDATE materia SET nota = NULL WHERE nota IS NOT NULL AND estado <> 'APROBADA'");
        if (columna("materia", "fecha_aprobacion", "DATA_TYPE") != null) {
            jdbc.update("UPDATE materia SET fecha_aprobacion = NULL "
                    + "WHERE fecha_aprobacion IS NOT NULL AND estado <> 'APROBADA'");
        }
        if (habilitadas + notas > 0) {
            log.info("Estados migrados: {} pendientes a HABILITADA, {} notas fuera de APROBADA", habilitadas, notas);
        }

        // Las cuentas de Google no tienen contraseña
        if ("NO".equalsIgnoreCase(columna("usuario", "password", "IS_NULLABLE"))) {
            jdbc.execute("ALTER TABLE usuario MODIFY password VARCHAR(255) NULL");
        }
        if (columna("usuario", "auth_provider", "DATA_TYPE") != null) {
            jdbc.update("UPDATE usuario SET auth_provider = 'LOCAL' WHERE auth_provider IS NULL");
        }
    }

    private String columna(String tabla, String nombre, String atributo) {
        List<String> valores = jdbc.queryForList(
                "SELECT " + atributo + " FROM information_schema.COLUMNS "
                        + "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?",
                String.class, tabla, nombre);
        return valores.isEmpty() ? null : valores.get(0);
    }
}
