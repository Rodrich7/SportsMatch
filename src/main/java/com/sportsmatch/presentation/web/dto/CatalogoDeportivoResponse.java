package com.sportsmatch.presentation.web.dto;

import com.sportsmatch.domain.model.CatalogoDeportivo;

import java.util.List;

public record CatalogoDeportivoResponse(List<CatalogoDeportivo.Deporte> deportes, List<String> canchas) {
}
