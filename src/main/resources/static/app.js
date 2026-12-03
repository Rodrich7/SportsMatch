const apiUrl = "/api/encuentros";
const createForm = document.querySelector("#createForm");
const lookupId = document.querySelector("#encuentroId");
const notice = document.querySelector("#notice");
const emptyState = document.querySelector("#emptyState");
const encounterCard = document.querySelector("#encuentroCard");
const actionButtons = document.querySelector("#actionButtons");
const participantForm = document.querySelector("#participantForm");
const waitlistForm = document.querySelector("#waitlistForm");
const resultForm = document.querySelector("#resultForm");
const editForm = document.querySelector("#editForm");
const editEncounterButton = document.querySelector("#editEncounterButton");
const actionNotice = document.querySelector("#actionNotice");
const adminDialog = document.querySelector("#adminDialog");
const adminLoginForm = document.querySelector("#adminLoginForm");
const adminLoginError = document.querySelector("#adminLoginError");
const adminLoginButton = document.querySelector("#adminLoginButton");
const adminLogoutButton = document.querySelector("#adminLogoutButton");
const adminStatusText = document.querySelector("#adminStatusText");
const shareEncounterButton = document.querySelector("#shareEncounterButton");
const downloadCardButton = document.querySelector("#downloadCardButton");
const profileDialog = document.querySelector("#profileDialog");
const profileForm = document.querySelector("#profileForm");
const profileButton = document.querySelector("#profileButton");
const profileNameInput = document.querySelector("#profileName");
const profileSportSelect = document.querySelector("#profileSport");
const profileHistoryList = document.querySelector("#profileHistoryList");
const profileHistoryEmpty = document.querySelector("#profileHistoryEmpty");
const profileStorageKey = "sportsmatch.profile.v1";
let adminAuthorization = null;
let currentEncounter = null;
let lookupSequence = 0;
let availabilityRequestSequence = 0;

const actionsByState = {
    BORRADOR: [["abrir-inscripciones", "Abrir inscripciones"], ["cancelar", "Cancelar encuentro"]],
    ABIERTO: [["cerrar-inscripciones", "Cerrar inscripciones"], ["cancelar", "Cancelar encuentro"]],
    CERRADO: [["confirmar", "Confirmar encuentro"], ["cancelar", "Cancelar encuentro"]],
    CONFIRMADO: [["iniciar", "Iniciar encuentro"], ["cancelar", "Cancelar encuentro"]],
    EN_JUEGO: [["cancelar", "Cancelar encuentro"]]
};

function showNotice(message, isError = false) {
    notice.textContent = message;
    notice.classList.toggle("error", isError);
    notice.hidden = false;
}

function showActionNotice(message, isError = false) {
    actionNotice.textContent = message;
    actionNotice.classList.toggle("error", isError);
    actionNotice.hidden = false;
}

function clearNotice() {
    notice.hidden = true;
    notice.textContent = "";
    notice.classList.remove("error");
}

function readProfile() {
    try {
        return JSON.parse(localStorage.getItem(profileStorageKey) || "null");
    } catch {
        return null;
    }
}

