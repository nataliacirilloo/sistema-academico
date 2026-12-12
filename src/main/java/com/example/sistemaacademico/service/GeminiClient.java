package com.example.sistemaacademico.service;

import com.example.sistemaacademico.exception.ServicioIaException;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.stream.StreamSupport;

/**
 * Cliente REST mínimo de la API de Gemini (generateContent). La clave viaja en el header
 * x-goog-api-key, nunca en la URL, y no se registra en los logs.
 */
@Component
public class GeminiClient {

    private static final Logger log = LoggerFactory.getLogger(GeminiClient.class);
    private static final double TEMPERATURA = 0.1;
    private static final int LARGO_MAXIMO_LOG = 500;

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String modelo;

    public GeminiClient(ObjectMapper objectMapper,
                        @Value("${app.ia.gemini.api-key:}") String apiKey,
                        @Value("${app.ia.gemini.modelo:gemini-2.5-flash}") String modelo,
                        @Value("${app.ia.gemini.url-base:https://generativelanguage.googleapis.com/v1beta}") String urlBase,
                        @Value("${app.ia.gemini.timeout-segundos:120}") long timeoutSegundos) {
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build());
        factory.setReadTimeout(Duration.ofSeconds(timeoutSegundos));
        this.restClient = RestClient.builder().baseUrl(urlBase).requestFactory(factory).build();
        this.objectMapper = objectMapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.modelo = modelo;
    }

    public boolean configurado() {
        return !apiKey.isEmpty();
    }

    /** Respuesta en texto libre con acceso a Google Search y a las páginas que encuentre. */
    public String generarTextoConBusqueda(String prompt) {
        Map<String, Object> cuerpo = Map.of(
                "contents", List.of(Map.of("role", "user", "parts", List.of(parteTexto(prompt)))),
                "tools", List.of(Map.of("googleSearch", Map.of()), Map.of("urlContext", Map.of())),
                "generationConfig", Map.of("temperature", TEMPERATURA));
        return texto(enviar(cuerpo));
    }

    /** Respuesta JSON que respeta el schema dado (Structured Outputs). */
    public JsonNode generarJson(List<Map<String, Object>> partes, Map<String, Object> schema) {
        Map<String, Object> cuerpo = Map.of(
                "contents", List.of(Map.of("role", "user", "parts", partes)),
                "generationConfig", Map.of(
                        "temperature", TEMPERATURA,
                        "responseMimeType", "application/json",
                        "responseSchema", schema));
        String json = texto(enviar(cuerpo));
        try {
            return objectMapper.readTree(json);
        } catch (JsonProcessingException e) {
            throw new ServicioIaException("La IA devolvió una respuesta incompleta. Probá de nuevo.", e);
        }
    }

    public static Map<String, Object> parteTexto(String texto) {
        return Map.of("text", texto);
    }

    public static Map<String, Object> partePdf(byte[] pdf) {
        return Map.of("inlineData", Map.of(
                "mimeType", "application/pdf",
                "data", Base64.getEncoder().encodeToString(pdf)));
    }

    private JsonNode enviar(Map<String, Object> cuerpo) {
        if (!configurado()) {
            throw new ServicioIaException("La lectura de planes con IA no está configurada en este servidor.");
        }
        try {
            JsonNode respuesta = restClient.post()
                    .uri("/models/{modelo}:generateContent", modelo)
                    .header("x-goog-api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(cuerpo)
                    .retrieve()
                    .body(JsonNode.class);
            if (respuesta == null) {
                throw new ServicioIaException("La IA no devolvió ninguna respuesta. Probá de nuevo.");
            }
            return respuesta;
        } catch (HttpClientErrorException.TooManyRequests e) {
            throw new ServicioIaException(
                    "La IA recibió demasiadas consultas en este momento. Probá de nuevo en unos minutos.", e);
        } catch (RestClientResponseException e) {
            log.error("Gemini respondió {}: {}", e.getStatusCode().value(), recortar(e.getResponseBodyAsString()));
            throw new ServicioIaException("La IA no está disponible en este momento. Probá de nuevo más tarde.", e);
        } catch (ResourceAccessException e) {
            throw new ServicioIaException(
                    "La IA tardó demasiado en responder. Probá de nuevo o subí el PDF del plan.", e);
        }
    }

    /** Une el texto de la primera candidata, sin las partes de razonamiento interno. */
    private static String texto(JsonNode respuesta) {
        JsonNode candidata = respuesta.path("candidates").path(0);
        if (candidata.isMissingNode()) {
            String motivo = respuesta.path("promptFeedback").path("blockReason").asText("sin candidatas");
            log.warn("Gemini no devolvió candidatas: {}", motivo);
            throw new ServicioIaException("La IA no pudo procesar el pedido. Probá con otros datos o con el PDF.");
        }
        String finalizacion = candidata.path("finishReason").asText("");
        String texto = StreamSupport.stream(candidata.path("content").path("parts").spliterator(), false)
                .filter(parte -> !parte.path("thought").asBoolean(false))
                .map(parte -> parte.path("text").asText(""))
                .reduce("", String::concat)
                .trim();
        if (texto.isEmpty() || "MAX_TOKENS".equals(finalizacion)) {
            log.warn("Respuesta de Gemini vacía o cortada (finishReason={})", finalizacion);
            throw new ServicioIaException("La IA devolvió una respuesta incompleta. Probá de nuevo.");
        }
        return texto;
    }

    private static String recortar(String texto) {
        return texto == null || texto.length() <= LARGO_MAXIMO_LOG ? texto : texto.substring(0, LARGO_MAXIMO_LOG) + "…";
    }
}
