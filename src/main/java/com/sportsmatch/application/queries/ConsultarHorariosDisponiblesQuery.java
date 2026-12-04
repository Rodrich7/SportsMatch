package com.sportsmatch.application.queries;

import java.time.LocalDate;

public record ConsultarHorariosDisponiblesQuery(String deporte, String cancha, LocalDate fecha,
                                                int duracionHoras) {
}
