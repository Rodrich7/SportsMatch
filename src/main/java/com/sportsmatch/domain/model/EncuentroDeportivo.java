package com.sportsmatch.domain.model;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

public class EncuentroDeportivo {

    private Long id;
    private String nombre;
    private String deporte;
    private LocalDateTime fechaHora;
    private LocalDateTime fechaHoraFin;
    private String cancha;
    private int cupoMinimo;
    private int cupoMaximo;
    private String organizador;
    private EstadoEncuentro estado;
    private String resultado;
    private final List<String> participantes = new ArrayList<>();
    private final List<String> listaEspera = new ArrayList<>();

    public EncuentroDeportivo(Long id, String deporte, LocalDateTime fechaHora, String cancha,
                              int cupoMinimo, int cupoMaximo, String organizador) {
        this(id, deporte, fechaHora, fechaHora == null ? null : fechaHora.plusHours(1), cancha,
                cupoMinimo, cupoMaximo, organizador);
    }

    public EncuentroDeportivo(Long id, String deporte, LocalDateTime fechaHora, LocalDateTime fechaHoraFin,
                              String cancha, int cupoMinimo, int cupoMaximo, String organizador) {
        this(id, "Encuentro " + (deporte == null ? "deportivo" : deporte), deporte, fechaHora,
                fechaHoraFin, cancha, cupoMinimo, cupoMaximo, organizador, true);
    }

    public EncuentroDeportivo(Long id, String nombre, String deporte, LocalDateTime fechaHora,
                              LocalDateTime fechaHoraFin, String cancha, int cupoMinimo,
                              int cupoMaximo, String organizador) {
        this(id, nombre, deporte, fechaHora, fechaHoraFin, cancha, cupoMinimo, cupoMaximo, organizador, true);
    }

    private EncuentroDeportivo(Long id, String nombre, String deporte, LocalDateTime fechaHora, LocalDateTime fechaHoraFin,
                               String cancha, int cupoMinimo, int cupoMaximo, String organizador,
                               boolean validarCatalogo) {
        this.id = id;
        this.nombre = validarTexto(nombre, "El nombre del encuentro es obligatorio");
        if (this.nombre.length() > 100) {
            throw new IllegalArgumentException("El nombre no puede superar los 100 caracteres");
        }
        this.deporte = validarCatalogo ? CatalogoDeportivo.validarDeporte(deporte)
                : validarTexto(deporte, "El deporte es obligatorio");
        this.fechaHora = Objects.requireNonNull(fechaHora, "La fecha y hora son obligatorias");
        if (validarCatalogo) {
            validarInicioFuturo(fechaHora);
        }
        this.fechaHoraFin = validarFin(fechaHora, fechaHoraFin);
        this.cancha = validarCatalogo ? CatalogoDeportivo.validarCancha(cancha)
                : validarTexto(cancha, "La cancha es obligatoria");
        validarCupos(cupoMinimo, cupoMaximo);
        this.cupoMinimo = cupoMinimo;
        this.cupoMaximo = cupoMaximo;
        this.organizador = validarTexto(organizador, "El organizador es obligatorio");
        this.estado = EstadoEncuentro.BORRADOR;
    }

    public static EncuentroDeportivo restaurar(Long id, String deporte, LocalDateTime fechaHora, String cancha,
                                               int cupoMinimo, int cupoMaximo, String organizador,
                                               EstadoEncuentro estado, List<String> participantes) {
        return restaurar(id, deporte, fechaHora, cancha, cupoMinimo, cupoMaximo, organizador,
                estado, participantes, null);
    }

    public static EncuentroDeportivo restaurar(Long id, String deporte, LocalDateTime fechaHora, String cancha,
                                               int cupoMinimo, int cupoMaximo, String organizador,
                                               EstadoEncuentro estado, List<String> participantes, String resultado) {
        EncuentroDeportivo encuentro = new EncuentroDeportivo(
                id, "Encuentro " + id, deporte, fechaHora, fechaHora == null ? null : fechaHora.plusHours(1),
                cancha, cupoMinimo, cupoMaximo, organizador, false);
        encuentro.estado = Objects.requireNonNull(estado, "El estado es obligatorio");
        encuentro.participantes.addAll(participantes);
        encuentro.resultado = resultado;
        return encuentro;
    }

    public static EncuentroDeportivo restaurar(Long id, String deporte, LocalDateTime fechaHora,
                                               LocalDateTime fechaHoraFin, String cancha,
                                               int cupoMinimo, int cupoMaximo, String organizador,
                                               EstadoEncuentro estado, List<String> participantes, String resultado) {
        return restaurar(id, "Encuentro " + id, deporte, fechaHora, fechaHoraFin, cancha,
                cupoMinimo, cupoMaximo, organizador, estado, participantes, resultado);
    }

