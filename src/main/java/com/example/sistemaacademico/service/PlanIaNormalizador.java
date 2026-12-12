package com.example.sistemaacademico.service;

import com.example.sistemaacademico.dto.MateriaPlanBase;
import com.example.sistemaacademico.dto.PlanBase;
import com.example.sistemaacademico.dto.PlanExtraido;
import com.example.sistemaacademico.dto.PlanExtraido.MateriaExtraida;
import com.example.sistemaacademico.exception.BusinessRuleException;
import com.example.sistemaacademico.exception.ServicioIaException;
import com.example.sistemaacademico.util.Textos;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Convierte lo que devuelve la IA en un plan válido para el catálogo. No confía en la
 * respuesta: recorta textos, asigna códigos faltantes o repetidos, resuelve correlativas
 * escritas por nombre, descarta las que no existen y corta ciclos. Todo lo que corrige
 * queda anotado en las notas del plan.
 */
final class PlanIaNormalizador {

    static final String AVISO_IA = "Plan generado automáticamente con IA: revisá las materias y las correlativas "
            + "con el plan oficial antes de confiar en él.";

    private static final int MAXIMO_MATERIAS = 150;
    private static final int MAXIMO_ANIOS = 10;
    private static final int LARGO_NOMBRE = 200;
    private static final int LARGO_CODIGO = 20;
    private static final int LARGO_SIGLA = 12;
    private static final int MAXIMO_OBSERVACIONES = 5;
    private static final int LARGO_OBSERVACION = 300;
    private static final Pattern URL_VALIDA = Pattern.compile("https?://[^\\s\"<>]+");
    private static final Set<String> CONECTORES = Set.of("de", "del", "la", "las", "los", "el", "y", "en");

    private PlanIaNormalizador() {
    }

    private record MateriaTemporal(String codigo, String nombre, int anio, int cuatrimestre, List<String> correlativas) {
    }

    /**
     * @param universidadBuscada y carreraBuscada completan lo que la IA no informe (null si vino de un PDF)
     * @param fuenteAlternativa  URL a usar si la IA no devolvió una válida
     * @param nombrePdf          archivo de origen, o null si fue una búsqueda web
     */
    static PlanBase normalizar(PlanExtraido extraido, String universidadBuscada, String carreraBuscada,
                               String fuenteAlternativa, String nombrePdf) {
        if (extraido == null || !Boolean.TRUE.equals(extraido.encontrado())
                || extraido.materias() == null || extraido.materias().isEmpty()) {
            throw new BusinessRuleException(nombrePdf != null
                    ? "No encontramos un plan de estudios con materias en ese PDF."
                    : "No encontramos el plan de esa carrera publicado en internet. Probá con el nombre completo "
                    + "de la universidad o subí el PDF oficial del plan.");
        }
        String carrera = primeroConTexto(extraido.carrera(), carreraBuscada);
        if (carrera == null) {
            throw new BusinessRuleException("No pudimos identificar la carrera del plan.");
        }
        String universidad = primeroConTexto(extraido.universidad(), universidadBuscada);
        if (universidad == null) {
            universidad = "Universidad sin identificar";
        }

        List<String> avisos = new ArrayList<>();
        List<MateriaTemporal> materias = materiasConCodigoUnico(extraido.materias(), avisos);
        if (materias.isEmpty()) {
            throw new BusinessRuleException("La IA no pudo leer ninguna materia del plan.");
        }
        Map<String, LinkedHashSet<String>> correlativas = resolverCorrelativas(materias, avisos);
        romperCiclos(materias, correlativas, avisos);

        List<MateriaPlanBase> resultado = materias.stream()
                .map(m -> new MateriaPlanBase(m.codigo(), m.nombre(), m.anio(), m.cuatrimestre(),
                        List.copyOf(correlativas.get(m.codigo()))))
                .toList();
        int duracion = resultado.stream().mapToInt(MateriaPlanBase::anio).max().orElse(1);
        String fuente = urlValida(extraido.fuente());
        if (fuente == null) {
            fuente = urlValida(fuenteAlternativa);
        }

        List<String> notas = new ArrayList<>();
        notas.add(AVISO_IA);
        if (extraido.observaciones() != null) {
            extraido.observaciones().stream()
                    .map(Textos::limpiar)
                    .filter(o -> o != null)
                    .limit(MAXIMO_OBSERVACIONES)
                    .map(o -> Textos.recortar(o, LARGO_OBSERVACION))
                    .forEach(notas::add);
        }
        notas.addAll(avisos);

        String origen = nombrePdf != null ? "a partir del PDF del plan" : "a partir de su publicación en la web";
        PlanBase plan = new PlanBase("plan-generado", carrera, universidad, sigla(extraido.sigla(), universidad),
                Textos.recortar(Textos.limpiar(extraido.plan()), 120),
                Textos.recortar(Textos.limpiar(extraido.titulo()), 200), null, duracion,
                "Plan de estudios de " + carrera + " de " + universidad + ", extraído automáticamente " + origen + ".",
                fuente, notas, resultado, PlanBase.ORIGEN_IA);
        try {
            PlanBaseCatalogo.validar(plan, "plan generado");
        } catch (IllegalStateException e) {
            throw new ServicioIaException("El plan que devolvió la IA no es consistente. Probá de nuevo.", e);
        }
        return plan;
    }

