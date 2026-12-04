package com.sportsmatch.application.handlers;

import com.sportsmatch.application.commands.EditarEncuentroCommand;
import com.sportsmatch.application.ports.EncuentroDeportivoRepository;
import com.sportsmatch.domain.model.EncuentroDeportivo;
import com.sportsmatch.domain.service.DisponibilidadEncuentros;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class EditarEncuentroHandler {

    private final EncuentroDeportivoRepository encuentros;

    public EditarEncuentroHandler(EncuentroDeportivoRepository encuentros) {
        this.encuentros = encuentros;
    }

    public Optional<EncuentroDeportivo> manejar(EditarEncuentroCommand comando) {
        Optional<EncuentroDeportivo> encontrado = encuentros.buscarPorId(comando.encuentroId());
        encontrado.ifPresent(encuentro -> {
            EncuentroDeportivo propuesta = EncuentroDeportivo.restaurar(encuentro.getId(),
                    encuentro.getNombre(), encuentro.getDeporte(), encuentro.getFechaHora(), encuentro.getFechaHoraFin(),
                    encuentro.getCancha(), encuentro.getCupoMinimo(), encuentro.getCupoMaximo(),
                    encuentro.getOrganizador(), encuentro.getEstado(), encuentro.getParticipantes(),
                    encuentro.getListaEspera(), encuentro.getResultado());
            propuesta.actualizar(comando.nombre(), comando.deporte(), comando.fechaHora(), comando.fechaHoraFin(),
                    comando.cancha(), comando.cupoMinimo(), comando.cupoMaximo(),
                    comando.organizador(), comando.participantes());
            DisponibilidadEncuentros.validar(encuentros.listarTodos(), propuesta, encuentro.getId());
            encuentro.actualizar(comando.nombre(), comando.deporte(), comando.fechaHora(), comando.fechaHoraFin(),
                    comando.cancha(), comando.cupoMinimo(), comando.cupoMaximo(),
                    comando.organizador(), comando.participantes());
            encuentros.guardar(encuentro);
        });
        return encontrado;
    }
}
