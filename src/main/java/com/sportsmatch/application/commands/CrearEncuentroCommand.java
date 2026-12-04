package com.sportsmatch.application.commands;

import java.time.LocalDateTime;

public record CrearEncuentroCommand(String nombre, String deporte, LocalDateTime fechaHora, LocalDateTime fechaHoraFin, String cancha,
                                    int cupoMinimo, int cupoMaximo, String organizador) {
}