async function refreshProfileHistory() {
    const profile = readProfile();
    profileHistoryList.replaceChildren();
    if (!profile?.nombre) {
        profileHistoryEmpty.textContent = "Guarda tu nombre para ver los encuentros relacionados.";
        profileHistoryEmpty.hidden = false;
        return;
    }
    profileHistoryEmpty.textContent = "Cargando tu historial…";
    profileHistoryEmpty.hidden = false;
    try {
        const encounters = await requestEncounter(apiUrl);
        const nombre = profile.nombre.trim().toLocaleLowerCase("es-PE");
        const history = encounters.filter((encounter) => encounter.organizador?.trim().toLocaleLowerCase("es-PE") === nombre
            || encounter.participantes.some((participant) => participant.trim().toLocaleLowerCase("es-PE") === nombre));
        profileHistoryEmpty.textContent = history.length
            ? `Encuentros como organizador o participante: ${history.length}`
            : "Aún no hay encuentros asociados con este nombre.";
        for (const encounter of history) {
            const item = document.createElement("button");
            item.className = "profile-history-item";
            item.type = "button";
            const label = document.createElement("span");
            label.textContent = encounter.nombre || `Encuentro ${encounter.id}`;
            const date = document.createElement("small");
            date.textContent = new Date(encounter.fechaHora).toLocaleDateString("es-PE", { dateStyle: "medium" });
            item.append(label, date);
            item.addEventListener("click", () => {
                profileDialog.close();
                lookupId.value = String(encounter.id);
                openSelectedEncounter();
            });
            profileHistoryList.append(item);
        }
    } catch (error) {
        profileHistoryEmpty.textContent = `No se pudo cargar el historial: ${error.message}`;
    }
}

async function requestEncounter(url, options = {}) {
    const { admin = false, ...requestOptions } = options;
    const headers = { "Content-Type": "application/json", ...requestOptions.headers };
    if (admin) {
        if (!adminAuthorization) throw new Error("Inicia sesión como administrador para realizar esta acción.");
        headers.Authorization = adminAuthorization;
    }
    const response = await fetch(url, {
        ...requestOptions,
        headers
    });
    const data = await response.json().catch(() => null);

    if (!response.ok) {
        if (response.status === 401 && admin) throw new Error("Usuario o contraseña de administrador incorrectos.");
        if (response.status === 403 && admin) throw new Error("La cuenta no tiene permisos de administrador.");
        throw new Error(data?.error || data?.message || `La solicitud falló (HTTP ${response.status}).`);
    }
    return data;
}

function setSelectOptions(select, values, label) {
    select.replaceChildren(new Option(`Selecciona ${label}`, ""));
    values.forEach((value) => {
        const option = typeof value === "string" ? new Option(value, value) : new Option(value.nombre, value.nombre);
        select.add(option);
    });
}

async function loadCatalog() {
    try {
        const catalog = await requestEncounter("/api/catalogo");
        setSelectOptions(createForm.elements.deporte, catalog.deportes, "un deporte");
        setSelectOptions(createForm.elements.cancha, catalog.canchas, "una cancha");
        setSelectOptions(editForm.elements.deporte, catalog.deportes, "un deporte");
        setSelectOptions(editForm.elements.cancha, catalog.canchas, "una cancha");
        profileSportSelect.replaceChildren(new Option("Sin preferencia", ""));
        catalog.deportes.forEach((deporte) => profileSportSelect.add(new Option(deporte.nombre, deporte.nombre)));
        const profile = readProfile();
        if (profile?.deporteFavorito) profileSportSelect.value = profile.deporteFavorito;
        actualizarHorariosDisponibles();
    } catch (error) {
        showNotice(`No se pudieron cargar las opciones de deporte y cancha: ${error.message}`, true);
        createForm.querySelector("button[type='submit']").disabled = true;
    }
}

async function actualizarHorariosDisponibles() {
    const requestSequence = ++availabilityRequestSequence;
    const deporte = createForm.elements.deporte.value;
    const cancha = createForm.elements.cancha.value;
    const fecha = dateInput.value;
    const duracionHoras = Number(durationInput.value);
    fechaInput.value = "";
    fechaFinInput.value = "";
    if (!deporte || !cancha || !fecha || !Number.isInteger(duracionHoras) || duracionHoras < 1) {
        availabilitySelect.disabled = true;
        availabilitySelect.replaceChildren(new Option("Elige deporte, cancha y fecha primero", ""));
        return;
    }
    availabilitySelect.disabled = true;
    availabilitySelect.replaceChildren(new Option("Buscando horarios libres…", ""));
    const query = new URLSearchParams({
        deporte,
        cancha,
        fecha,
        duracionHoras: String(duracionHoras)
    });
    try {
        const slots = await requestEncounter(`${apiUrl}/disponibilidad?${query}`);
        if (requestSequence !== availabilityRequestSequence) return;
        availabilitySelect.replaceChildren(new Option(
            slots.length ? "Elige un horario disponible" : "No hay horarios libres ese día",
            ""
        ));
        slots.forEach((slot) => {
            const value = slot.slice(0, 16);
            const time = slot.slice(11, 16);
            availabilitySelect.add(new Option(time, value));
        });
        availabilitySelect.disabled = slots.length === 0;
    } catch (error) {
        if (requestSequence !== availabilityRequestSequence) return;
        availabilitySelect.replaceChildren(new Option("No se pudo consultar disponibilidad", ""));
        showNotice(`No se pudieron consultar los horarios: ${error.message}`, true);
    }
}

