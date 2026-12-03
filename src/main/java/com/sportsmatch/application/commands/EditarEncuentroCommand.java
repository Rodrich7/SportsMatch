package com.sportsmatch.application.commands;

import java.time.LocalDateTime;
import java.util.List;

public record EditarEncuentroCommand(Long encuentroId, String nombre, String deporte, LocalDateTime fechaHora,
                                     LocalDateTime fechaHoraFin, String cancha, int cupoMinimo,
                                     int cupoMaximo, String organizador, List<String> participantes) {
}
