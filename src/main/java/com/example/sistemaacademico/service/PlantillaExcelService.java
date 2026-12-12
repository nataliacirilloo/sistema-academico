package com.example.sistemaacademico.service;

import com.example.sistemaacademico.dto.PlanBase;
import org.apache.poi.ss.usermodel.BorderStyle;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.List;

/**
 * Genera la plantilla Excel con el formato exacto que espera el importador:
 * primera hoja con encabezado y columnas Año | Cuatrimestre | Código | Materia | Correlativas.
 */
@Service
public class PlantillaExcelService {

    public static final String NOMBRE_ARCHIVO = "plantilla-plan-de-estudios.xlsx";

    static final String[] ENCABEZADO = { "Año", "Cuatrimestre", "Código", "Materia", "Correlativas" };
    private static final int[] ANCHOS = { 8, 14, 10, 42, 18 };
    private static final int COL_CUATRIMESTRE = 1;
    private static final int COL_CODIGO = 2;
    private static final int COL_CORRELATIVAS = 4;

    // Año, Cuatrimestre (1, 2 o Anual), Código, Materia, Correlativas
    private static final Object[][] EJEMPLO = {
            { 1, 1, "101", "Análisis Matemático I", "-" },
            { 1, 1, "102", "Programación I", "-" },
            { 1, 2, "103", "Análisis Matemático II", "101" },
            { 1, 2, "104", "Programación II", "102" },
            { 2, "Anual", "201", "Inglés Técnico", "-" },
            { 2, 1, "202", "Estructuras de Datos", "102, 104" },
    };

    private static final List<String> INSTRUCCIONES = List.of(
            "Cómo completar la plantilla",
            "",
            "1. Cargá una materia por fila en la primera hoja, debajo del encabezado. No cambies el orden de las columnas.",
            "2. Año: número entero desde 1.",
            "3. Cuatrimestre: 1, 2 o Anual (vacío también se toma como anual).",
            "4. Código: identificador único de la materia dentro del plan (por ejemplo 101 o 05).",
            "5. Materia: nombre completo.",
            "6. Correlativas: códigos de las materias que hay que aprobar antes, separados por coma. Usá - si no tiene.",
            "",
            "Al importar de nuevo un plan se actualizan las materias por código y se conservan los estados y notas cargados.",
            "Si descargaste la plantilla de ejemplo, borrá esas filas antes de cargar tu carrera.");

    public byte[] generar() {
        return escribir(EJEMPLO);
    }

    /** Un plan del catálogo en el formato del importador, para corregirlo y volver a subirlo. */
    public byte[] generarPlan(PlanBase plan) {
        Object[][] filas = plan.materias().stream()
                .map(m -> new Object[] {
                        m.anio(),
                        m.cuatrimestre() == 0 ? "Anual" : m.cuatrimestre(),
                        m.codigo(),
                        m.nombre(),
                        m.correlativas().isEmpty() ? "-" : String.join(", ", m.correlativas()) })
                .toArray(Object[][]::new);
        return escribir(filas);
    }

    private byte[] escribir(Object[][] filas) {
        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            crearHojaPlan(workbook, filas);
            crearHojaInstrucciones(workbook);
            workbook.write(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo generar la plantilla", e);
        }
    }

    private void crearHojaPlan(Workbook workbook, Object[][] filas) {
        Sheet sheet = workbook.createSheet("Plan de estudios");
        CellStyle encabezado = estiloEncabezado(workbook);
        CellStyle texto = workbook.createCellStyle();
        texto.setDataFormat(workbook.createDataFormat().getFormat("@"));

        Row header = sheet.createRow(0);
        for (int i = 0; i < ENCABEZADO.length; i++) {
            header.createCell(i).setCellValue(ENCABEZADO[i]);
            header.getCell(i).setCellStyle(encabezado);
            sheet.setColumnWidth(i, ANCHOS[i] * 256);
        }
        // Código y correlativas como texto para que Excel no convierta "05" en 5
        sheet.setDefaultColumnStyle(COL_CODIGO, texto);
        sheet.setDefaultColumnStyle(COL_CORRELATIVAS, texto);
        sheet.setDefaultColumnStyle(COL_CUATRIMESTRE, texto);

        for (int r = 0; r < filas.length; r++) {
            Row row = sheet.createRow(r + 1);
            for (int c = 0; c < filas[r].length; c++) {
                Object valor = filas[r][c];
                if (valor instanceof Integer numero) {
                    row.createCell(c).setCellValue(numero);
                } else {
                    row.createCell(c).setCellValue((String) valor);
                    row.getCell(c).setCellStyle(texto);
                }
            }
        }
        sheet.createFreezePane(0, 1);
    }

    private void crearHojaInstrucciones(Workbook workbook) {
        Sheet sheet = workbook.createSheet("Instrucciones");
        Font negrita = workbook.createFont();
        negrita.setBold(true);
        CellStyle titulo = workbook.createCellStyle();
        titulo.setFont(negrita);

        for (int i = 0; i < INSTRUCCIONES.size(); i++) {
            sheet.createRow(i).createCell(0).setCellValue(INSTRUCCIONES.get(i));
        }
        sheet.getRow(0).getCell(0).setCellStyle(titulo);
        sheet.setColumnWidth(0, 110 * 256);
    }

    private static CellStyle estiloEncabezado(Workbook workbook) {
        Font negrita = workbook.createFont();
        negrita.setBold(true);
        CellStyle estilo = workbook.createCellStyle();
        estilo.setFont(negrita);
        estilo.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
        estilo.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        estilo.setBorderBottom(BorderStyle.THIN);
        return estilo;
    }
}