function encounterLabel(encounter) {
    const start = new Date(encounter.fechaHora).toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short" });
    return `${encounter.nombre || `Encuentro ${encounter.id}`} · ${start}`;
}

function actualizarOpcionEncuentro(encounter) {
    const id = String(encounter.id);
    let option = Array.from(lookupId.options).find((item) => item.value === id);
    if (!option) {
        option = new Option();
        lookupId.add(option);
    }
    option.value = id;
    option.textContent = encounterLabel(encounter);
}

async function loadEncounterList(selectedId = lookupId.value) {
    try {
        const encounters = await requestEncounter(apiUrl);
        lookupId.replaceChildren(new Option(
            encounters.length ? "Selecciona un encuentro" : "No hay encuentros creados",
            ""
        ));
        encounters.forEach((encounter) => actualizarOpcionEncuentro(encounter));
        if (encounters.some((encounter) => String(encounter.id) === String(selectedId))) {
            lookupId.value = String(selectedId);
        }
    } catch (error) {
        lookupId.replaceChildren(new Option("No se pudo cargar la lista", ""));
        showNotice(`No se pudieron cargar los encuentros: ${error.message}`, true);
    }
}

function renderEncounter(encounter) {
    currentEncounter = encounter;
    actualizarOpcionEncuentro(encounter);
    document.querySelector("#detalleId").textContent = encounter.id;
    document.querySelector("#detalleNombre").textContent = encounter.nombre || `Encuentro ${encounter.id}`;
    document.querySelector("#detalleDeporte").textContent = encounter.deporte;
    const formatDateTime = (value) => new Date(value).toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" });
    document.querySelector("#detalleFecha").textContent = `${formatDateTime(encounter.fechaHora)} – ${formatDateTime(encounter.fechaHoraFin)}`;
    document.querySelector("#detalleCancha").textContent = encounter.cancha;
    document.querySelector("#detalleOrganizador").textContent = encounter.organizador;
    document.querySelector("#detalleCupos").textContent = `${encounter.cupoMinimo}–${encounter.cupoMaximo}`;
    document.querySelector("#detalleParticipantes").textContent = encounter.participantes.length
        ? encounter.participantes.join(", ")
        : "Todavía no hay participantes";
    document.querySelector("#detalleListaEspera").textContent = encounter.listaEspera?.length
        ? encounter.listaEspera.join(", ")
        : "Sin personas en espera";
    document.querySelector("#detalleResultado").textContent = encounter.resultado || "";
    document.querySelector("#resultadoRow").hidden = !encounter.resultado;
    document.querySelector("#estado").textContent = encounter.estado.replaceAll("_", " ");
    renderActions(encounter.estado);

    emptyState.hidden = true;
    encounterCard.hidden = false;
}

