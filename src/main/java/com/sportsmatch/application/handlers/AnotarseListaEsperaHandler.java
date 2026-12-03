package com.sportsmatch.application.handlers;

import com.sportsmatch.application.commands.AnotarseListaEsperaCommand;
import com.sportsmatch.application.ports.EncuentroDeportivoRepository;
import com.sportsmatch.domain.model.EncuentroDeportivo;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class AnotarseListaEsperaHandler {
    private final EncuentroDeportivoRepository encuentros;

    public AnotarseListaEsperaHandler(EncuentroDeportivoRepository encuentros) {
        this.encuentros = encuentros;
    }

    public Optional<EncuentroDeportivo> manejar(AnotarseListaEsperaCommand comando) {
        Optional<EncuentroDeportivo> encontrado = encuentros.buscarPorId(comando.encuentroId());
        encontrado.ifPresent(encuentro -> {
            encuentro.agregarAListaEspera(comando.participante());
            encuentros.guardar(encuentro);
        });
        return encontrado;
    }
}
