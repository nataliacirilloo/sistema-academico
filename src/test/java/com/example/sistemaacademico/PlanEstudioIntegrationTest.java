package com.example.sistemaacademico;

import com.jayway.jsonpath.JsonPath;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Flujo completo contra MySQL (base sistema_academico_test): importación por
 * usuario, aislamiento entre usuarios, notas, reimportación y borrado.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PlanEstudioIntegrationTest {

    private static final String CARRERA = "Ingeniería en Sistemas";

    // Año, Cuatrimestre, Código, Materia, Correlativas
    private static final String[][] PLAN = {
            { "1", "1", "01", "Matemática I", "" },
            { "1", "1", "02", "Programación I", "-" },
            { "1", "2", "03", "Matemática II", "01" },
            { "2", "1", "04", "Programación II", "01, 02" },
    };

    private static final String[][] PLAN_REVISADO = {
            { "1", "1", "01", "Matemática I", "" },
            { "1", "1", "02", "Programación I", "" },
            { "1", "2", "03", "Matemática II", "01" },
            { "2", "2", "05", "Bases de Datos", "02; 99" },
    };

    @Autowired
    private MockMvc mockMvc;

    @Test
    void flujoCompletoMultiUsuario() throws Exception {
        String ana = registrar("Ana");
        String beto = registrar("Beto");

        // El mismo plan con los mismos códigos se importa para dos usuarios sin colisiones
        importar(ana, PLAN, CARRERA).andExpect(status().isOk())
                .andExpect(jsonPath("$.materiasCreadas").value(4))
                .andExpect(jsonPath("$.carrera").value(CARRERA));
        importar(beto, PLAN, CARRERA).andExpect(status().isOk())
                .andExpect(jsonPath("$.materiasCreadas").value(4));

        // Correlativas evaluadas desde la importación
        String materias = contenido(get("/api/materias"), ana);
        assertEstado(materias, "01", "PENDIENTE");
        assertEstado(materias, "03", "BLOQUEADA");
        assertEstado(materias, "04", "BLOQUEADA");
        long mat1 = idDe(materias, "01");
        long prog1 = idDe(materias, "02");

        // Otro usuario no puede ver, modificar ni borrar la materia
        mockMvc.perform(patch("/api/materias/" + mat1).header("Authorization", "Bearer " + beto)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"estado\":\"APROBADA\",\"nota\":9}"))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/materias/" + mat1).header("Authorization", "Bearer " + beto))
                .andExpect(status().isNotFound());

        // Notas: rango, coherencia con el estado y aplazos
        actualizar(ana, mat1, "{\"estado\":\"APROBADA\",\"nota\":11}").andExpect(status().isBadRequest());
        actualizar(ana, mat1, "{\"estado\":\"APROBADA\",\"nota\":7.5}").andExpect(status().isBadRequest());
        actualizar(ana, mat1, "{\"estado\":\"APROBADA\",\"nota\":2}").andExpect(status().isBadRequest());
        actualizar(ana, mat1, "{\"estado\":\"BLOQUEADA\"}").andExpect(status().isBadRequest());
        actualizar(ana, prog1, "{\"nota\":2}").andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("PENDIENTE"));
        mockMvc.perform(put("/api/materias/" + mat1 + "/estado").header("Authorization", "Bearer " + ana)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"estado\":\"APROBADA\",\"nota\":8}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nota").value(8));

        materias = contenido(get("/api/materias"), ana);
        assertEstado(materias, "03", "PENDIENTE");
        assertEstado(materias, "04", "BLOQUEADA");
        long prog2 = idDe(materias, "04");
        actualizar(ana, prog2, "{\"estado\":\"CURSANDO\"}").andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/materias/dashboard").header("Authorization", "Bearer " + ana))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalMaterias").value(4))
                .andExpect(jsonPath("$.porcentajeAvance").value(25.0))
                .andExpect(jsonPath("$.promedioSinAplazos").value(8.0))
                .andExpect(jsonPath("$.promedioConAplazos").value(5.0))
                .andExpect(jsonPath("$.cantidadAplazos").value(1))
                .andExpect(jsonPath("$.materiasPorEstado.APROBADA").value(1))
                .andExpect(jsonPath("$.materiasPorEstado.BLOQUEADA").value(1));

        // El otro usuario no ve el progreso de Ana
        mockMvc.perform(get("/api/materias/dashboard").header("Authorization", "Bearer " + beto))
                .andExpect(jsonPath("$.materiasAprobadas").value(0));

        // Reimportar sincroniza por código y conserva estado y nota
        importar(ana, PLAN_REVISADO, CARRERA).andExpect(status().isOk())
                .andExpect(jsonPath("$.materiasCreadas").value(1))
                .andExpect(jsonPath("$.materiasActualizadas").value(3))
                .andExpect(jsonPath("$.materiasEliminadas").value(1))
                .andExpect(jsonPath("$.advertencias", hasSize(1)));

        materias = contenido(get("/api/materias"), ana);
        assertEstado(materias, "01", "APROBADA");
        assertEstado(materias, "05", "BLOQUEADA");
        assertEquals(4, (Integer) JsonPath.read(materias, "$.length()"));

        mockMvc.perform(get("/api/carreras").header("Authorization", "Bearer " + ana))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].cantidadMaterias").value(4));

        // Borrar una correlativa desbloquea a la materia que dependía de ella
        mockMvc.perform(delete("/api/materias/" + prog1).header("Authorization", "Bearer " + ana))
                .andExpect(status().isNoContent());
        materias = contenido(get("/api/materias"), ana);
        assertEstado(materias, "05", "PENDIENTE");

        // Archivo que no es Excel
        mockMvc.perform(multipart("/api/plan/upload")
                        .file(new MockMultipartFile("file", "plan.xlsx", "application/octet-stream", "hola".getBytes()))
                        .header("Authorization", "Bearer " + ana))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").exists());
    }

    @Test
    void autenticacion_respondeCodigosQueElFrontendPuedeInterpretar() throws Exception {
        String token = registrar("Carla");
        String email = JsonPath.read(new String(java.util.Base64.getUrlDecoder()
                .decode(token.split("\\.")[1])), "$.sub");
        String nombre = JsonPath.read(new String(java.util.Base64.getUrlDecoder()
                .decode(token.split("\\.")[1]), java.nio.charset.StandardCharsets.UTF_8), "$.nombre");
        assertEquals("Carla", nombre);

        // Sin token o con token inválido: 401
        mockMvc.perform(get("/api/materias")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/materias").header("Authorization", "Bearer token-invalido"))
                .andExpect(status().isUnauthorized());

        // Contraseña incorrecta: 401 con mensaje
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"otra-clave\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Email o contraseña incorrectos."));

        // Email repetido: 400 con mensaje
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nombre\":\"Carla\",\"apellido\":\"Test\",\"email\":\"" + email
                                + "\",\"password\":\"clave-de-prueba\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("El email ya está registrado."));
    }

    @Test
    void planesPrecargados_sonPublicosYSeImportanConElProgresoDelInvitado() throws Exception {
        String slug = "ingenieria-sistemas-informaticos-uai";

        // Catálogo y detalle sin sesión
        mockMvc.perform(get("/api/planes-base")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.slug == '" + slug + "')].cantidadMaterias").value(52));
        mockMvc.perform(get("/api/planes-base/" + slug)).andExpect(status().isOk())
                .andExpect(jsonPath("$.materias", hasSize(52)))
                .andExpect(jsonPath("$.fuente").exists());
        mockMvc.perform(get("/api/planes-base/no-existe")).andExpect(status().isNotFound());

        // Importar sí requiere sesión
        mockMvc.perform(post("/api/planes-base/" + slug + "/importar")).andExpect(status().isUnauthorized());

        // Progreso del modo invitado: 01 aprobada con 9, 10 aprobada con 7, 11 cursando, y una
        // entrada incoherente (22 aprobada sin su correlativa 11 aprobada)
        String token = registrar("Dana");
        String progreso = "{\"progreso\":["
                + "{\"codigo\":\"01\",\"estado\":\"APROBADA\",\"nota\":9},"
                + "{\"codigo\":\"10\",\"estado\":\"APROBADA\",\"nota\":7},"
                + "{\"codigo\":\"11\",\"estado\":\"CURSANDO\"},"
                + "{\"codigo\":\"22\",\"estado\":\"APROBADA\",\"nota\":8}]}";
        mockMvc.perform(post("/api/planes-base/" + slug + "/importar").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(progreso))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.carrera").value("Ingeniería en Sistemas Informáticos (UAI)"))
                .andExpect(jsonPath("$.materiasCreadas").value(52))
                .andExpect(jsonPath("$.advertencias", hasSize(1)));

        String materias = contenido(get("/api/materias"), token);
        assertEstado(materias, "11", "CURSANDO");
        assertEstado(materias, "22", "BLOQUEADA");
        assertEstado(materias, "06", "BLOQUEADA");
        assertEquals(List.of(List.of("29", "37", "41")),
                JsonPath.read(materias, "$[?(@.codigo == '44')].correlativas"));
        mockMvc.perform(get("/api/materias/dashboard").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.materiasAprobadas").value(2))
                .andExpect(jsonPath("$.promedioSinAplazos").value(8.0));

        // Volver a importarlo sin cuerpo conserva el progreso
        mockMvc.perform(post("/api/planes-base/" + slug + "/importar").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.materiasCreadas").value(0));
        assertEstado(contenido(get("/api/materias"), token), "01", "APROBADA");
    }

    @Test
    void plantillaExcel_esPublicaYElImportadorLaAcepta() throws Exception {
        byte[] plantilla = mockMvc.perform(get("/api/planes/plantilla-excel"))
                .andExpect(status().isOk())
                .andExpect(header()
                        .string("Content-Disposition", containsString("plantilla-plan-de-estudios.xlsx")))
                .andReturn().getResponse().getContentAsByteArray();

        try (Workbook workbook = new XSSFWorkbook(new ByteArrayInputStream(plantilla))) {
            Row header = workbook.getSheetAt(0).getRow(0);
            List<String> columnas = new ArrayList<>();
            header.forEach(celda -> columnas.add(celda.getStringCellValue()));
            assertEquals(List.of("Año", "Cuatrimestre", "Código", "Materia", "Correlativas"), columnas);
        }

        String token = registrar("Eli");
        mockMvc.perform(multipart("/api/plan/upload")
                        .file(new MockMultipartFile("file", "plantilla.xlsx", "application/octet-stream", plantilla))
                        .param("carrera", "Desde plantilla")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.materiasCreadas").value(6))
                .andExpect(jsonPath("$.advertencias", hasSize(0)));
    }

    // ---------------------------------------------------------------- helpers

    private String registrar(String nombre) throws Exception {
        String email = nombre.toLowerCase() + "-" + UUID.randomUUID() + "@test.local";
        String body = "{\"nombre\":\"" + nombre + "\",\"apellido\":\"Test\",\"email\":\"" + email
                + "\",\"password\":\"clave-de-prueba\"}";
        String respuesta = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(respuesta, "$.token");
    }

    private ResultActions importar(String token, String[][] plan, String carrera) throws Exception {
        MockMultipartFile archivo = new MockMultipartFile("file", "plan.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", excel(plan));
        return mockMvc.perform(multipart("/api/plan/upload").file(archivo)
                .param("carrera", carrera)
                .header("Authorization", "Bearer " + token));
    }

    private ResultActions actualizar(String token, long materiaId, String json) throws Exception {
        return mockMvc.perform(patch("/api/materias/" + materiaId)
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private String contenido(MockHttpServletRequestBuilder request, String token) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
    }

    private static long idDe(String materiasJson, String codigo) {
        Number id = JsonPath.<List<Number>>read(materiasJson, "$[?(@.codigo == '" + codigo + "')].id").get(0);
        return id.longValue();
    }

    private static void assertEstado(String materiasJson, String codigo, String estado) {
        List<String> estados = JsonPath.read(materiasJson, "$[?(@.codigo == '" + codigo + "')].estado");
        assertEquals(List.of(estado), estados, "estado de " + codigo);
    }

    private static byte[] excel(String[][] filas) throws IOException {
        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Plan");
            String[] encabezado = { "Año", "Cuatrimestre", "Código", "Materia", "Correlativas" };
            Row header = sheet.createRow(0);
            for (int i = 0; i < encabezado.length; i++) {
                header.createCell(i).setCellValue(encabezado[i]);
            }
            for (int r = 0; r < filas.length; r++) {
                Row row = sheet.createRow(r + 1);
                row.createCell(0).setCellValue(Integer.parseInt(filas[r][0]));
                row.createCell(1).setCellValue(Integer.parseInt(filas[r][1]));
                for (int c = 2; c < filas[r].length; c++) {
                    row.createCell(c).setCellValue(filas[r][c]);
                }
            }
            workbook.write(out);
            return out.toByteArray();
        }
    }
}