function renderActions(state) {
    actionButtons.replaceChildren();
    const full = currentEncounter && currentEncounter.participantes.length >= currentEncounter.cupoMaximo;
    participantForm.hidden = state !== "ABIERTO" || full;
    waitlistForm.hidden = state !== "ABIERTO" || !full;
    resultForm.hidden = state !== "EN_JUEGO";
    editEncounterButton.hidden = !adminAuthorization || state === "FINALIZADO" || state === "CANCELADO";

    const actions = actionsByState[state] || [];
    if (actions.length === 0) {
        const message = document.createElement("span");
        message.className = "no-actions";
        message.textContent = state === "FINALIZADO"
            ? "El encuentro ya finalizó."
            : "El encuentro está cancelado.";
        actionButtons.append(message);
        return;
    }

    for (const [action, label] of actions) {
        const button = document.createElement("button");
        button.className = action === "cancelar" ? "button button-cancel" : "button button-action";
        button.type = "button";
        button.dataset.action = action;
        button.textContent = label;
        actionButtons.append(button);
    }
}

function setSubmitting(form, isSubmitting, idleText) {
    const button = form.querySelector("button[type='submit']");
    button.disabled = isSubmitting;
    button.textContent = isSubmitting ? "Procesando…" : idleText;
}

createForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearNotice();

    const formData = new FormData(createForm);
    const fechaHora = formData.get("fechaHora");
    const duracionHoras = Number(formData.get("duracionHoras"));
    actualizarHoraFin();
    const fechaHoraFin = fechaFinInput.value;
    const minimo = Number(formData.get("cupoMinimo"));
    const maximo = Number(formData.get("cupoMaximo"));

    const nombre = formData.get("nombre").trim();
    const deporte = formData.get("deporte").trim();
    const cancha = formData.get("cancha").trim();
    const organizador = formData.get("organizador").trim();

    if (!nombre || !deporte || !fechaHora || !cancha || !organizador || !minimo || !maximo) {
        showNotice("Completa nombre, deporte, fecha, duración, cancha, cupos y organizador.", true);
        createForm.querySelector(":invalid")?.focus();
        return;
    }
    if (!dateInput.checkValidity()) {
        showNotice("La fecha debe ser actual o futura.", true);
        dateInput.focus();
        return;
    }
    if (!Number.isInteger(duracionHoras) || duracionHoras < 1 || !fechaHoraFin || fechaHoraFin <= fechaHora) {
        showNotice("La duración debe ser un número entero de horas mayor que cero.", true);
        durationInput.focus();
        return;
    }
    if (!Number.isInteger(minimo) || !Number.isInteger(maximo) || minimo < 1 || maximo < 1) {
        showNotice("Los cupos deben ser números enteros mayores que cero.", true);
        createForm.elements.cupoMinimo.focus();
        return;
    }
    if (minimo > maximo) {
        showNotice("El cupo mínimo no puede superar al máximo.", true);
        return;
    }

    const payload = {
        nombre,
        deporte,
        fechaHora,
        fechaHoraFin,
        cancha,
        cupoMinimo: minimo,
        cupoMaximo: maximo,
        organizador
    };

    setSubmitting(createForm, true, "Crear encuentro →");
    try {
        const encounter = await requestEncounter(apiUrl, {
            method: "POST",
            body: JSON.stringify(payload)
        });
        createForm.reset();
        actualizarHoraFin();
        actualizarHorariosDisponibles();
        resultForm.reset();
        await loadEncounterList(String(encounter.id));
        lookupId.value = String(encounter.id);
        lookupSequence++;
        renderEncounter(encounter);
        showNotice(`Encuentro creado y añadido a la lista (#${encounter.id}).`);
    } catch (error) {
        showNotice(error.message, true);
    } finally {
        setSubmitting(createForm, false, "Crear encuentro →");
    }
});

