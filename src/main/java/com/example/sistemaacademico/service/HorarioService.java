package com.example.sistemaacademico.service;

import com.example.sistemaacademico.dto.HorarioRequest;
import com.example.sistemaacademico.dto.HorarioResponse;
import com.example.sistemaacademico.entity.EstadoMateria;
import com.example.sistemaacademico.entity.HorarioMateria;
import com.example.sistemaacademico.entity.Materia;
import com.example.sistemaacademico.entity.Usuario;
import com.example.sistemaacademico.exception.BusinessRuleException;
import com.example.sistemaacademico.exception.ResourceNotFoundException;
import com.example.sistemaacademico.repository.CarreraRepository;
import com.example.sistemaacademico.repository.HorarioMateriaRepository;
import com.example.sistemaacademico.repository.MateriaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Horarios de cursada de las materias en curso o planificadas para el próximo cuatrimestre. */
@Service
@RequiredArgsConstructor
@Transactional
public class HorarioService {

    private final HorarioMateriaRepository horarioRepository;
    private final MateriaRepository materiaRepository;
    private final CarreraRepository carreraRepository;
    private final CurrentUserService currentUserService;

    /** Horarios de la carrera indicada (o de la última del usuario) cuyas materias admiten horario hoy. */
    @Transactional(readOnly = true)
    public List<HorarioResponse> listar(Long carreraId) {
        Usuario usuario = currentUserService.getCurrentUser();
        var carrera = carreraId == null
                ? carreraRepository.findFirstByUsuarioIdOrderByIdDesc(usuario.getId())
                : carreraRepository.findByIdAndUsuarioId(carreraId, usuario.getId());
        return carrera
                .map(c -> horarioRepository.findByMateria_Carrera_IdOrderByDiaSemanaAscHoraInicioAsc(c.getId()))
                .orElse(List.of())
                .stream()
                .filter(h -> EstadoMateria.CON_HORARIOS.contains(h.getMateria().getEstado()))
                .map(HorarioResponse::de)
                .toList();
    }

    public HorarioResponse agregar(Long materiaId, HorarioRequest request) {
        Usuario usuario = currentUserService.getCurrentUser();
        Materia materia = materiaRepository.findByIdAndCarrera_Usuario_Id(materiaId, usuario.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Materia no encontrada."));
        if (!EstadoMateria.CON_HORARIOS.contains(materia.getEstado())) {
            throw new BusinessRuleException("Solo se cargan horarios en materias CURSANDO o PROXIMO_CUATRIMESTRE.");
        }
        if (!request.horaFin().isAfter(request.horaInicio())) {
            throw new BusinessRuleException("La hora de fin tiene que ser posterior a la de inicio.");
        }

        HorarioMateria horario = new HorarioMateria();
        horario.setMateria(materia);
        horario.setDiaSemana(request.diaSemana());
        horario.setHoraInicio(request.horaInicio());
        horario.setHoraFin(request.horaFin());
        String comision = request.comision() == null ? "" : request.comision().strip();
        horario.setComision(comision.isEmpty() ? null : comision);
        return HorarioResponse.de(horarioRepository.save(horario));
    }

    public void eliminar(Long horarioId) {
        Usuario usuario = currentUserService.getCurrentUser();
        HorarioMateria horario = horarioRepository.findByIdAndMateria_Carrera_Usuario_Id(horarioId, usuario.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Horario no encontrado."));
        horarioRepository.delete(horario);
    }
}
