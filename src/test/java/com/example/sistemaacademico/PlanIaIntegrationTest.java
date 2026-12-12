package com.example.sistemaacademico;

import com.example.sistemaacademico.repository.PlanCatalogoRepository;
import com.example.sistemaacademico.service.GeminiClient;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.startsWith;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyMap;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Búsqueda y lectura de planes con IA contra MySQL, con Gemini simulado: caché en el
 * catálogo compartido, límite diario por usuario y errores cuando la IA no está disponible.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = "app.ia.limite-diario=2")
class PlanIaIntegrationTest {

    private static final String UNIVERSIDAD_DE_PRUEBA = "Universidad de Prueba";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private PlanCatalogoRepository planCatalogoRepository;

    @MockBean
    private GeminiClient gemini;

    private String universidad;

    @BeforeEach
    void prepararGemini() throws Exception {
        universidad = UNIVERSIDAD_DE_PRUEBA + " " + UUID.randomUUID().toString().substring(0, 8);
        when(gemini.configurado()).thenReturn(true);
        when(gemini.generarTextoConBusqueda(anyString()))
                .thenReturn("FUENTE: https://www.prueba.edu.ar/datos/plan\nPlan de Ingeniería en Datos...");
        when(gemini.generarJson(anyList(), anyMap())).thenReturn(planGenerado(universidad));
    }

    @AfterEach
    void limpiarCatalogo() {
        planCatalogoRepository.deleteAll(planCatalogoRepository.findAll().stream()
                .filter(plan -> plan.getUniversidad().startsWith(UNIVERSIDAD_DE_PRUEBA))
                .toList());
    }