async function openSelectedEncounter() {
    clearNotice();
    const requestSequence = ++lookupSequence;
    const id = lookupId.value.trim();
    if (!id || !Number.isSafeInteger(Number(id)) || Number(id) < 1) {
        showNotice("Selecciona un encuentro de la lista.", true);
        lookupId.focus();
        return;
    }

    encounterCard.hidden = true;
    emptyState.hidden = false;
    document.querySelector("#estado").textContent = "";
    actionButtons.replaceChildren();
    actionNotice.hidden = true;
    actionNotice.textContent = "";
    participantForm.hidden = true;
    waitlistForm.hidden = true;
    resultForm.hidden = true;
    resultForm.reset();
    editForm.hidden = true;
    editForm.reset();
    emptyState.querySelector("p").textContent = "Buscando encuentro…";
    emptyState.querySelector("span:last-child").textContent = "Consultando el encuentro seleccionado.";
    try {
        const encounter = await requestEncounter(`${apiUrl}/${encodeURIComponent(id)}`);
        if (requestSequence !== lookupSequence) return;
        renderEncounter(encounter);
        showNotice(`Encuentro ${encounter.id} cargado.`);
    } catch (error) {
        if (requestSequence !== lookupSequence) return;
        emptyState.querySelector("p").textContent = "No se pudo cargar el encuentro.";
        emptyState.querySelector("span:last-child").textContent = "Actualiza la lista e inténtalo otra vez.";
        showNotice(error.message, true);
    }
}

lookupId.addEventListener("change", openSelectedEncounter);

editEncounterButton.addEventListener("click", () => {
    if (!currentEncounter || !adminAuthorization) return;
    editForm.elements.nombre.value = currentEncounter.nombre || `Encuentro ${currentEncounter.id}`;
    editForm.elements.deporte.value = currentEncounter.deporte;
    editForm.elements.fechaHora.value = currentEncounter.fechaHora.slice(0, 16);
    editForm.elements.fechaHoraFin.value = currentEncounter.fechaHoraFin.slice(0, 16);
    editForm.elements.cancha.value = currentEncounter.cancha;
    editForm.elements.cupoMinimo.value = currentEncounter.cupoMinimo;
    editForm.elements.cupoMaximo.value = currentEncounter.cupoMaximo;
    editForm.elements.organizador.value = currentEncounter.organizador;
    editForm.elements.participantes.value = currentEncounter.participantes.join("\n");
    editForm.hidden = false;
});

waitlistForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!currentEncounter) return;
    const button = waitlistForm.querySelector("button[type='submit']");
    button.disabled = true;
    try {
        const participant = new FormData(waitlistForm).get("participante").trim();
        const encounter = await requestEncounter(`${apiUrl}/${currentEncounter.id}/lista-espera`, {
            method: "POST",
            body: JSON.stringify({ participante: participant })
        });
        waitlistForm.reset();
        renderEncounter(encounter);
        showActionNotice(`${participant} quedó en la lista de espera.`);
    } catch (error) {
        showActionNotice(error.message, true);
    } finally {
        button.disabled = false;
    }
});

function createInvitationUrl(encounter) {
    const url = new URL(window.location.href);
    url.hash = `encuentro=${encodeURIComponent(encounter.id)}`;
    return url.toString();
}

shareEncounterButton.addEventListener("click", async () => {
    if (!currentEncounter) return;
    const url = createInvitationUrl(currentEncounter);
    const text = `${currentEncounter.nombre} · ${currentEncounter.deporte} · ${currentEncounter.cancha}`;
    try {
        if (navigator.share) {
            await navigator.share({ title: currentEncounter.nombre, text, url });
        } else {
            await navigator.clipboard.writeText(url);
            showActionNotice("Enlace de invitación copiado.");
        }
    } catch (error) {
        if (error.name !== "AbortError") showActionNotice("No se pudo compartir el enlace.", true);
    }
});

function wrapCanvasText(context, text, x, y, maxWidth, lineHeight, maxLines = 2) {
    const words = String(text).split(" ");
    let line = "";
    let lines = 0;
    for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (context.measureText(candidate).width > maxWidth && line) {
            context.fillText(line, x, y);
            line = word;
            y += lineHeight;
            if (++lines >= maxLines) return;
        } else line = candidate;
    }
    if (line && lines < maxLines) context.fillText(line, x, y);
}

