package com.sportsmatch.presentation.web;

import com.sportsmatch.application.handlers.ObtenerCatalogoDeportivoHandler;
import com.sportsmatch.application.queries.ObtenerCatalogoDeportivoQuery;
import com.sportsmatch.presentation.web.dto.CatalogoDeportivoResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/catalogo")
public class CatalogoDeportivoController {

    private final ObtenerCatalogoDeportivoHandler obtenerCatalogoHandler;

    public CatalogoDeportivoController(ObtenerCatalogoDeportivoHandler obtenerCatalogoHandler) {
        this.obtenerCatalogoHandler = obtenerCatalogoHandler;
    }

    @GetMapping
    public CatalogoDeportivoResponse obtenerCatalogo() {
        var catalogo = obtenerCatalogoHandler.manejar(new ObtenerCatalogoDeportivoQuery());
        return new CatalogoDeportivoResponse(catalogo.deportes(), catalogo.canchas());
    }
}
