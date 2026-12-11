package com.example.sistemaacademico.service;

import com.example.sistemaacademico.dto.ActualizarMateriaRequest;
import com.example.sistemaacademico.dto.CarreraResponse;
import com.example.sistemaacademico.dto.DashboardResponse;
import com.example.sistemaacademico.dto.ImportarPlanBaseRequest.ProgresoMateria;
import com.example.sistemaacademico.dto.MateriaResponse;
import com.example.sistemaacademico.entity.Carrera;
import com.example.sistemaacademico.entity.EstadoMateria;
import com.example.sistemaacademico.entity.Materia;
import com.example.sistemaacademico.entity.Usuario;
import com.example.sistemaacademico.exception.BusinessRuleException;
import com.example.sistemaacademico.exception.ResourceNotFoundException;
import com.example.sistemaacademico.repository.CarreraRepository;
import com.example.sistemaacademico.repository.MateriaRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

@Service
@Transactional
public class AcademicTrackingService {

    private final MateriaRepository materiaRepository;
    private final CarreraRepository carreraRepository;
    private final CurrentUserService currentUserService;
    private final int notaMinimaAprobacion;

    public AcademicTrackingService(
            MateriaRepository materiaRepository,
            CarreraRepository carreraRepository,
            CurrentUserService currentUserService,
            @Value("${app.academico.nota-minima-aprobacion}") int notaMinimaAprobacion) {
        this.materiaRepository = materiaRepository;
        this.carreraRepository = carreraRepository;
        this.currentUserService = currentUserService;
        this.notaMinimaAprobacion = notaMinimaAprobacion;
    }

    // ---------------------------------------------------------------- consultas

