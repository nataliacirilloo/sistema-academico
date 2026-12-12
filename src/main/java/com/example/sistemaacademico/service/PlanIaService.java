package com.example.sistemaacademico.service;

import com.example.sistemaacademico.dto.BuscarPlanIaRequest;
import com.example.sistemaacademico.dto.EstadoIaResponse;
import com.example.sistemaacademico.dto.PlanBase;
import com.example.sistemaacademico.dto.PlanExtraido;
import com.example.sistemaacademico.dto.PlanIaResponse;
import com.example.sistemaacademico.entity.ConsultaIa;
import com.example.sistemaacademico.entity.TipoConsultaIa;
import com.example.sistemaacademico.entity.Usuario;
import com.example.sistemaacademico.exception.BusinessRuleException;
import com.example.sistemaacademico.exception.LimiteDiarioException;
import com.example.sistemaacademico.exception.ServicioIaException;
import com.example.sistemaacademico.repository.ConsultaIaRepository;
import com.example.sistemaacademico.util.Textos;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Obtiene planes de estudio con IA: buscándolos en la web por universidad y carrera o
 * leyendo el PDF oficial. Antes de consultar a la IA revisa el catálogo compartido, y cada
 * consulta real descuenta del límite diario del usuario. No abre transacciones largas: la
 * llamada al modelo puede tardar decenas de segundos.
 */
@Service
public class PlanIaService {

    static final long TAMANIO_MAXIMO_PDF = 10L * 1024 * 1024;
    private static final byte[] FIRMA_PDF = "%PDF-".getBytes(StandardCharsets.US_ASCII);
    private static final Pattern FUENTE = Pattern.compile("FUENTE:\\s*(https?://\\S+)", Pattern.CASE_INSENSITIVE);
    private static final String NO_ENCONTRADO = "NO_ENCONTRADO";

    private static final String REGLAS = """
            Reglas:
            - Transcribí todas las materias obligatorias del plan y las optativas que figuren con nombre propio.
            - anio: año de la carrera en que se cursa (1, 2, 3...).
            - cuatrimestre: 1 o 2; 0 si la materia es anual. Si el plan numera los cuatrimestres de corrido \
            (1 a 10), convertilos a año y cuatrimestre dentro del año.
            - codigo: el código que usa el plan. Si el plan no tiene códigos, dejalo vacío.
            - correlativas: lo que hay que tener aprobado o regularizado para cursar la materia. Usá los códigos \
            del plan; si no hay códigos, usá el nombre exacto de la materia.
            - No inventes materias, códigos ni correlativas: si un dato no figura en la fuente, dejalo vacío y \
            anotalo en observaciones.
            - Si la fuente no contiene un plan de estudios con materias, devolvé encontrado = false.
            """;

    private static final Map<String, Object> SCHEMA = schemaPlan();

    private final GeminiClient gemini;
    private final CatalogoPlanes catalogo;
    private final ConsultaIaRepository consultaIaRepository;
    private final CurrentUserService currentUserService;
    private final ObjectMapper objectMapper;
    private final int limiteDiario;
    private final ZoneId zonaHoraria;

    public PlanIaService(GeminiClient gemini, CatalogoPlanes catalogo, ConsultaIaRepository consultaIaRepository,
                         CurrentUserService currentUserService, ObjectMapper objectMapper,
                         @Value("${app.ia.limite-diario:5}") int limiteDiario,
                         @Value("${app.ia.zona-horaria:America/Argentina/Buenos_Aires}") String zonaHoraria) {
        this.gemini = gemini;
        this.catalogo = catalogo;
        this.consultaIaRepository = consultaIaRepository;
        this.currentUserService = currentUserService;
        this.objectMapper = objectMapper;
        this.limiteDiario = limiteDiario;
        this.zonaHoraria = ZoneId.of(zonaHoraria);
    }

    public EstadoIaResponse estado() {
        Usuario usuario = currentUserService.getCurrentUser();
        return new EstadoIaResponse(gemini.configurado(), limiteDiario, consultasRestantes(usuario));
    }

