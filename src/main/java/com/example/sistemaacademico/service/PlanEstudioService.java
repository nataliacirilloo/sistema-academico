package com.example.sistemaacademico.service;

import com.example.sistemaacademico.dto.ImportacionPlanResponse;
import com.example.sistemaacademico.dto.ImportarPlanBaseRequest;
import com.example.sistemaacademico.dto.ImportarPlanBaseRequest.ProgresoMateria;
import com.example.sistemaacademico.dto.MateriaPlanBase;
import com.example.sistemaacademico.dto.PlanBase;
import com.example.sistemaacademico.entity.Carrera;
import com.example.sistemaacademico.entity.EstadoMateria;
import com.example.sistemaacademico.entity.Materia;
import com.example.sistemaacademico.entity.Usuario;
import com.example.sistemaacademico.exception.BusinessRuleException;
import com.example.sistemaacademico.repository.CarreraRepository;
import com.example.sistemaacademico.repository.MateriaRepository;
import lombok.RequiredArgsConstructor;
import org.apache.poi.EncryptedDocumentException;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Importa el plan de estudios desde la primera hoja de un Excel. La primera fila es
 * el encabezado y las columnas son: Año | Cuatrimestre | Código | Materia | Correlativas.
 * Las correlativas son códigos separados por coma o punto y coma ("-" o vacío = ninguna).
 * Reimportar sincroniza por código y conserva el estado y la nota de cada materia.
 */
@Service
@RequiredArgsConstructor
public class PlanEstudioService {

    private static final int COL_ANIO = 0;
    private static final int COL_CUATRIMESTRE = 1;
    private static final int COL_CODIGO = 2;
    private static final int COL_NOMBRE = 3;
    private static final int COL_CORRELATIVAS = 4;

    private static final int CREDITOS_POR_DEFECTO = 6;
    private static final int LARGO_MAXIMO_NOMBRE = 255;
    private static final String CARRERA_POR_DEFECTO = "Mi carrera";

    private final MateriaRepository materiaRepository;
    private final CarreraRepository carreraRepository;
    private final CurrentUserService currentUserService;
    private final AcademicTrackingService academicTrackingService;
    private final PlanBaseCatalogo planBaseCatalogo;

    private record FilaPlan(int numero, int anio, int cuatrimestre, String codigo, String nombre,
                            List<String> correlativas) {
    }

    @Transactional
    public ImportacionPlanResponse importarPlan(MultipartFile file, String nombreCarrera) {
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("Seleccioná un archivo Excel con el plan de estudios.");
        }
        List<FilaPlan> filas = leerFilas(file);
        if (filas.isEmpty()) {
            throw new BusinessRuleException("El archivo no tiene materias debajo del encabezado.");
        }

