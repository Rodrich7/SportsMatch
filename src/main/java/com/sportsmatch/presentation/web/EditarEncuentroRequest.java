package com.sportsmatch.presentation.web;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.List;

public record EditarEncuentroRequest(
        @NotBlank(message = "El nombre del encuentro es obligatorio")
        @Size(max = 100, message = "El nombre no puede superar los 100 caracteres") String nombre,
        @NotBlank(message = "El deporte es obligatorio") String deporte,
        @NotNull(message = "La fecha y hora de inicio son obligatorias") LocalDateTime fechaHora,
        @NotNull(message = "La hora de culminación es obligatoria") LocalDateTime fechaHoraFin,
        @NotBlank(message = "La cancha es obligatoria") String cancha,
        @NotNull(message = "El cupo mínimo es obligatorio")
        @Positive(message = "El cupo mínimo debe ser mayor que cero") Integer cupoMinimo,
        @NotNull(message = "El cupo máximo es obligatorio")
        @Positive(message = "El cupo máximo debe ser mayor que cero") Integer cupoMaximo,
        @NotBlank(message = "El organizador es obligatorio") String organizador,
        @NotNull(message = "La lista de participantes es obligatoria") List<String> participantes) {
}
