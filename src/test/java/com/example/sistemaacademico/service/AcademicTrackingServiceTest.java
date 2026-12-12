package com.example.sistemaacademico.service;

import com.example.sistemaacademico.dto.ActualizarMateriaRequest;
import com.example.sistemaacademico.dto.DashboardResponse;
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
    void recalcularEstados_habilitaConCorrelativasRegularesYBloqueaElResto() {
        Materia base = materia(1L, EstadoMateria.HABILITADA, null);
        Materia aprobada = materia(2L, EstadoMateria.APROBADA, 8);
        Materia regular = materia(6L, EstadoMateria.CURSADA_APROBADA, null);
        Materia dependeDeBase = materia(3L, EstadoMateria.HABILITADA, null, base);
        Materia dependeDeAprobada = materia(4L, EstadoMateria.BLOQUEADA, null, aprobada);
        Materia dependeDeRegular = materia(7L, EstadoMateria.BLOQUEADA, null, regular);
        Materia cursando = materia(5L, EstadoMateria.CURSANDO, null, base);

        service.recalcularEstados(List.of(base, aprobada, regular, dependeDeBase, dependeDeAprobada,
                dependeDeRegular, cursando));

        assertEquals(EstadoMateria.HABILITADA, base.getEstado());
        assertEquals(EstadoMateria.APROBADA, aprobada.getEstado());
        assertEquals(EstadoMateria.BLOQUEADA, dependeDeBase.getEstado());
        assertEquals(EstadoMateria.HABILITADA, dependeDeAprobada.getEstado());
        assertEquals(EstadoMateria.HABILITADA, dependeDeRegular.getEstado());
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
        Materia base = materia(1L, EstadoMateria.HABILITADA, null);
        Materia avanzada = materia(2L, EstadoMateria.BLOQUEADA, null, base);
        when(materiaRepository.findByIdAndCarrera_Usuario_Id(2L, USUARIO_ID)).thenReturn(Optional.of(avanzada));

        assertThrows(BusinessRuleException.class, () -> service.actualizarMateria(2L,
                new ActualizarMateriaRequest(EstadoMateria.CURSANDO)));
    }

    @Test
    void actualizarMateria_noPermiteAprobarConCorrelativasSoloRegularizadas() {
        Materia base = materia(1L, EstadoMateria.CURSADA_APROBADA, null);
        Materia avanzada = materia(2L, EstadoMateria.HABILITADA, null, base);
        when(materiaRepository.findByIdAndCarrera_Usuario_Id(2L, USUARIO_ID)).thenReturn(Optional.of(avanzada));

        assertThrows(BusinessRuleException.class, () -> service.actualizarMateria(2L,
                new ActualizarMateriaRequest(EstadoMateria.APROBADA, 8)));
    }

    @Test
    void actualizarMateria_rechazaNotaFueraDeAprobada() {
        Materia materia = materia(1L, EstadoMateria.HABILITADA, null);
        when(materiaRepository.findByIdAndCarrera_Usuario_Id(1L, USUARIO_ID)).thenReturn(Optional.of(materia));

        assertThrows(BusinessRuleException.class, () -> service.actualizarMateria(1L,
                new ActualizarMateriaRequest(EstadoMateria.CURSADA_APROBADA, 7)));
    }

    @Test
    void actualizarMateria_noPermiteAsignarBloqueadaAMano() {
        Materia materia = materia(1L, EstadoMateria.HABILITADA, null);
        when(materiaRepository.findByIdAndCarrera_Usuario_Id(1L, USUARIO_ID)).thenReturn(Optional.of(materia));

        assertThrows(BusinessRuleException.class, () -> service.actualizarMateria(1L,
                new ActualizarMateriaRequest(EstadoMateria.BLOQUEADA)));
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
        assertNull(materia.getFechaAprobacion());
    }

    @Test
    void actualizarMateria_alAprobarRegistraLaFechaSinPisarLaAnterior() {
        Materia nueva = materia(1L, EstadoMateria.CURSANDO, null);
        Materia previa = materia(2L, EstadoMateria.APROBADA, 7);
        previa.setFechaAprobacion(java.time.LocalDate.of(2024, 7, 10));
        when(materiaRepository.findByIdAndCarrera_Usuario_Id(1L, USUARIO_ID)).thenReturn(Optional.of(nueva));
        when(materiaRepository.findByIdAndCarrera_Usuario_Id(2L, USUARIO_ID)).thenReturn(Optional.of(previa));
        when(materiaRepository.findByCarreraId(CARRERA_ID)).thenReturn(List.of(nueva, previa));

        service.actualizarMateria(1L, new ActualizarMateriaRequest(EstadoMateria.APROBADA, 8));
        service.actualizarMateria(2L, new ActualizarMateriaRequest(EstadoMateria.APROBADA, 9));

        assertEquals(java.time.LocalDate.now(), nueva.getFechaAprobacion());
        assertEquals(java.time.LocalDate.of(2024, 7, 10), previa.getFechaAprobacion());
    }

    @Test
    void obtenerDashboard_calculaAvancePromediosYConteos() {
        List<Materia> materias = List.of(
                materia(1L, EstadoMateria.APROBADA, 8),
                materia(2L, EstadoMateria.APROBADA, 6),
                materia(3L, EstadoMateria.HABILITADA, null),
                materia(4L, EstadoMateria.BLOQUEADA, null));
        when(carreraRepository.findFirstByUsuarioIdOrderByIdDesc(USUARIO_ID)).thenReturn(Optional.of(carrera));
        when(materiaRepository.findByCarreraId(CARRERA_ID)).thenReturn(materias);

        DashboardResponse dashboard = service.obtenerDashboard(null);

        assertEquals(4, dashboard.getTotalMaterias());
        assertEquals(50.0, dashboard.getPorcentajeAvance());
        assertEquals(7.0, dashboard.getPromedioSinAplazos());
        assertEquals(7.0, dashboard.getPromedioConAplazos());
        assertEquals(0, dashboard.getCantidadAplazos());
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
