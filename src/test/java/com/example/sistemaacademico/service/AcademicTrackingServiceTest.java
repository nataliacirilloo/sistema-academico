package com.example.sistemaacademico.service;

import com.example.sistemaacademico.dto.ActualizarMateriaRequest;
import com.example.sistemaacademico.dto.DashboardResponse;
import com.example.sistemaacademico.dto.ImportarPlanBaseRequest.ProgresoMateria;
import com.example.sistemaacademico.entity.Carrera;
import com.example.sistemaacademico.entity.EstadoMateria;
import com.example.sistemaacademico.entity.Materia;
import com.example.sistemaacademico.entity.Usuario;
import com.example.sistemaacademico.exception.BusinessRuleException;
import com.example.sistemaacademico.exception.ResourceNotFoundException;
import com.example.sistemaacademico.repository.CarreraRepository;
import com.example.sistemaacademico.repository.MateriaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AcademicTrackingServiceTest {

    private static final long USUARIO_ID = 1L;
    private static final long CARRERA_ID = 10L;

    @Mock
    private MateriaRepository materiaRepository;
    @Mock
    private CarreraRepository carreraRepository;
    @Mock
    private CurrentUserService currentUserService;

    private AcademicTrackingService service;
    private Carrera carrera;

    @BeforeEach
    void setUp() {
        service = new AcademicTrackingService(materiaRepository, carreraRepository, currentUserService, 4);

        Usuario usuario = new Usuario();
        usuario.setId(USUARIO_ID);
        usuario.setNombre("Ana");
        usuario.setApellido("Pérez");
        lenient().when(currentUserService.getCurrentUser()).thenReturn(usuario);

        carrera = new Carrera();
        carrera.setId(CARRERA_ID);
        carrera.setNombre("Sistemas");
    }

    @Test
    void recalcularEstados_bloqueaSoloLasMateriasConCorrelativasSinAprobar() {
        Materia base = materia(1L, EstadoMateria.PENDIENTE, null);
        Materia aprobada = materia(2L, EstadoMateria.APROBADA, 8);
        Materia dependeDeBase = materia(3L, EstadoMateria.PENDIENTE, null, base);
        Materia dependeDeAprobada = materia(4L, EstadoMateria.BLOQUEADA, null, aprobada);
        Materia cursando = materia(5L, EstadoMateria.CURSANDO, null, base);

        service.recalcularEstados(List.of(base, aprobada, dependeDeBase, dependeDeAprobada, cursando));

        assertEquals(EstadoMateria.PENDIENTE, base.getEstado());
        assertEquals(EstadoMateria.APROBADA, aprobada.getEstado());
        assertEquals(EstadoMateria.BLOQUEADA, dependeDeBase.getEstado());
        assertEquals(EstadoMateria.PENDIENTE, dependeDeAprobada.getEstado());
        assertEquals(EstadoMateria.CURSANDO, cursando.getEstado());
    }

    @Test
    void actualizarMateria_deOtroUsuario_respondeNoEncontrada() {
        when(materiaRepository.findByIdAndCarrera_Usuario_Id(99L, USUARIO_ID)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> service.actualizarMateria(99L,
                new ActualizarMateriaRequest(EstadoMateria.APROBADA)));
    }

    @Test
    void actualizarMateria_noPermiteCursarConCorrelativasPendientes() {
        Materia base = materia(1L, EstadoMateria.PENDIENTE, null);
        Materia avanzada = materia(2L, EstadoMateria.BLOQUEADA, null, base);
        when(materiaRepository.findByIdAndCarrera_Usuario_Id(2L, USUARIO_ID)).thenReturn(Optional.of(avanzada));

        assertThrows(BusinessRuleException.class, () -> service.actualizarMateria(2L,
                new ActualizarMateriaRequest(EstadoMateria.CURSANDO)));
    }

    @Test
    void actualizarMateria_rechazaAprobarConAplazo() {
        Materia materia = materia(1L, EstadoMateria.CURSANDO, null);
        when(materiaRepository.findByIdAndCarrera_Usuario_Id(1L, USUARIO_ID)).thenReturn(Optional.of(materia));

        assertThrows(BusinessRuleException.class, () -> service.actualizarMateria(1L,
                new ActualizarMateriaRequest(EstadoMateria.APROBADA, 2)));
    }

    @Test
    void actualizarMateria_alDejarDeEstarAprobadaDescartaLaNotaAnterior() {
        Materia materia = materia(1L, EstadoMateria.APROBADA, 9);
        when(materiaRepository.findByIdAndCarrera_Usuario_Id(1L, USUARIO_ID)).thenReturn(Optional.of(materia));
        when(materiaRepository.findByCarreraId(CARRERA_ID)).thenReturn(List.of(materia));

        service.actualizarMateria(1L, new ActualizarMateriaRequest(EstadoMateria.CURSANDO));

        assertEquals(EstadoMateria.CURSANDO, materia.getEstado());
        assertNull(materia.getNota());
    }

    @Test
    void obtenerDashboard_calculaAvancePromediosYConteos() {
        List<Materia> materias = List.of(
                materia(1L, EstadoMateria.APROBADA, 8),
                materia(2L, EstadoMateria.APROBADA, 6),
                materia(3L, EstadoMateria.PENDIENTE, 2),
                materia(4L, EstadoMateria.BLOQUEADA, null));
        when(carreraRepository.findFirstByUsuarioIdOrderByIdDesc(USUARIO_ID)).thenReturn(Optional.of(carrera));
        when(materiaRepository.findByCarreraId(CARRERA_ID)).thenReturn(materias);

        DashboardResponse dashboard = service.obtenerDashboard(null);

        assertEquals(4, dashboard.getTotalMaterias());
        assertEquals(50.0, dashboard.getPorcentajeAvance());
        assertEquals(7.0, dashboard.getPromedioSinAplazos());
        assertEquals(5.33, dashboard.getPromedioConAplazos());
        assertEquals(1, dashboard.getCantidadAplazos());
        assertEquals(2L, dashboard.getMateriasPorEstado().get(EstadoMateria.APROBADA));
        assertEquals(0L, dashboard.getMateriasPorEstado().get(EstadoMateria.CURSANDO));
        assertEquals("Sistemas", dashboard.getCarrera());
        assertEquals("Ana Pérez", dashboard.getAlumno());
    }

    @Test
    void obtenerDashboard_sinCarreraDevuelveCerosYPromediosNulos() {
        when(carreraRepository.findFirstByUsuarioIdOrderByIdDesc(USUARIO_ID)).thenReturn(Optional.empty());

        DashboardResponse dashboard = service.obtenerDashboard(null);

        assertEquals(0, dashboard.getTotalMaterias());
        assertEquals(0.0, dashboard.getPorcentajeAvance());
        assertNull(dashboard.getPromedioSinAplazos());
        assertNull(dashboard.getCarrera());
    }

    @Test
    void aplicarProgreso_descartaLoIncoherenteSinTocarLoQueNoVino() {
        Materia base = materia(1L, EstadoMateria.PENDIENTE, null);
        Materia dependiente = materia(2L, EstadoMateria.BLOQUEADA, null, base);
        Materia nieta = materia(3L, EstadoMateria.BLOQUEADA, null, dependiente);
        Materia previa = materia(4L, EstadoMateria.APROBADA, 9, base); // ya cargada en la cuenta
        Map<String, Materia> porCodigo = Map.of("1", base, "2", dependiente, "3", nieta, "4", previa);

        List<String> advertencias = service.aplicarProgreso(porCodigo, List.of(
                new ProgresoMateria("1", EstadoMateria.CURSANDO, 2),      // aplazo mientras la cursa
                new ProgresoMateria("2", EstadoMateria.APROBADA, 8),      // sin la correlativa aprobada
                new ProgresoMateria("3", EstadoMateria.CURSANDO, null),   // depende de la anterior
                new ProgresoMateria("9", EstadoMateria.APROBADA, 7)));    // no existe en el plan

        assertEquals(EstadoMateria.CURSANDO, base.getEstado());
        assertEquals(2, base.getNota());
        assertEquals(EstadoMateria.PENDIENTE, dependiente.getEstado());
        assertNull(dependiente.getNota());
        assertEquals(EstadoMateria.PENDIENTE, nieta.getEstado());
        assertEquals(EstadoMateria.APROBADA, previa.getEstado());
        assertEquals(3, advertencias.size());
    }

    @Test
    void aplicarProgreso_descartaNotaQueNoCoincideConElEstado() {
        Materia materia = materia(1L, EstadoMateria.PENDIENTE, null);

        List<String> advertencias = service.aplicarProgreso(Map.of("1", materia),
                List.of(new ProgresoMateria("1", EstadoMateria.APROBADA, 3)));

        assertEquals(EstadoMateria.APROBADA, materia.getEstado());
        assertNull(materia.getNota());
        assertEquals(1, advertencias.size());
    }

    private Materia materia(long id, EstadoMateria estado, Integer nota, Materia... correlativas) {
        Materia materia = new Materia();
        materia.setId(id);
        materia.setCodigo(String.valueOf(id));
        materia.setNombre("Materia " + id);
        materia.setAnio(1);
        materia.setCuatrimestre(1);
        materia.setCreditos(6);
        materia.setEstado(estado);
        materia.setNota(nota);
        materia.setCarrera(carrera);
        materia.getCorrelativas().addAll(List.of(correlativas));
        return materia;
    }
}
