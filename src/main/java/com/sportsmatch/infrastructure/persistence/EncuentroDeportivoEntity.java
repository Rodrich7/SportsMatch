package com.sportsmatch.infrastructure.persistence;

import com.sportsmatch.domain.model.EstadoEncuentro;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "encuentros_deportivos")
public class EncuentroDeportivoEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 100)
    private String nombre;

    @Column(nullable = false)
    private String deporte;

    @Column(name = "fecha_hora", nullable = false)
    private LocalDateTime fechaHora;

    @Column(name = "fecha_hora_fin")
    private LocalDateTime fechaHoraFin;

    @Column(nullable = false)
    private String cancha;

    @Column(name = "cupo_minimo", nullable = false)
    private int cupoMinimo;

    @Column(name = "cupo_maximo", nullable = false)
    private int cupoMaximo;

    @Column(nullable = false)
    private String organizador;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EstadoEncuentro estado;

    @Column(length = 200)
    private String resultado;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "encuentro_participantes", joinColumns = @JoinColumn(name = "encuentro_id"))
    @Column(name = "participante", nullable = false)
    private List<String> participantes = new ArrayList<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "encuentro_lista_espera", joinColumns = @JoinColumn(name = "encuentro_id"))
    @Column(name = "participante", nullable = false)
    private List<String> listaEspera = new ArrayList<>();

    protected EncuentroDeportivoEntity() {
    }

    EncuentroDeportivoEntity(Long id, String deporte, LocalDateTime fechaHora, String cancha,
                             int cupoMinimo, int cupoMaximo, String organizador, EstadoEncuentro estado,
                             List<String> participantes, String resultado) {
        this(id, deporte, fechaHora, fechaHora == null ? null : fechaHora.plusHours(1), cancha,
                cupoMinimo, cupoMaximo, organizador, estado, participantes, resultado);
    }

    EncuentroDeportivoEntity(Long id, String deporte, LocalDateTime fechaHora, LocalDateTime fechaHoraFin,
                             String cancha, int cupoMinimo, int cupoMaximo, String organizador,
                             EstadoEncuentro estado, List<String> participantes, String resultado) {
        this.id = id;
        this.nombre = "Encuentro " + (id == null ? "deportivo" : id);
        this.deporte = deporte;
        this.fechaHora = fechaHora;
        this.fechaHoraFin = fechaHoraFin;
        this.cancha = cancha;
        this.cupoMinimo = cupoMinimo;
        this.cupoMaximo = cupoMaximo;
        this.organizador = organizador;
        this.estado = estado;
        this.participantes = new ArrayList<>(participantes);
        this.resultado = resultado;
    }

    EncuentroDeportivoEntity(Long id, String nombre, String deporte, LocalDateTime fechaHora,
                             LocalDateTime fechaHoraFin, String cancha, int cupoMinimo, int cupoMaximo,
                             String organizador, EstadoEncuentro estado, List<String> participantes,
                             String resultado) {
        this(id, deporte, fechaHora, fechaHoraFin, cancha, cupoMinimo, cupoMaximo,
                organizador, estado, participantes, resultado);
        this.nombre = nombre;
    }

    EncuentroDeportivoEntity(Long id, String nombre, String deporte, LocalDateTime fechaHora,
                             LocalDateTime fechaHoraFin, String cancha, int cupoMinimo, int cupoMaximo,
                             String organizador, EstadoEncuentro estado, List<String> participantes,
                             List<String> listaEspera, String resultado) {
        this(id, nombre, deporte, fechaHora, fechaHoraFin, cancha, cupoMinimo, cupoMaximo,
                organizador, estado, participantes, resultado);
        this.listaEspera = new ArrayList<>(listaEspera);
    }

    Long getId() { return id; }
    String getNombre() { return nombre; }
    String getDeporte() { return deporte; }
    LocalDateTime getFechaHora() { return fechaHora; }
    LocalDateTime getFechaHoraFin() { return fechaHoraFin; }
    String getCancha() { return cancha; }
    int getCupoMinimo() { return cupoMinimo; }
    int getCupoMaximo() { return cupoMaximo; }
    String getOrganizador() { return organizador; }
    EstadoEncuentro getEstado() { return estado; }
    String getResultado() { return resultado; }
    List<String> getParticipantes() { return participantes; }
    List<String> getListaEspera() { return listaEspera; }
}
