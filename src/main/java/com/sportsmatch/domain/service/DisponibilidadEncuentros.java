package com.sportsmatch.domain.service;

import com.sportsmatch.domain.model.CatalogoDeportivo;
import com.sportsmatch.domain.model.EncuentroDeportivo;
import com.sportsmatch.domain.model.EstadoEncuentro;

import java.util.List;
import java.util.Objects;
import java.util.Optional;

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