    public static EncuentroDeportivo restaurar(Long id, String nombre, String deporte, LocalDateTime fechaHora,
                                               LocalDateTime fechaHoraFin, String cancha,
                                               int cupoMinimo, int cupoMaximo, String organizador,
                                               EstadoEncuentro estado, List<String> participantes, String resultado) {
        EncuentroDeportivo encuentro = new EncuentroDeportivo(id, nombre == null || nombre.isBlank()
                ? "Encuentro " + id : nombre, deporte, fechaHora,
                fechaHoraFin == null ? fechaHora.plusHours(1) : fechaHoraFin,
                cancha, cupoMinimo, cupoMaximo, organizador, false);
        encuentro.estado = Objects.requireNonNull(estado, "El estado es obligatorio");
        encuentro.participantes.addAll(participantes);
        encuentro.resultado = resultado;
        return encuentro;
    }

    public static EncuentroDeportivo restaurar(Long id, String nombre, String deporte, LocalDateTime fechaHora,
                                               LocalDateTime fechaHoraFin, String cancha, int cupoMinimo,
                                               int cupoMaximo, String organizador, EstadoEncuentro estado,
                                               List<String> participantes, List<String> listaEspera, String resultado) {
        EncuentroDeportivo encuentro = restaurar(id, nombre, deporte, fechaHora, fechaHoraFin, cancha,
                cupoMinimo, cupoMaximo, organizador, estado, participantes, resultado);
        encuentro.listaEspera.addAll(listaEspera == null ? List.of() : listaEspera);
        return encuentro;
    }

    private LocalDateTime validarFin(LocalDateTime inicio, LocalDateTime fin) {
        Objects.requireNonNull(fin, "La hora de culminación es obligatoria");
        if (!fin.isAfter(inicio)) {
            throw new IllegalArgumentException("La hora de culminación debe ser posterior a la hora de inicio");
        }
        return fin;
    }

    private void validarInicioFuturo(LocalDateTime inicio) {
        if (!inicio.isAfter(LocalDateTime.now(ZoneId.of("America/Lima")))) {
            throw new IllegalArgumentException("La fecha y hora de inicio deben ser futuras");
        }
    }

    private String validarTexto(String valor, String mensajeError) {
        if (valor == null || valor.isBlank()) {
            throw new IllegalArgumentException(mensajeError);
        }
        return valor.trim();
    }

    private void validarCupos(int cupoMinimo, int cupoMaximo) {
        if (cupoMinimo <= 0 || cupoMaximo <= 0 || cupoMinimo > cupoMaximo) {
            throw new IllegalArgumentException("Los cupos deben ser positivos y el mínimo no puede superar al máximo");
        }
    }

    public Long getId() {
        return id;
    }

    public String getDeporte() {
        return deporte;
    }

    public String getNombre() { return nombre; }

    public LocalDateTime getFechaHora() {
        return fechaHora;
    }

    public LocalDateTime getFechaHoraFin() {
        return fechaHoraFin;
    }

    public String getCancha() {
        return cancha;
    }

    public int getCupoMinimo() {
        return cupoMinimo;
    }

    public int getCupoMaximo() {
        return cupoMaximo;
    }

    public EstadoEncuentro getEstado() {
        return estado;
    }

    public String getResultado() {
        return resultado;
    }

    public String getOrganizador() {
        return organizador;
    }

    public List<String> getParticipantes() {
        return List.copyOf(participantes);
    }

    public List<String> getListaEspera() { return List.copyOf(listaEspera); }

    public void agregarAListaEspera(String participante) {
        String nombreParticipante = validarTexto(participante, "El nombre del participante es obligatorio");
        if (estado != EstadoEncuentro.ABIERTO) {
            throw new IllegalStateException("La lista de espera solo está disponible con inscripciones abiertas");
        }
        if (participantes.size() < cupoMaximo) {
            throw new IllegalStateException("Todavía hay cupos disponibles; puedes inscribirte directamente");
        }
        boolean yaEstaRegistrado = participantes.stream().anyMatch(p -> p.equalsIgnoreCase(nombreParticipante))
                || listaEspera.stream().anyMatch(p -> p.equalsIgnoreCase(nombreParticipante));
        if (yaEstaRegistrado) throw new IllegalArgumentException("El participante ya está inscrito o en lista de espera");
        listaEspera.add(nombreParticipante);
    }

