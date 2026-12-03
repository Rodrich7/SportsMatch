package com.sportsmatch.application.handlers;

import com.sportsmatch.application.commands.CrearEncuentroCommand;
import com.sportsmatch.application.ports.EncuentroDeportivoRepository;
import com.sportsmatch.domain.model.EncuentroDeportivo;
import com.sportsmatch.domain.service.DisponibilidadEncuentros;
import org.springframework.stereotype.Service;

@Service
public class CrearEncuentroHandler {

    private final EncuentroDeportivoRepository encuentros;

    public CrearEncuentroHandler(EncuentroDeportivoRepository encuentros) {
        this.encuentros = encuentros;
    }

    public EncuentroDeportivo manejar(CrearEncuentroCommand comando) {
        EncuentroDeportivo encuentro = new EncuentroDeportivo(null, comando.nombre(), comando.deporte(), comando.fechaHora(),
                comando.fechaHoraFin(),
                comando.cancha(), comando.cupoMinimo(), comando.cupoMaximo(), comando.organizador());
        DisponibilidadEncuentros.validar(encuentros.listarTodos(), encuentro, null);
        return encuentros.guardarNuevo(encuentro);
    }
}