    public PlanIaResponse buscar(BuscarPlanIaRequest request) {
        String universidad = Textos.limpiar(request.universidad());
        String carrera = Textos.limpiar(request.carrera());
        Usuario usuario = currentUserService.getCurrentUser();

        Optional<PlanBase> conocido = catalogo.buscarCoincidencia(universidad, carrera);
        if (conocido.isPresent()) {
            return new PlanIaResponse(conocido.get(), true, consultasRestantes(usuario));
        }

        registrarConsulta(usuario, TipoConsultaIa.BUSQUEDA);
        String transcripcion = gemini.generarTextoConBusqueda(promptBusqueda(universidad, carrera));
        if (transcripcion.length() < 200 && transcripcion.contains(NO_ENCONTRADO)) {
            throw new BusinessRuleException("No encontramos el plan de " + carrera + " de " + universidad
                    + " publicado en internet. Probá con el nombre completo de la universidad o subí el PDF "
                    + "oficial del plan.");
        }
        JsonNode json = gemini.generarJson(List.of(GeminiClient.parteTexto(
                "A continuación hay un plan de estudios transcripto de la web. Convertilo al formato pedido.\n"
                        + REGLAS + "\nTranscripción:\n" + transcripcion)), SCHEMA);
        PlanBase plan = PlanIaNormalizador.normalizar(leer(json), universidad, carrera, fuente(transcripcion), null);

        // Si la IA identificó una carrera que ya estaba en el catálogo con otro nombre de búsqueda, se reutiliza
        Optional<PlanBase> existente = catalogo.buscarCoincidencia(plan.universidad(), plan.nombre());
        PlanBase guardado = existente.orElseGet(() -> catalogo.guardar(plan, TipoConsultaIa.BUSQUEDA,
                Textos.claveBusqueda(universidad, carrera), null, usuario.getId()));
        return new PlanIaResponse(guardado, false, consultasRestantes(usuario));
    }

    public PlanIaResponse leerPdf(MultipartFile archivo) {
        byte[] pdf = contenidoPdf(archivo);
        Usuario usuario = currentUserService.getCurrentUser();
        String hash = sha256(pdf);

        Optional<PlanBase> conocido = catalogo.buscarPorHashPdf(hash);
        if (conocido.isPresent()) {
            return new PlanIaResponse(conocido.get(), true, consultasRestantes(usuario));
        }

        registrarConsulta(usuario, TipoConsultaIa.PDF);
        JsonNode json = gemini.generarJson(List.of(
                GeminiClient.partePdf(pdf),
                GeminiClient.parteTexto("Este PDF es el plan de estudios de una carrera universitaria. "
                        + "Extraé el plan completo en el formato pedido, junto con la universidad y la carrera.\n"
                        + REGLAS)), SCHEMA);
        String nombreArchivo = Optional.ofNullable(archivo.getOriginalFilename()).orElse("plan.pdf");
        PlanBase plan = PlanIaNormalizador.normalizar(leer(json), null, null, null, nombreArchivo);
        PlanBase guardado = catalogo.guardar(plan, TipoConsultaIa.PDF, null, hash, usuario.getId());
        return new PlanIaResponse(guardado, false, consultasRestantes(usuario));
    }

    // ---------------------------------------------------------------- límite diario

    /** Verifica que la IA esté disponible y que el usuario tenga consultas, y descuenta una. */
    private void registrarConsulta(Usuario usuario, TipoConsultaIa tipo) {
        if (!gemini.configurado()) {
            throw new ServicioIaException("La lectura de planes con IA no está configurada en este servidor.");
        }
        if (consultasRestantes(usuario) <= 0) {
            throw new LimiteDiarioException("Usaste las " + limiteDiario + " consultas con IA de hoy. Mañana se "
                    + "renuevan; mientras tanto, los planes que ya están en el catálogo no consumen consultas.");
        }
        consultaIaRepository.save(new ConsultaIa(usuario.getId(), tipo, Instant.now()));
    }

    private int consultasRestantes(Usuario usuario) {
        Instant inicioDelDia = LocalDate.now(zonaHoraria).atStartOfDay(zonaHoraria).toInstant();
        long usadas = consultaIaRepository.countByUsuarioIdAndCreadoEnGreaterThanEqual(usuario.getId(), inicioDelDia);
        return (int) Math.max(0, limiteDiario - usadas);
    }

    // ---------------------------------------------------------------- utilidades