        Usuario usuario = currentUserService.getCurrentUser();
        Carrera carrera = obtenerOCrearCarrera(usuario, nombreCarrera);
        return sincronizarMaterias(carrera, filas, List.of());
    }

    /**
     * Copia un plan precargado a la cuenta del usuario (o lo actualiza si ya lo tenía) y
     * aplica el progreso opcional que cargó como invitado.
     */
    @Transactional
    public ImportacionPlanResponse importarPlanBase(String slug, ImportarPlanBaseRequest request) {
        PlanBase plan = planBaseCatalogo.obtener(slug);
        List<FilaPlan> filas = new ArrayList<>();
        for (int i = 0; i < plan.materias().size(); i++) {
            MateriaPlanBase materia = plan.materias().get(i);
            filas.add(new FilaPlan(i + 1, materia.anio(), materia.cuatrimestre(), materia.codigo(),
                    materia.nombre(), materia.correlativas()));
        }

        Usuario usuario = currentUserService.getCurrentUser();
        Carrera carrera = obtenerOCrearCarrera(usuario, plan.nombreCarrera());
        List<ProgresoMateria> progreso = request == null ? List.of() : request.progreso();
        return sincronizarMaterias(carrera, filas, progreso);
    }

    // ---------------------------------------------------------------- lectura del Excel

    private List<FilaPlan> leerFilas(MultipartFile file) {
        try (InputStream inputStream = file.getInputStream();
                Workbook workbook = WorkbookFactory.create(inputStream)) {
            Sheet sheet = workbook.getSheetAt(0);
            DataFormatter formatter = new DataFormatter();
            List<FilaPlan> filas = new ArrayList<>();
            Set<String> codigosVistos = new HashSet<>();

            for (Row row : sheet) {
                if (row.getRowNum() == 0) {
                    continue; // encabezado
                }
                FilaPlan fila = leerFila(row, formatter);
                if (fila == null) {
                    continue;
                }
                if (!codigosVistos.add(fila.codigo())) {
                    throw errorEnFila(fila.numero(), "el código " + fila.codigo() + " está repetido");
                }
                filas.add(fila);
            }
            return filas;
        } catch (IOException | IllegalArgumentException | EncryptedDocumentException e) {
            throw new BusinessRuleException("No se pudo leer el archivo: debe ser un Excel (.xlsx o .xls) válido.");
        }
    }

    /** Devuelve null si la fila está vacía. */
    private FilaPlan leerFila(Row row, DataFormatter formatter) {
        int numero = row.getRowNum() + 1;
        String anio = celda(row, COL_ANIO, formatter);
        String cuatrimestre = celda(row, COL_CUATRIMESTRE, formatter);
        String codigo = celda(row, COL_CODIGO, formatter);
        String nombre = celda(row, COL_NOMBRE, formatter);
        String correlativas = celda(row, COL_CORRELATIVAS, formatter);

        if (anio.isEmpty() && codigo.isEmpty() && nombre.isEmpty()) {
            return null;
        }
        if (nombre.isEmpty()) {
            throw errorEnFila(numero, "falta el nombre de la materia");
        }
        if (codigo.isEmpty()) {
            throw errorEnFila(numero, "falta el código de " + nombre);
        }

        Integer anioNumero = parsearEntero(anio);
        if (anioNumero == null || anioNumero < 1) {
            throw errorEnFila(numero, "el año \"" + anio + "\" no es válido");
        }

        return new FilaPlan(numero, anioNumero, parsearCuatrimestre(cuatrimestre, numero), codigo,
                recortar(nombre), parsearCorrelativas(correlativas));
    }

    private static String celda(Row row, int columna, DataFormatter formatter) {
        return formatter.formatCellValue(row.getCell(columna)).trim();
    }

    // Vacío o "Anual" se guarda como 0
    private static int parsearCuatrimestre(String valor, int numeroFila) {
        if (valor.isEmpty() || valor.equalsIgnoreCase("anual")) {
            return 0;
        }
        Integer cuatrimestre = parsearEntero(valor);
        if (cuatrimestre == null || cuatrimestre < 0) {
            throw errorEnFila(numeroFila, "el cuatrimestre \"" + valor + "\" no es válido");
        }
        return cuatrimestre;
    }

    private static List<String> parsearCorrelativas(String valor) {
        if (valor.isEmpty() || valor.equals("-")) {
            return List.of();
        }
        return Arrays.stream(valor.split("[,;]"))
                .map(String::trim)
                .filter(c -> !c.isEmpty())
                .distinct()
                .toList();
    }

    private static Integer parsearEntero(String valor) {
        try {
            double numero = Double.parseDouble(valor.replace(",", "."));
            return numero == Math.rint(numero) ? (int) numero : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static BusinessRuleException errorEnFila(int numeroFila, String detalle) {
        return new BusinessRuleException("Fila " + numeroFila + ": " + detalle + ".");
    }

    // ---------------------------------------------------------------- persistencia

    private Carrera obtenerOCrearCarrera(Usuario usuario, String nombreCarrera) {
        String nombre = nombreCarrera == null ? "" : recortar(nombreCarrera.trim().replaceAll("\\s+", " "));
        if (nombre.isEmpty()) {
            return carreraRepository.findFirstByUsuarioIdOrderByIdDesc(usuario.getId())
                    .orElseGet(() -> crearCarrera(usuario, CARRERA_POR_DEFECTO));
        }
        return carreraRepository.findByUsuarioIdAndNombre(usuario.getId(), nombre)
                .orElseGet(() -> crearCarrera(usuario, nombre));
    }

    private Carrera crearCarrera(Usuario usuario, String nombre) {
        Carrera carrera = new Carrera();
        carrera.setNombre(nombre);
        carrera.setUsuario(usuario);
        return carreraRepository.save(carrera);
    }

    private ImportacionPlanResponse sincronizarMaterias(Carrera carrera, List<FilaPlan> filas,
                                                        List<ProgresoMateria> progreso) {
        // Las materias heredadas sin código no se pueden emparejar con el archivo: se reemplazan
        Map<String, Materia> existentes = new LinkedHashMap<>();
        List<Materia> eliminadas = new ArrayList<>();
        for (Materia materia : materiaRepository.findByCarreraId(carrera.getId())) {
            if (materia.getCodigo() == null || materia.getCodigo().isBlank()) {
                eliminadas.add(materia);
            } else {
                existentes.put(materia.getCodigo(), materia);
            }
        }

        // Pase 1: crear o actualizar cada materia del archivo
        Map<String, Materia> porCodigo = new HashMap<>();
        int creadas = 0;
        for (FilaPlan fila : filas) {
            Materia materia = existentes.remove(fila.codigo());
            if (materia == null) {
                materia = new Materia();
                materia.setCarrera(carrera);
                materia.setCodigo(fila.codigo());
                materia.setCreditos(CREDITOS_POR_DEFECTO);
                materia.setEstado(EstadoMateria.PENDIENTE);
                creadas++;
            }
            materia.setNombre(fila.nombre());
            materia.setAnio(fila.anio());
            materia.setCuatrimestre(fila.cuatrimestre());
            porCodigo.put(fila.codigo(), materia);
        }

        // Pase 2: enlazar correlativas (reemplaza las que tuviera de una importación anterior)
        List<String> advertencias = new ArrayList<>();
        for (FilaPlan fila : filas) {
            Materia materia = porCodigo.get(fila.codigo());
            materia.getCorrelativas().clear();
            for (String codigoCorrelativa : fila.correlativas()) {
                Materia correlativa = porCodigo.get(codigoCorrelativa);
                if (correlativa == null || correlativa == materia) {
                    advertencias.add("Fila " + fila.numero() + ": se ignoró la correlativa " + codigoCorrelativa
                            + " de " + fila.nombre() + " porque no es otra materia del plan.");
                } else {
                    materia.getCorrelativas().add(correlativa);
                }
            }
        }

        // Las materias que ya no figuran en el archivo se eliminan. Las que quedan solo
        // pueden apuntar a materias del archivo, así que no quedan referencias colgadas.
        eliminadas.addAll(existentes.values());
        materiaRepository.saveAll(porCodigo.values());
        materiaRepository.deleteAll(eliminadas);

        advertencias.addAll(academicTrackingService.aplicarProgreso(porCodigo, progreso));
        academicTrackingService.recalcularEstados(new ArrayList<>(porCodigo.values()));

        return ImportacionPlanResponse.builder()
                .carreraId(carrera.getId())
                .carrera(carrera.getNombre())
                .materiasCreadas(creadas)
                .materiasActualizadas(filas.size() - creadas)
                .materiasEliminadas(eliminadas.size())
                .advertencias(advertencias)
                .build();
    }

    private static String recortar(String texto) {
        return texto.length() > LARGO_MAXIMO_NOMBRE ? texto.substring(0, LARGO_MAXIMO_NOMBRE) : texto;
    }
}