downloadCardButton.addEventListener("click", () => {
    if (!currentEncounter) return;
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const context = canvas.getContext("2d");
    const background = context.createLinearGradient(0, 0, 1200, 630);
    background.addColorStop(0, "#071326");
    background.addColorStop(1, "#17477b");
    context.fillStyle = background;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = "rgba(154,199,255,.3)";
    context.lineWidth = 2;
    context.strokeRect(38, 38, 1124, 554);
    context.fillStyle = "#9ac7ff";
    context.font = "700 22px Segoe UI, sans-serif";
    context.fillText("SPORTSMATCH · INVITACIÓN", 76, 102);
    context.fillStyle = "#f4f8ff";
    context.font = "700 54px Segoe UI, sans-serif";
    wrapCanvasText(context, currentEncounter.nombre || "Encuentro deportivo", 76, 200, 1000, 62, 2);
    context.fillStyle = "#9ac7ff";
    context.font = "600 30px Segoe UI, sans-serif";
    context.fillText(currentEncounter.deporte, 76, 324);
    context.fillStyle = "#e4edf9";
    context.font = "400 27px Segoe UI, sans-serif";
    const date = new Date(currentEncounter.fechaHora).toLocaleString("es-PE", {
        dateStyle: "full", timeStyle: "short", timeZone: "America/Lima"
    });
    context.fillText(date, 76, 386);
    context.fillText(`${currentEncounter.cancha} · Organiza ${currentEncounter.organizador}`, 76, 438);
    context.fillStyle = "#b8d9ff";
    context.font = "600 24px Segoe UI, sans-serif";
    context.fillText(`${currentEncounter.participantes.length}/${currentEncounter.cupoMaximo} participantes · Estado: ${currentEncounter.estado.replaceAll("_", " ")}`, 76, 510);
    context.fillStyle = "#9ac7ff";
    context.font = "400 17px Segoe UI, sans-serif";
    context.fillText("Abre el enlace de invitación para ver los detalles", 76, 555);
    canvas.toBlob((blob) => {
        if (!blob) {
            showActionNotice("No se pudo generar la ficha.", true);
            return;
        }
        const link = document.createElement("a");
        link.download = `sportsmatch-${currentEncounter.id}.png`;
        link.href = URL.createObjectURL(blob);
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        showActionNotice("Ficha del encuentro descargada.");
    }, "image/png");
});

document.querySelector("#cancelEditButton").addEventListener("click", () => {
    editForm.reset();
    editForm.hidden = true;
});

editForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!currentEncounter || !adminAuthorization) return;
    const data = new FormData(editForm);
    const inicio = data.get("fechaHora");
    const fin = data.get("fechaHoraFin");
    if (fin <= inicio) {
        showActionNotice("La hora de culminación debe ser posterior a la hora de inicio.", true);
        editForm.elements.fechaHoraFin.focus();
        return;
    }
    const payload = {
        nombre: data.get("nombre").trim(),
        deporte: data.get("deporte"),
        fechaHora: inicio,
        fechaHoraFin: fin,
        cancha: data.get("cancha"),
        cupoMinimo: Number(data.get("cupoMinimo")),
        cupoMaximo: Number(data.get("cupoMaximo")),
        organizador: data.get("organizador").trim(),
        participantes: data.get("participantes").split(/\r?\n/).map((name) => name.trim()).filter(Boolean)
    };
    const button = editForm.querySelector("button[type='submit']");
    button.disabled = true;
    try {
        const updated = await requestEncounter(`${apiUrl}/${currentEncounter.id}`, {
            method: "PUT",
            admin: true,
            body: JSON.stringify(payload)
        });
        editForm.hidden = true;
        editForm.reset();
        renderEncounter(updated);
        showActionNotice("Encuentro actualizado.");
    } catch (error) {
        showActionNotice(error.message, true);
    } finally {
        button.disabled = false;
    }
});

