package com.sportsmatch.domain.service;

import com.sportsmatch.domain.model.CatalogoDeportivo;
import com.sportsmatch.domain.model.EncuentroDeportivo;
import com.sportsmatch.domain.model.EstadoEncuentro;

import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;

public final class DisponibilidadEncuentros {

    private DisponibilidadEncuentros() {
    }

    public static void validar(List<EncuentroDeportivo> existentes, EncuentroDeportivo candidato, Long excluirId) {
        boolean candidatoPorCancha = reservaPorCancha(candidato);
        Optional<EncuentroDeportivo> conflicto = existentes.stream()
                .filter(encuentro -> !Objects.equals(encuentro.getId(), excluirId))
                .filter(encuentro -> encuentro.getEstado() != EstadoEncuentro.CANCELADO
                        && encuentro.getEstado() != EstadoEncuentro.FINALIZADO)
                .filter(encuentro -> candidato.getFechaHora().isBefore(encuentro.getFechaHoraFin())
                        && encuentro.getFechaHora().isBefore(candidato.getFechaHoraFin()))
                .filter(encuentro -> hayConflicto(candidato, encuentro, candidatoPorCancha))
                .findFirst();

        conflicto.ifPresent(encuentro -> {
            boolean mismoRecursoCancha = (candidatoPorCancha || reservaPorCancha(encuentro))
                    && candidato.getCancha().equalsIgnoreCase(encuentro.getCancha());
            throw new IllegalStateException(mismoRecursoCancha
                    ? "La cancha ya está reservada en ese horario"
                    : "Ya existe un encuentro de ese deporte en ese horario");
        });
    }

    public static List<LocalDateTime> horariosDisponibles(List<EncuentroDeportivo> existentes,
                                                           String deporte, String cancha,
                                                           LocalDate fecha, int duracionHoras) {
        String deporteValido = CatalogoDeportivo.validarDeporte(deporte);
        String canchaValida = CatalogoDeportivo.validarCancha(cancha);
        Objects.requireNonNull(fecha, "La fecha es obligatoria");
        if (duracionHoras < 1 || duracionHoras > 12) {
            throw new IllegalArgumentException("La duración debe estar entre 1 y 12 horas");
        }
        boolean porCancha = CatalogoDeportivo.tipoReserva(deporteValido) == CatalogoDeportivo.TipoReserva.POR_CANCHA;
        List<LocalDateTime> horarios = new ArrayList<>();
        LocalDateTime ahora = LocalDateTime.now(ZoneId.of("America/Lima"));
        for (LocalTime hora = LocalTime.of(8, 0); !hora.plusHours(duracionHoras).isAfter(LocalTime.of(22, 0)); hora = hora.plusMinutes(30)) {
            LocalDateTime inicio = fecha.atTime(hora);
            LocalDateTime fin = inicio.plusHours(duracionHoras);
            if (!inicio.isAfter(ahora)) continue;
            boolean ocupada = existentes.stream()
                    .filter(e -> e.getEstado() != EstadoEncuentro.CANCELADO && e.getEstado() != EstadoEncuentro.FINALIZADO)
                    .filter(e -> inicio.isBefore(e.getFechaHoraFin()) && e.getFechaHora().isBefore(fin))
                    .anyMatch(e -> {
                        boolean recursoPorCancha = porCancha || reservaPorCancha(e);
                        return recursoPorCancha
                                ? canchaValida.equalsIgnoreCase(e.getCancha())
                                : deporteValido.equalsIgnoreCase(e.getDeporte());
                    });
            if (!ocupada) horarios.add(inicio);
        }
        return List.copyOf(horarios);
    }

    private static boolean hayConflicto(EncuentroDeportivo candidato, EncuentroDeportivo existente,
                                        boolean candidatoPorCancha) {
        boolean mismaCancha = candidato.getCancha().equalsIgnoreCase(existente.getCancha());
        if (candidatoPorCancha || reservaPorCancha(existente)) {
            return mismaCancha;
        }
        return candidato.getDeporte().equalsIgnoreCase(existente.getDeporte());
    }

    private static boolean reservaPorCancha(EncuentroDeportivo encuentro) {
        try {
            return CatalogoDeportivo.tipoReserva(encuentro.getDeporte())
                    == CatalogoDeportivo.TipoReserva.POR_CANCHA;
        } catch (IllegalArgumentException deporteAnteriorNoCatalogado) {
            return false;
        }
    }
}
