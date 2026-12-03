package com.sportsmatch.application.queries;

import com.sportsmatch.domain.model.CatalogoDeportivo;

import java.util.List;

public record CatalogoDeportivoView(List<CatalogoDeportivo.Deporte> deportes, List<String> canchas) {
}
