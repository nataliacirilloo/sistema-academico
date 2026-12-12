package com.example.sistemaacademico.service;

import com.example.sistemaacademico.dto.ActualizarMateriaRequest;
import com.example.sistemaacademico.dto.CarreraResponse;
import com.example.sistemaacademico.dto.DashboardResponse;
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

import java.time.LocalDate;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Predicate;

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
                .materiasPendientes(porEstado.get(EstadoMateria.HABILITADA))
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
        // Elegir HABILITADA suelta el estado manual: el motor decide si queda habilitada o bloqueada
        if (nuevoEstado == EstadoMateria.HABILITADA) {
            nuevoEstado = correlativasRegulares(materia) ? EstadoMateria.HABILITADA : EstadoMateria.BLOQUEADA;
        }

        materia.setEstado(nuevoEstado);
        materia.setNota(nuevaNota);
        materia.setFechaAprobacion(resolverFechaAprobacion(materia, nuevoEstado));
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
     * Motor de correlativas: las materias sin estado elegido por el alumno quedan HABILITADA
     * si todas sus correlativas están regularizadas o aprobadas, y BLOQUEADA si no.
     * Una sola pasada alcanza porque el cálculo nunca produce estados regulares nuevos.
     */
    public void recalcularEstados(List<Materia> materias) {
        for (Materia materia : materias) {
            if (materia.getEstado() != null && !EstadoMateria.CALCULADOS.contains(materia.getEstado())) {
                continue;
            }
            materia.setEstado(correlativasRegulares(materia) ? EstadoMateria.HABILITADA : EstadoMateria.BLOQUEADA);
        }
    }

    // ---------------------------------------------------------------- reglas

    private void validarTransicion(Materia materia, EstadoMateria nuevoEstado) {
        if (nuevoEstado == materia.getEstado()) {
            return;
        }
        if (nuevoEstado == EstadoMateria.BLOQUEADA) {
            throw new BusinessRuleException("El estado BLOQUEADA lo asigna el sistema según las correlativas.");
        }
        if (nuevoEstado == EstadoMateria.APROBADA && !correlativasAprobadas(materia)) {
            throw new BusinessRuleException("No se puede aprobar " + materia.getNombre() + ": faltan aprobar "
                    + String.join(", ", nombres(materia, c -> c.getEstado() != EstadoMateria.APROBADA)) + ".");
        }
        if (EstadoMateria.REQUIEREN_REGULARES.contains(nuevoEstado) && !correlativasRegulares(materia)) {
            throw new BusinessRuleException("No se puede pasar " + materia.getNombre() + " a " + nuevoEstado
                    + ": faltan regularizar " + String.join(", ", correlativasFaltantes(materia)) + ".");
        }
    }

    /**
     * La nota solo existe en una materia APROBADA y tiene que ser de aprobación.
     * Informar una nota con otro estado es un error; al dejar de estar aprobada, la nota se borra.
     */
    private Integer resolverNota(Materia materia, ActualizarMateriaRequest request, EstadoMateria nuevoEstado) {
        boolean informada = request.isNotaInformada();
        if (nuevoEstado != EstadoMateria.APROBADA) {
            if (informada && request.getNota() != null) {
                throw new BusinessRuleException("La nota solo se puede cargar en una materia APROBADA.");
            }
            return null;
        }
        Integer nota = informada ? request.getNota() : materia.getNota();
        if (nota != null && nota < notaMinimaAprobacion) {
            throw new BusinessRuleException("Con " + nota + " la materia no queda aprobada (la mínima es "
                    + notaMinimaAprobacion + ").");
        }
        return nota;
    }

    /** Se fija al aprobar (si no tenía) y se borra cuando la materia deja de estar aprobada. */
    private static LocalDate resolverFechaAprobacion(Materia materia, EstadoMateria nuevoEstado) {
        if (nuevoEstado != EstadoMateria.APROBADA) {
            return null;
        }
        return materia.getFechaAprobacion() != null ? materia.getFechaAprobacion() : LocalDate.now();
    }

    private boolean correlativasAprobadas(Materia materia) {
        return materia.getCorrelativas().stream().allMatch(c -> c.getEstado() == EstadoMateria.APROBADA);
    }

    private boolean correlativasRegulares(Materia materia) {
        return materia.getCorrelativas().stream().allMatch(c -> c.getEstado() != null && c.getEstado().esRegular());
    }

    /** Correlativas que todavía no están regularizadas ni aprobadas. */
    private List<String> correlativasFaltantes(Materia materia) {
        return nombres(materia, c -> c.getEstado() == null || !c.getEstado().esRegular());
    }

    private static List<String> nombres(Materia materia, Predicate<Materia> filtro) {
        return materia.getCorrelativas().stream().filter(filtro).map(Materia::getNombre).toList();
    }

    private boolean esCursable(Materia materia) {
        return materia.getEstado() == EstadoMateria.HABILITADA;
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
                .fechaAprobacion(materia.getFechaAprobacion())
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