    @Test
    void busqueda_seGuardaEnElCatalogoYNoRepiteLaConsulta() throws Exception {
        String token = registrar();
        mockMvc.perform(get("/api/ia/estado").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.habilitada").value(true))
                .andExpect(jsonPath("$.consultasRestantes").value(2));

        String respuesta = buscar(token, universidad, "Ingeniería en Datos")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.desdeCatalogo").value(false))
                .andExpect(jsonPath("$.consultasRestantes").value(1))
                .andExpect(jsonPath("$.plan.origen").value("IA"))
                .andExpect(jsonPath("$.plan.fuente").value("https://www.prueba.edu.ar/datos/plan"))
                .andExpect(jsonPath("$.plan.materias", hasSize(3)))
                .andExpect(jsonPath("$.plan.notas[0]", startsWith("Plan generado automáticamente")))
                .andReturn().getResponse().getContentAsString();
        String slug = JsonPath.read(respuesta, "$.plan.slug");

        // Misma carrera escrita distinto: sale del catálogo, sin consultar a la IA ni descontar
        buscar(token, universidad.toUpperCase(), "ingenieria en datos")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.desdeCatalogo").value(true))
                .andExpect(jsonPath("$.plan.slug").value(slug))
                .andExpect(jsonPath("$.consultasRestantes").value(1));
        verify(gemini, times(1)).generarJson(anyList(), anyMap());

        // Queda en el catálogo público, se descarga en Excel y se importa como cualquier plan
        String sufijo = universidad.substring(UNIVERSIDAD_DE_PRUEBA.length() + 1);
        mockMvc.perform(get("/api/planes-base").param("q", "datos " + sufijo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].origen").value("IA"))
                .andExpect(jsonPath("$[0].cantidadMaterias").value(3));
        mockMvc.perform(get("/api/planes-base/" + slug + "/excel")).andExpect(status().isOk());
        mockMvc.perform(post("/api/planes-base/" + slug + "/importar").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.materiasCreadas").value(3));
    }

    @Test
    void limiteDiario_cortaEnLaConsultaQueLoSupera() throws Exception {
        String token = registrar();
        buscar(token, universidad, "Carrera Uno").andExpect(status().isOk());
        when(gemini.generarJson(anyList(), anyMap())).thenReturn(planGenerado(universidad + " B"));
        buscar(token, universidad, "Carrera Dos").andExpect(status().isOk())
                .andExpect(jsonPath("$.consultasRestantes").value(0));

        buscar(token, universidad, "Carrera Tres")
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.detail", containsString("2 consultas")));
        verify(gemini, times(2)).generarTextoConBusqueda(anyString());

        // Otro usuario tiene su propio cupo
        buscar(registrar(), universidad, "Carrera Tres").andExpect(status().isOk());
    }

    @Test
    void pdf_seValidaYSeCacheaPorContenido() throws Exception {
        String token = registrar();
        MockMultipartFile noPdf = new MockMultipartFile("file", "plan.pdf", "application/pdf",
                "no soy un pdf".getBytes(StandardCharsets.UTF_8));
        subirPdf(token, noPdf).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("El archivo no es un PDF válido."));

        MockMultipartFile pdf = new MockMultipartFile("file", "plan.pdf", "application/pdf",
                ("%PDF-1.7\n" + universidad).getBytes(StandardCharsets.UTF_8));
        subirPdf(token, pdf).andExpect(status().isOk())
                .andExpect(jsonPath("$.desdeCatalogo").value(false))
                .andExpect(jsonPath("$.plan.descripcion", containsString("PDF")));
        subirPdf(token, pdf).andExpect(status().isOk())
                .andExpect(jsonPath("$.desdeCatalogo").value(true))
                .andExpect(jsonPath("$.consultasRestantes").value(1));
        verify(gemini, times(1)).generarJson(anyList(), anyMap());
    }

    @Test
    void sinClave_respondeNoDisponibleSinDescontar() throws Exception {
        when(gemini.configurado()).thenReturn(false);
        String token = registrar();

        mockMvc.perform(get("/api/ia/estado").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.habilitada").value(false));
        buscar(token, universidad, "Medicina")
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.detail", containsString("no está configurada")));
        verify(gemini, never()).generarTextoConBusqueda(anyString());

        // El catálogo sigue respondiendo aunque no haya clave
        buscar(token, "UAI", "Ingeniería en Sistemas Informáticos")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.desdeCatalogo").value(true))
                .andExpect(jsonPath("$.plan.origen").value("CURADO"));
    }

    @Test
    void requiereSesionYDatosCompletos() throws Exception {
        mockMvc.perform(post("/api/ia/planes/buscar").contentType(MediaType.APPLICATION_JSON)
                .content("{\"universidad\":\"UBA\",\"carrera\":\"Medicina\"}")).andExpect(status().isUnauthorized());
        buscar(registrar(), " ", "Medicina")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Indicá la universidad."));
    }

    private ResultActions buscar(String token, String universidad, String carrera) throws Exception {
        String cuerpo = objectMapper.writeValueAsString(java.util.Map.of("universidad", universidad, "carrera", carrera));
        return mockMvc.perform(post("/api/ia/planes/buscar").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(cuerpo));
    }

    private ResultActions subirPdf(String token, MockMultipartFile archivo) throws Exception {
        return mockMvc.perform(multipart("/api/ia/planes/pdf").file(archivo).header("Authorization", "Bearer " + token));
    }

    private JsonNode planGenerado(String universidad) throws Exception {
        return objectMapper.readTree("""
                {"encontrado": true, "universidad": "%s", "sigla": null, "carrera": "Ingeniería en Datos",
                 "plan": "Plan 2024", "titulo": "Ingeniero en Datos", "duracionAnios": 2, "fuente": null,
                 "observaciones": ["La fuente no publica las correlativas de las optativas."],
                 "materias": [
                   {"codigo": "1", "nombre": "Programación I", "anio": 1, "cuatrimestre": 1, "correlativas": []},
                   {"codigo": "2", "nombre": "Programación II", "anio": 1, "cuatrimestre": 2,
                    "correlativas": ["Programación I"]},
                   {"codigo": "3", "nombre": "Bases de Datos", "anio": 2, "cuatrimestre": 1,
                    "correlativas": ["2", "99"]}
                 ]}
                """.formatted(universidad));
    }

    private String registrar() throws Exception {
        String email = "ia-" + UUID.randomUUID() + "@test.local";
        String body = "{\"nombre\":\"Ia\",\"apellido\":\"Test\",\"email\":\"" + email
                + "\",\"password\":\"clave-de-prueba\"}";
        String respuesta = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(respuesta, "$.token");
    }
}
