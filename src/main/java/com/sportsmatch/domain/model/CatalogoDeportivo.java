package com.sportsmatch.domain.model;

import java.util.List;
import java.util.Locale;

public final class CatalogoDeportivo {

    private static final List<Deporte> DEPORTES = List.of(
            new Deporte("Fútbol", TipoReserva.POR_DEPORTE),
            new Deporte("Vóley", TipoReserva.POR_CANCHA),
            new Deporte("Básquet", TipoReserva.POR_CANCHA),
            new Deporte("Tenis", TipoReserva.POR_DEPORTE)
    );
    private static final List<String> CANCHAS = List.of("Cancha Central", "Cancha Norte", "Cancha Sur");

    private CatalogoDeportivo() {
    }

    public static List<Deporte> deportes() {
        return DEPORTES;
    }

    public static List<String> canchas() {
        return CANCHAS;
    }

    public static String validarDeporte(String nombre) {
        return DEPORTES.stream()
                .filter(deporte -> deporte.nombre().equalsIgnoreCase(nombre == null ? "" : nombre.trim()))
                .map(Deporte::nombre)
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Selecciona un deporte de la lista disponible"));
    }

    public static String validarCancha(String nombre) {
        return CANCHAS.stream()
                .filter(cancha -> cancha.toLowerCase(Locale.ROOT)
                        .equals((nombre == null ? "" : nombre.trim()).toLowerCase(Locale.ROOT)))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Selecciona una cancha de la lista disponible"));
    }

    public static TipoReserva tipoReserva(String deporte) {
        String valido = validarDeporte(deporte);
        return DEPORTES.stream().filter(opcion -> opcion.nombre().equals(valido))
                .map(Deporte::tipoReserva).findFirst().orElseThrow();
    }

    public record Deporte(String nombre, TipoReserva tipoReserva) {
    }

    public enum TipoReserva {
        POR_DEPORTE,
        POR_CANCHA
    }
}
