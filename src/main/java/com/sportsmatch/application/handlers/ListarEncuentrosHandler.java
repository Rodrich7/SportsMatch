package com.sportsmatch.application.handlers;

import com.sportsmatch.application.ports.EncuentroDeportivoRepository;
import com.sportsmatch.application.queries.ListarEncuentrosQuery;
import com.sportsmatch.domain.model.EncuentroDeportivo;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;

@Service
public class ListarEncuentrosHandler {

    private final EncuentroDeportivoRepository encuentros;

    public ListarEncuentrosHandler(EncuentroDeportivoRepository encuentros) {
        this.encuentros = encuentros;
    }

    public List<EncuentroDeportivo> manejar(ListarEncuentrosQuery query) {
        return encuentros.listarTodos().stream()
                .sorted(Comparator.comparing(EncuentroDeportivo::getId).reversed())
                .toList();
    }
}