    private static List<MateriaTemporal> materiasConCodigoUnico(List<MateriaExtraida> extraidas, List<String> avisos) {
        List<MateriaTemporal> materias = new ArrayList<>();
        Set<String> codigos = new HashSet<>();
        int generados = 0;
        for (MateriaExtraida m : extraidas.subList(0, Math.min(extraidas.size(), MAXIMO_MATERIAS))) {
            String nombre = Textos.recortar(Textos.limpiar(m.nombre()), LARGO_NOMBRE);
            if (nombre == null) {
                continue;
            }
            String codigo = Textos.recortar(Textos.limpiar(m.codigo()), LARGO_CODIGO);
            if (codigo == null || !codigos.add(codigo)) {
                do {
                    generados++;
                    codigo = String.format("M%02d", generados);
                } while (!codigos.add(codigo));
            }
            int anio = m.anio() == null || m.anio() < 1 ? 1 : Math.min(m.anio(), MAXIMO_ANIOS);
            materias.add(new MateriaTemporal(codigo, nombre, anio, cuatrimestre(m.cuatrimestre()),
                    m.correlativas() == null ? List.of() : m.correlativas()));
        }
        if (generados > 0) {
            avisos.add(generados == 1
                    ? "1 materia no tenía un código único y se le asignó uno (M01, M02…)."
                    : generados + " materias no tenían un código único y se les asignó uno (M01, M02…).");
        }
        if (extraidas.size() > MAXIMO_MATERIAS) {
            avisos.add("El plan tenía más de " + MAXIMO_MATERIAS + " materias y se cargaron las primeras.");
        }
        return materias;
    }

    /** 1 o 2; 0 = anual. Si la IA numeró los cuatrimestres de corrido (3, 4…), conserva la paridad. */
    private static int cuatrimestre(Integer valor) {
        if (valor == null || valor < 0) {
            return 0;
        }
        return valor <= 2 ? valor : ((valor - 1) % 2) + 1;
    }

