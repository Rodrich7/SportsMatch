package com.sportsmatch.application.handlers;

import com.sportsmatch.application.queries.CatalogoDeportivoView;
import com.sportsmatch.application.queries.ObtenerCatalogoDeportivoQuery;
import com.sportsmatch.domain.model.CatalogoDeportivo;
import org.springframework.stereotype.Service;

@Service
public class ObtenerCatalogoDeportivoHandler {

    public CatalogoDeportivoView manejar(ObtenerCatalogoDeportivoQuery query) {
        return new CatalogoDeportivoView(CatalogoDeportivo.deportes(), CatalogoDeportivo.canchas());
    }
}