    public void actualizar(String nombre, String deporte, LocalDateTime inicio, LocalDateTime fin, String cancha,
                          int cupoMinimo, int cupoMaximo, String organizador, List<String> nuevosParticipantes) {
        if (estado == EstadoEncuentro.FINALIZADO || estado == EstadoEncuentro.CANCELADO) {
            throw new IllegalStateException("No se puede editar un encuentro finalizado o cancelado");
        }
        String deporteValidado = CatalogoDeportivo.validarDeporte(deporte);
        String nombreValidado = validarTexto(nombre, "El nombre del encuentro es obligatorio");
        if (nombreValidado.length() > 100) {
            throw new IllegalArgumentException("El nombre no puede superar los 100 caracteres");
        }
        String canchaValidada = CatalogoDeportivo.validarCancha(cancha);
        Objects.requireNonNull(inicio, "La fecha y hora de inicio son obligatorias");
        if (!inicio.equals(fechaHora)) {
            validarInicioFuturo(inicio);
        }
        LocalDateTime finValidado = validarFin(inicio, fin);
        validarCupos(cupoMinimo, cupoMaximo);
        String organizadorValidado = validarTexto(organizador, "El organizador es obligatorio");
        if (nuevosParticipantes == null || nuevosParticipantes.size() > cupoMaximo
                || nuevosParticipantes.size() < cupoMinimo && estado != EstadoEncuentro.BORRADOR
                && estado != EstadoEncuentro.ABIERTO) {
            throw new IllegalArgumentException("La lista de participantes no es compatible con los cupos del encuentro");
        }
        List<String> participantesValidados = nuevosParticipantes.stream()
                .map(participante -> validarTexto(participante, "El nombre del participante es obligatorio"))
                .toList();
        if (participantesValidados.stream().map(participante -> participante.toLowerCase(Locale.ROOT)).distinct().count()
                != participantesValidados.size()) {
            throw new IllegalArgumentException("No se puede inscribir dos veces al mismo participante");
        }
        long vacantesPorRetiro = participantes.stream()
                .filter(actual -> participantesValidados.stream().noneMatch(nuevo -> nuevo.equalsIgnoreCase(actual)))
                .count();
        this.nombre = nombreValidado;
        this.deporte = deporteValidado;
        this.fechaHora = inicio;
        this.fechaHoraFin = finValidado;
        this.cancha = canchaValidada;
        this.cupoMinimo = cupoMinimo;
        this.cupoMaximo = cupoMaximo;
        this.organizador = organizadorValidado;
        this.participantes.clear();
        this.participantes.addAll(participantesValidados);
        for (long i = 0; i < vacantesPorRetiro && !listaEspera.isEmpty()
                && this.participantes.size() < cupoMaximo && estado == EstadoEncuentro.ABIERTO; i++) {
            this.participantes.add(listaEspera.removeFirst());
        }
    }

    public void inscribirParticipante(String participante) {
        String nombre = validarTexto(participante, "El nombre del participante es obligatorio");
        if (estado != EstadoEncuentro.ABIERTO) {
            throw new IllegalStateException("Las inscripciones deben estar ABIERTAS");
        }
        if (participantes.stream().anyMatch(inscrito -> inscrito.equalsIgnoreCase(nombre))) {
            throw new IllegalArgumentException("El participante ya está inscrito");
        }
        if (participantes.size() >= cupoMaximo) {
            throw new IllegalStateException("No hay cupos disponibles");
        }
        participantes.add(nombre);
    }

    public void abrirInscripciones() {
        cambiarEstado(EstadoEncuentro.BORRADOR, EstadoEncuentro.ABIERTO, "abrir inscripciones");
    }

    public void cerrarInscripciones() {
        if (participantes.size() < cupoMinimo) {
            throw new IllegalStateException(
                    "Se necesitan al menos " + cupoMinimo + " participantes para cerrar las inscripciones");
        }
        cambiarEstado(EstadoEncuentro.ABIERTO, EstadoEncuentro.CERRADO, "cerrar inscripciones");
    }

    public void confirmar() {
        cambiarEstado(EstadoEncuentro.CERRADO, EstadoEncuentro.CONFIRMADO, "confirmar");
    }

    public void iniciar() {
        cambiarEstado(EstadoEncuentro.CONFIRMADO, EstadoEncuentro.EN_JUEGO, "iniciar");
    }

    public void finalizar(String resultado) {
        String resultadoValidado = validarTexto(resultado, "El resultado es obligatorio");
        if (resultadoValidado.length() > 200) {
            throw new IllegalArgumentException("El resultado no puede superar los 200 caracteres");
        }
        cambiarEstado(EstadoEncuentro.EN_JUEGO, EstadoEncuentro.FINALIZADO, "finalizar");
        this.resultado = resultadoValidado;
    }

    public void cancelar() {
        if (estado == EstadoEncuentro.FINALIZADO || estado == EstadoEncuentro.CANCELADO) {
            throw new IllegalStateException("El encuentro no puede ser cancelado");
        }
        estado = EstadoEncuentro.CANCELADO;
    }

    private void cambiarEstado(EstadoEncuentro estadoEsperado, EstadoEncuentro nuevoEstado, String accion) {
        if (estado != estadoEsperado) {
            throw new IllegalStateException("El encuentro debe estar " + estadoEsperado + " para " + accion);
        }
        estado = nuevoEstado;
    }
}