    /** Cada correlativa se resuelve por código o, si no coincide, por nombre de materia. */
    private static Map<String, LinkedHashSet<String>> resolverCorrelativas(List<MateriaTemporal> materias,
                                                                         List<String> avisos) {
        Map<String, String> porCodigo = new HashMap<>();
        Map<String, String> porNombre = new HashMap<>();
        for (MateriaTemporal m : materias) {
            porCodigo.put(m.codigo().toLowerCase(Locale.ROOT), m.codigo());
            porNombre.putIfAbsent(Textos.normalizar(m.nombre()), m.codigo());
        }
        Map<String, LinkedHashSet<String>> resultado = new LinkedHashMap<>();
        int descartadas = 0;
        for (MateriaTemporal m : materias) {
            LinkedHashSet<String> resueltas = new LinkedHashSet<>();
            for (String referencia : m.correlativas()) {
                String limpia = Textos.limpiar(referencia);
                if (limpia == null) {
                    continue;
                }
                String codigo = porCodigo.get(limpia.toLowerCase(Locale.ROOT));
                if (codigo == null) {
                    codigo = porNombre.get(Textos.normalizar(limpia));
                }
                if (codigo == null || codigo.equals(m.codigo())) {
                    descartadas++;
                } else {
                    resueltas.add(codigo);
                }
            }
            resultado.put(m.codigo(), resueltas);
        }
        if (descartadas > 0) {
            avisos.add(descartadas == 1
                    ? "1 correlativa no coincidía con ninguna materia del plan y se omitió."
                    : descartadas + " correlativas no coincidían con ninguna materia del plan y se omitieron.");
        }
        return resultado;
    }

    private static void romperCiclos(List<MateriaTemporal> materias, Map<String, LinkedHashSet<String>> correlativas,
                                     List<String> avisos) {
        Set<String> enCamino = new HashSet<>();
        Set<String> terminadas = new HashSet<>();
        int[] cortadas = { 0 };
        for (MateriaTemporal m : materias) {
            recorrer(m.codigo(), correlativas, enCamino, terminadas, cortadas);
        }
        if (cortadas[0] > 0) {
            avisos.add(cortadas[0] == 1
                    ? "1 correlativa formaba un ciclo y se omitió."
                    : cortadas[0] + " correlativas formaban un ciclo y se omitieron.");
        }
    }

    private static void recorrer(String codigo, Map<String, LinkedHashSet<String>> correlativas,
                                 Set<String> enCamino, Set<String> terminadas, int[] cortadas) {
        if (terminadas.contains(codigo)) {
            return;
        }
        enCamino.add(codigo);
        for (String correlativa : List.copyOf(correlativas.get(codigo))) {
            if (enCamino.contains(correlativa)) {
                correlativas.get(codigo).remove(correlativa);
                cortadas[0]++;
            } else {
                recorrer(correlativa, correlativas, enCamino, terminadas, cortadas);
            }
        }
        enCamino.remove(codigo);
        terminadas.add(codigo);
    }

    /** Sigla informada por la IA o, si falta, las iniciales de la universidad (UBA, UTN…). */
    static String sigla(String informada, String universidad) {
        String limpia = Textos.limpiar(informada);
        if (limpia != null && limpia.length() <= LARGO_SIGLA) {
            return limpia.toUpperCase(Locale.ROOT);
        }
        StringBuilder iniciales = new StringBuilder();
        for (String palabra : Textos.normalizar(universidad).split(" ")) {
            if (!palabra.isEmpty() && !CONECTORES.contains(palabra)) {
                iniciales.append(Character.toUpperCase(palabra.charAt(0)));
            }
        }
        if (iniciales.length() >= 2) {
            return Textos.recortar(iniciales.toString(), LARGO_SIGLA);
        }
        return Textos.recortar(universidad, LARGO_SIGLA);
    }

    private static String primeroConTexto(String principal, String alternativa) {
        String limpio = Textos.recortar(Textos.limpiar(principal), LARGO_NOMBRE);
        return limpio != null ? limpio : Textos.recortar(Textos.limpiar(alternativa), LARGO_NOMBRE);
    }

    static String urlValida(String texto) {
        if (texto == null) {
            return null;
        }
        var matcher = URL_VALIDA.matcher(texto);
        return matcher.find() ? matcher.group().replaceAll("[).,;:]+$", "") : null;
    }
}
