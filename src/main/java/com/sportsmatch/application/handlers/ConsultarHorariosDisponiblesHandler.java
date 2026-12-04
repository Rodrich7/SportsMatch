package com.sportsmatch.application.handlers;

import com.sportsmatch.application.ports.EncuentroDeportivoRepository;
import com.sportsmatch.application.queries.ConsultarHorariosDisponiblesQuery;
import com.sportsmatch.domain.model.EncuentroDeportivo;
import com.sportsmatch.domain.service.DisponibilidadEncuentros;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ConsultarHorariosDisponiblesHandler {

    private final EncuentroDeportivoRepository encuentros;

    public ConsultarHorariosDisponiblesHandler(EncuentroDeportivoRepository encuentros) {
        this.encuentros = encuentros;
    }

    public List<LocalDateTime> manejar(ConsultarHorariosDisponiblesQuery consulta) {
        List<EncuentroDeportivo> existentes = encuentros.listarTodos();
        return DisponibilidadEncuentros.horariosDisponibles(existentes, consulta.deporte(),
                consulta.cancha(), consulta.fecha(), consulta.duracionHoras());
    }
}