    private static byte[] contenidoPdf(MultipartFile archivo) {
        if (archivo == null || archivo.isEmpty()) {
            throw new BusinessRuleException("Seleccioná el PDF del plan de estudios.");
        }
        if (archivo.getSize() > TAMANIO_MAXIMO_PDF) {
            throw new BusinessRuleException("El PDF supera los 10 MB. Probá con una versión más liviana del plan.");
        }
        try {
            byte[] contenido = archivo.getBytes();
            if (contenido.length < FIRMA_PDF.length || !java.util.Arrays.equals(contenido, 0, FIRMA_PDF.length,
                    FIRMA_PDF, 0, FIRMA_PDF.length)) {
                throw new BusinessRuleException("El archivo no es un PDF válido.");
            }
            return contenido;
        } catch (IOException e) {
            throw new BusinessRuleException("No se pudo leer el archivo. Probá subirlo de nuevo.");
        }
    }

    private PlanExtraido leer(JsonNode json) {
        try {
            return objectMapper.treeToValue(json, PlanExtraido.class);
        } catch (JsonProcessingException | IllegalArgumentException e) {
            throw new ServicioIaException("La IA devolvió un plan con formato inválido. Probá de nuevo.", e);
        }
    }

    private static String fuente(String transcripcion) {
        Matcher matcher = FUENTE.matcher(transcripcion);
        return matcher.find() ? matcher.group(1) : null;
    }

    private static String sha256(byte[] contenido) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(contenido));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 no disponible", e);
        }
    }

    private static String promptBusqueda(String universidad, String carrera) {
        return "Buscá en internet el plan de estudios vigente de la carrera «" + carrera + "» de «" + universidad
                + "», preferentemente en el sitio oficial de la universidad, y abrí la página o el PDF del plan.\n"
                + "En la primera línea escribí la URL exacta de la fuente con el formato FUENTE: <url>.\n"
                + "Después transcribí el plan completo: para cada materia, código, nombre, año, cuatrimestre "
                + "(1, 2 o anual) y correlativas, junto con la universidad, la sigla, el nombre del plan y el título.\n"
                + REGLAS
                + "Si no encontrás el plan publicado, respondé únicamente " + NO_ENCONTRADO + ".";
    }

    /** Schema de Structured Outputs (subconjunto OpenAPI que acepta generationConfig.responseSchema). */
    private static Map<String, Object> schemaPlan() {
        Map<String, Object> texto = Map.of("type", "STRING");
        Map<String, Object> textoOpcional = Map.of("type", "STRING", "nullable", true);

        Map<String, Object> materia = Map.of(
                "type", "OBJECT",
                "properties", Map.of(
                        "codigo", textoOpcional,
                        "nombre", texto,
                        "anio", Map.of("type", "INTEGER", "description", "Año de la carrera, desde 1"),
                        "cuatrimestre", Map.of("type", "INTEGER", "description", "1 o 2; 0 si es anual"),
                        "correlativas", Map.of("type", "ARRAY", "items", texto,
                                "description", "Códigos (o nombres si el plan no tiene códigos) de las materias "
                                        + "que hay que tener para cursarla")),
                "required", List.of("nombre", "anio", "cuatrimestre", "correlativas"),
                "propertyOrdering", List.of("codigo", "nombre", "anio", "cuatrimestre", "correlativas"));

        Map<String, Object> propiedades = new LinkedHashMap<>();
        propiedades.put("encontrado", Map.of("type", "BOOLEAN",
                "description", "false si la fuente no contiene un plan de estudios con materias"));
        propiedades.put("universidad", texto);
        propiedades.put("sigla", Map.of("type", "STRING", "nullable", true,
                "description", "Sigla de la universidad, por ejemplo UBA o UTN"));
        propiedades.put("carrera", texto);
        propiedades.put("plan", Map.of("type", "STRING", "nullable", true,
                "description", "Identificación del plan, por ejemplo Plan 2023"));
        propiedades.put("titulo", Map.of("type", "STRING", "nullable", true, "description", "Título que otorga"));
        propiedades.put("duracionAnios", Map.of("type", "INTEGER", "nullable", true));
        propiedades.put("fuente", Map.of("type", "STRING", "nullable", true, "description", "URL de la fuente"));
        propiedades.put("observaciones", Map.of("type", "ARRAY", "items", texto,
                "description", "Datos que no figuran en la fuente o que no se pudieron determinar"));
        propiedades.put("materias", Map.of("type", "ARRAY", "items", materia));

        return Map.of(
                "type", "OBJECT",
                "properties", propiedades,
                "required", List.of("encontrado", "universidad", "carrera", "materias"),
                "propertyOrdering", List.copyOf(propiedades.keySet()));
    }
}