actionButtons.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    actionNotice.hidden = true;
    actionNotice.textContent = "";
    const id = document.querySelector("#detalleId").textContent;
    const requestSequence = lookupSequence;
    button.disabled = true;
    try {
        const encounter = await requestEncounter(`${apiUrl}/${id}/${button.dataset.action}`, { method: "POST" });
        if (requestSequence !== lookupSequence) return;
        renderEncounter(encounter);
        showActionNotice(`Estado actualizado: ${encounter.estado.replaceAll("_", " ")}.`);
    } catch (error) {
        showActionNotice(error.message, true);
        button.disabled = false;
    }
});

participantForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    actionNotice.hidden = true;
    actionNotice.textContent = "";
    const button = participantForm.querySelector("button[type='submit']");
    button.disabled = true;
    try {
        const participant = new FormData(participantForm).get("participante").trim();
        const id = document.querySelector("#detalleId").textContent;
        const requestSequence = lookupSequence;
        const encounter = await requestEncounter(`${apiUrl}/${id}/participantes`, {
            method: "POST",
            body: JSON.stringify({ participante: participant })
        });
        if (requestSequence !== lookupSequence) return;
        participantForm.reset();
        renderEncounter(encounter);
        showActionNotice(`${participant} ya está inscrito.`);
    } catch (error) {
        showActionNotice(error.message, true);
    } finally {
        button.disabled = false;
    }
});

resultForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    actionNotice.hidden = true;
    actionNotice.textContent = "";
    const button = resultForm.querySelector("button[type='submit']");
    const resultado = new FormData(resultForm).get("resultado").trim();
    if (!resultado) {
        showActionNotice("Escribe el resultado final del encuentro.", true);
        resultForm.elements.resultado.focus();
        return;
    }

    const id = document.querySelector("#detalleId").textContent;
    const requestSequence = lookupSequence;
    button.disabled = true;
    try {
        const encounter = await requestEncounter(`${apiUrl}/${id}/finalizar`, {
            method: "POST",
            body: JSON.stringify({ resultado })
        });
        if (requestSequence !== lookupSequence) return;
        resultForm.reset();
        renderEncounter(encounter);
        showActionNotice(`Encuentro finalizado con resultado ${encounter.resultado}.`);
    } catch (error) {
        if (requestSequence === lookupSequence) showActionNotice(error.message, true);
    } finally {
        button.disabled = false;
    }
});

const fechaInput = document.querySelector("#fechaHora");
const dateInput = document.querySelector("#fechaSeleccionada");
const fechaFinInput = document.querySelector("#fechaHoraFin");
const durationInput = document.querySelector("#duracionHoras");
const availabilitySelect = document.querySelector("#horarioDisponible");
const ahora = new Date();
ahora.setMinutes(ahora.getMinutes() - ahora.getTimezoneOffset());
dateInput.min = ahora.toISOString().slice(0, 10);

profileButton.addEventListener("click", () => {
    const profile = readProfile();
    profileNameInput.value = profile?.nombre || "";
    profileSportSelect.value = profile?.deporteFavorito || "";
    profileDialog.showModal();
    refreshProfileHistory();
});

document.querySelector("#closeProfileButton").addEventListener("click", () => profileDialog.close());

document.querySelector("#deleteProfileButton").addEventListener("click", () => {
    localStorage.removeItem(profileStorageKey);
    profileForm.reset();
    profileButton.textContent = "Mi perfil";
    refreshProfileHistory();
});

profileForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const nombre = profileNameInput.value.trim();
    if (!nombre) return;
    const profile = { nombre, deporteFavorito: profileSportSelect.value };
    localStorage.setItem(profileStorageKey, JSON.stringify(profile));
    profileButton.textContent = nombre.length > 14 ? `${nombre.slice(0, 12)}…` : nombre;
    if (!createForm.elements.organizador.value.trim()) createForm.elements.organizador.value = nombre;
    const participant = document.querySelector("#participante");
    const waitingParticipant = document.querySelector("#participanteEspera");
    if (participant && !participant.value) participant.value = nombre;
    if (waitingParticipant && !waitingParticipant.value) waitingParticipant.value = nombre;
    if (profile.deporteFavorito && !createForm.elements.deporte.value) {
        createForm.elements.deporte.value = profile.deporteFavorito;
        actualizarHorariosDisponibles();
    }
    refreshProfileHistory();
    showNotice("Perfil guardado en este navegador.");
});

