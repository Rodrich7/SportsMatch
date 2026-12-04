package com.sportsmatch.application.ports;

import com.sportsmatch.domain.model.EncuentroDeportivo;

import java.util.Optional;
import java.util.List;

public interface EncuentroDeportivoRepository {

    Optional<EncuentroDeportivo> buscarPorId(Long id);

    List<EncuentroDeportivo> listarTodos();

    EncuentroDeportivo guardarNuevo(EncuentroDeportivo encuentro);

    void guardar(EncuentroDeportivo encuentro);
}