    @Transactional(readOnly = true)
    public List<CarreraResponse> listarCarreras() {
        Long usuarioId = currentUserService.getCurrentUser().getId();
        return carreraRepository.findByUsuarioIdOrderByNombreAsc(usuarioId).stream()
                .map(c -> CarreraResponse.builder()
                        .id(c.getId())
                        .nombre(c.getNombre())
                        .cantidadMaterias(materiaRepository.countByCarreraId(c.getId()))
                        .build())
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MateriaResponse> obtenerMateriasConEstado(Long carreraId) {
        Usuario usuario = currentUserService.getCurrentUser();
        return resolverCarrera(usuario, carreraId)
                .map(c -> materiaRepository.findByCarreraId(c.getId()))
                .orElse(List.of())
                .stream()
                .sorted(Comparator.comparing(Materia::getAnio)
                        .thenComparing(Materia::getCuatrimestre)
                        .thenComparing(Materia::getCodigo, Comparator.nullsLast(Comparator.naturalOrder())))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public DashboardResponse obtenerDashboard(Long carreraId) {
        Usuario usuario = currentUserService.getCurrentUser();
        Optional<Carrera> carrera = resolverCarrera(usuario, carreraId);
        List<Materia> materias = carrera
                .map(c -> materiaRepository.findByCarreraId(c.getId()))
                .orElse(List.of());

        Map<EstadoMateria, Long> porEstado = new EnumMap<>(EstadoMateria.class);
        for (EstadoMateria estado : EstadoMateria.values()) {
            porEstado.put(estado, 0L);
        }
        materias.stream()
                .map(Materia::getEstado)
                .filter(Objects::nonNull)
                .forEach(estado -> porEstado.merge(estado, 1L, Long::sum));

        long aprobadas = porEstado.get(EstadoMateria.APROBADA);
        List<Integer> notasAprobadas = materias.stream()
                .filter(m -> m.getEstado() == EstadoMateria.APROBADA)
                .map(Materia::getNota)
                .filter(Objects::nonNull)
                .toList();
        List<Integer> todasLasNotas = materias.stream()
                .map(Materia::getNota)
                .filter(Objects::nonNull)
                .toList();

        return DashboardResponse.builder()
                .carreraId(carrera.map(Carrera::getId).orElse(null))
                .carrera(carrera.map(Carrera::getNombre).orElse(null))
                .alumno(nombreCompleto(usuario))
                .totalMaterias(materias.size())
                .materiasAprobadas(aprobadas)
                .materiasCursadas(porEstado.get(EstadoMateria.CURSANDO))
                .materiasPendientes(porEstado.get(EstadoMateria.PENDIENTE))
                .materiasBloqueadas(porEstado.get(EstadoMateria.BLOQUEADA))
                .materiasPorEstado(porEstado)
                .porcentajeAvance(materias.isEmpty() ? 0 : redondear(aprobadas * 100.0 / materias.size()))
                .promedioSinAplazos(promedio(notasAprobadas))
                .promedioConAplazos(promedio(todasLasNotas))
                .cantidadAplazos(todasLasNotas.stream().filter(n -> n < notaMinimaAprobacion).count())
                .notaMinimaAprobacion(notaMinimaAprobacion)
                .build();
    }

    // ---------------------------------------------------------------- comandos

    public MateriaResponse actualizarMateria(Long materiaId, ActualizarMateriaRequest request) {
        Materia materia = obtenerMateriaPropia(materiaId);
        EstadoMateria nuevoEstado = request.getEstado() != null ? request.getEstado() : materia.getEstado();

        validarTransicion(materia, nuevoEstado);
        Integer nuevaNota = resolverNota(materia, request, nuevoEstado);

        materia.setEstado(nuevoEstado);
        materia.setNota(nuevaNota);
        recalcularEstados(materiaRepository.findByCarreraId(materia.getCarrera().getId()));

        return toResponse(materia);
    }

    public void eliminarMateria(Long materiaId) {
        Materia materia = obtenerMateriaPropia(materiaId);
        List<Materia> restantes = materiaRepository.findByCarreraId(materia.getCarrera().getId()).stream()
                .filter(m -> !m.getId().equals(materia.getId()))
                .toList();

        // Quitarla como correlativa de las demás antes de borrarla
        restantes.forEach(m -> m.getCorrelativas().removeIf(c -> c.getId().equals(materia.getId())));
        materiaRepository.delete(materia);
        recalcularEstados(restantes);
    }

    /**
     * Motor de correlativas: las materias que no están aprobadas ni en curso quedan
     * PENDIENTE si todas sus correlativas están aprobadas y BLOQUEADA si no.
     * Una sola pasada alcanza porque el cálculo nunca produce nuevas APROBADAS.
     */
    public void recalcularEstados(List<Materia> materias) {
        for (Materia materia : materias) {
            if (materia.getEstado() == EstadoMateria.APROBADA || materia.getEstado() == EstadoMateria.CURSANDO) {
                continue;
            }
            materia.setEstado(correlativasAprobadas(materia) ? EstadoMateria.PENDIENTE : EstadoMateria.BLOQUEADA);
        }
    }

    /**
     * Aplica el progreso cargado fuera de la cuenta (modo invitado) a las materias de un plan.
     * Las entradas incoherentes no cortan la importación: se descartan y se informan como
     * advertencias. Solo se revisan las materias que trae el progreso, para no alterar lo que
     * la persona ya tenía cargado en su cuenta.
     */
    public List<String> aplicarProgreso(Map<String, Materia> porCodigo, List<ProgresoMateria> progreso) {
        List<String> advertencias = new ArrayList<>();
        Set<Materia> tocadas = new LinkedHashSet<>();
        for (ProgresoMateria item : progreso) {
            Materia materia = porCodigo.get(item.codigo());
            if (materia == null) {
                advertencias.add("Se ignoró el progreso de la materia " + item.codigo() + " porque no está en el plan.");
                continue;
            }
            if (item.estado() == EstadoMateria.BLOQUEADA) {
                continue; // lo calcula el sistema
            }
            Integer nota = item.nota();
            if (nota != null && (nota >= notaMinimaAprobacion) != (item.estado() == EstadoMateria.APROBADA)) {
                advertencias.add("Se descartó la nota " + nota + " de " + materia.getNombre()
                        + " porque no coincide con su estado.");
                nota = null;
            }
            materia.setEstado(item.estado());
            materia.setNota(nota);
            tocadas.add(materia);
        }

        // Lo que avanza sin las correlativas aprobadas vuelve a pendiente. Se repite porque
        // revertir una aprobada puede dejar sin correlativas a otra que dependía de ella.
        boolean huboCambios = true;
        while (huboCambios) {
            huboCambios = false;
            for (Materia materia : tocadas) {
                boolean avanza = materia.getEstado() == EstadoMateria.APROBADA
                        || materia.getEstado() == EstadoMateria.CURSANDO;
                if (avanza && !correlativasAprobadas(materia)) {
                    advertencias.add(materia.getNombre() + " no se marcó como " + materia.getEstado().name().toLowerCase()
                            + " porque le faltan correlativas aprobadas.");
                    materia.setEstado(EstadoMateria.PENDIENTE);
                    if (materia.getNota() != null && materia.getNota() >= notaMinimaAprobacion) {
                        materia.setNota(null);
                    }
                    huboCambios = true;
                }
            }
        }
        return advertencias;
    }

    // ---------------------------------------------------------------- reglas

    private void validarTransicion(Materia materia, EstadoMateria nuevoEstado) {
        EstadoMateria estadoActual = materia.getEstado();
        if (nuevoEstado == estadoActual) {
            return;
        }
        if (nuevoEstado == EstadoMateria.BLOQUEADA) {
            throw new BusinessRuleException("El estado BLOQUEADA lo asigna el sistema según las correlativas.");
        }
        boolean avanza = nuevoEstado == EstadoMateria.CURSANDO || nuevoEstado == EstadoMateria.APROBADA;
        if (avanza && !correlativasAprobadas(materia)) {
            throw new BusinessRuleException("No se puede pasar " + materia.getNombre() + " a " + nuevoEstado
                    + ": faltan aprobar " + String.join(", ", correlativasFaltantes(materia)) + ".");
        }
    }

    /**
     * Decide la nota resultante. Una nota informada que contradice el estado se rechaza;
     * una nota anterior que deja de ser coherente con el nuevo estado se descarta.
     */
    private Integer resolverNota(Materia materia, ActualizarMateriaRequest request, EstadoMateria nuevoEstado) {
        boolean informada = request.isNotaInformada();
        Integer nota = informada ? request.getNota() : materia.getNota();
        if (nota == null) {
            return null;
        }

        boolean aprobatoria = nota >= notaMinimaAprobacion;
        boolean aprobada = nuevoEstado == EstadoMateria.APROBADA;
        if (aprobada == aprobatoria) {
            return nota;
        }
        if (!informada) {
            return null;
        }
        if (aprobada) {
            throw new BusinessRuleException("Con " + nota + " la materia no queda aprobada (la mínima es "
                    + notaMinimaAprobacion + "). Registrala como aplazo sin marcarla APROBADA.");
        }
        throw new BusinessRuleException("Una nota de " + notaMinimaAprobacion
                + " o más solo puede cargarse en una materia APROBADA.");
    }

    private boolean correlativasAprobadas(Materia materia) {
        return materia.getCorrelativas().stream().allMatch(c -> c.getEstado() == EstadoMateria.APROBADA);
    }

    private List<String> correlativasFaltantes(Materia materia) {
        return materia.getCorrelativas().stream()
                .filter(c -> c.getEstado() != EstadoMateria.APROBADA)
                .map(Materia::getNombre)
                .toList();
    }

    private boolean esCursable(Materia materia) {
        return materia.getEstado() == EstadoMateria.PENDIENTE && correlativasAprobadas(materia);
    }

    // ---------------------------------------------------------------- soporte

    private Materia obtenerMateriaPropia(Long materiaId) {
        Long usuarioId = currentUserService.getCurrentUser().getId();
        return materiaRepository.findByIdAndCarrera_Usuario_Id(materiaId, usuarioId)
                .orElseThrow(() -> new ResourceNotFoundException("Materia no encontrada."));
    }

    private Optional<Carrera> resolverCarrera(Usuario usuario, Long carreraId) {
        if (carreraId == null) {
            return carreraRepository.findFirstByUsuarioIdOrderByIdDesc(usuario.getId());
        }
        return Optional.of(carreraRepository.findByIdAndUsuarioId(carreraId, usuario.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Carrera no encontrada.")));
    }

    private MateriaResponse toResponse(Materia materia) {
        return MateriaResponse.builder()
                .id(materia.getId())
                .codigo(materia.getCodigo())
                .nombre(materia.getNombre())
                .anio(materia.getAnio())
                .cuatrimestre(materia.getCuatrimestre())
                .creditos(materia.getCreditos())
                .estado(materia.getEstado())
                .nota(materia.getNota())
                .esCursable(esCursable(materia))
                .correlativas(materia.getCorrelativas().stream().map(Materia::getCodigo).toList())
                .correlativasFaltantes(correlativasFaltantes(materia))
                .build();
    }

    private static String nombreCompleto(Usuario usuario) {
        return String.join(" ",
                Objects.toString(usuario.getNombre(), ""),
                Objects.toString(usuario.getApellido(), "")).trim();
    }

    private static Double promedio(List<Integer> notas) {
        return notas.isEmpty()
                ? null
                : redondear(notas.stream().mapToInt(Integer::intValue).average().orElse(0));
    }

    private static double redondear(double valor) {
        return Math.round(valor * 100.0) / 100.0;
    }
}