adminLoginButton.addEventListener("click", () => {
    adminLoginError.hidden = true;
    adminLoginError.textContent = "";
    adminDialog.showModal();
});

document.querySelector("#adminCancelButton").addEventListener("click", () => adminDialog.close());

adminLoginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const credentials = new FormData(adminLoginForm);
    const authorization = `Basic ${btoa(`${credentials.get("username")}:${credentials.get("password")}`)}`;
    const button = adminLoginForm.querySelector("button[type='submit']");
    button.disabled = true;
    adminLoginError.hidden = true;
    try {
        const response = await fetch("/api/admin/sesion", { headers: { Authorization: authorization } });
        if (!response.ok) throw new Error(response.status === 401
            ? "Usuario o contraseña incorrectos."
            : "No se pudo validar el acceso de administrador.");
        adminAuthorization = authorization;
        const profile = await response.json();
        adminStatusText.textContent = `${profile.usuario} · ${profile.rol}`;
        adminLoginButton.hidden = true;
        adminLogoutButton.hidden = false;
        if (currentEncounter) renderActions(currentEncounter.estado);
        adminLoginForm.reset();
        adminDialog.close();
        showNotice("Sesión de administrador iniciada.");
    } catch (error) {
        adminLoginError.textContent = error.message;
        adminLoginError.hidden = false;
    } finally {
        button.disabled = false;
    }
});

adminLogoutButton.addEventListener("click", () => {
    adminAuthorization = null;
    adminStatusText.textContent = "Modo público";
    adminLoginButton.hidden = false;
    adminLogoutButton.hidden = true;
    editForm.hidden = true;
    editForm.reset();
    if (currentEncounter) renderActions(currentEncounter.estado);
    showNotice("Sesión de administrador cerrada.");
});

function actualizarHoraFin() {
    fechaFinInput.min = fechaInput.value || "";
    const horas = Number(durationInput.value);
    if (!fechaInput.value || !Number.isInteger(horas) || horas < 1) {
        fechaFinInput.value = "";
        return;
    }
    const fin = new Date(fechaInput.value);
    fin.setHours(fin.getHours() + horas);
    const localFin = new Date(fin.getTime() - fin.getTimezoneOffset() * 60000);
    fechaFinInput.value = localFin.toISOString().slice(0, 16);
}
dateInput.addEventListener("input", actualizarHorariosDisponibles);
dateInput.addEventListener("change", actualizarHorariosDisponibles);
durationInput.addEventListener("input", actualizarHorariosDisponibles);
durationInput.addEventListener("change", actualizarHorariosDisponibles);
createForm.elements.deporte.addEventListener("change", actualizarHorariosDisponibles);
createForm.elements.cancha.addEventListener("change", actualizarHorariosDisponibles);
availabilitySelect.addEventListener("change", () => {
    if (!availabilitySelect.value) return;
    fechaInput.value = availabilitySelect.value;
    actualizarHoraFin();
});
loadCatalog();
const savedProfile = readProfile();
if (savedProfile?.nombre) profileButton.textContent = savedProfile.nombre.length > 14
    ? `${savedProfile.nombre.slice(0, 12)}…`
    : savedProfile.nombre;
const sharedEncounterId = new URLSearchParams(window.location.hash.slice(1)).get("encuentro");
loadEncounterList(sharedEncounterId || "").then(() => {
    if (!sharedEncounterId) return;
    const exists = Array.from(lookupId.options).some((option) => option.value === sharedEncounterId);
    if (!exists) {
        showNotice("El encuentro del enlace no está disponible.", true);
        return;
    }
    lookupId.value = sharedEncounterId;
    openSelectedEncounter();
});
