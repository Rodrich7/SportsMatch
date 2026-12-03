package com.sportsmatch.presentation.web;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ListaEsperaRequest(
        @NotBlank(message = "El nombre del participante es obligatorio")
        @Size(max = 100, message = "El nombre no puede superar los 100 caracteres") String participante) {
}
