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
let adminAuthorization = null;
let currentEncounter = null;
let lookupSequence = 0;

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
        actualizarHorariosDisponibles();
    } catch (error) {
        showNotice(`No se pudieron cargar las opciones de deporte y cancha: ${error.message}`, true);
        createForm.querySelector("button[type='submit']").disabled = true;
    }
}

async function actualizarHorariosDisponibles() {
    const deporte = createForm.elements.deporte.value;
    const cancha = createForm.elements.cancha.value;
    const fecha = fechaInput.value;
    const duracionHoras = Number(durationInput.value);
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
        fecha: fecha.slice(0, 10),
        duracionHoras: String(duracionHoras)
    });
    try {
        const slots = await requestEncounter(`${apiUrl}/disponibilidad?${query}`);
        availabilitySelect.replaceChildren(new Option(
            slots.length ? "Elige un horario disponible" : "No hay horarios libres ese día",
            ""
        ));
        slots.forEach((slot) => {
            const value = slot.slice(0, 16);
            const time = new Date(slot).toLocaleTimeString("es-PE", {
                hour: "2-digit", minute: "2-digit", timeZone: "America/Lima"
            });
            availabilitySelect.add(new Option(time, value));
        });
        availabilitySelect.disabled = slots.length === 0;
    } catch (error) {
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
    if (!fechaInput.checkValidity()) {
        showNotice("La fecha y hora deben ser actuales o futuras.", true);
        fechaInput.focus();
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
const fechaFinInput = document.querySelector("#fechaHoraFin");
const durationInput = document.querySelector("#duracionHoras");
const availabilitySelect = document.querySelector("#horarioDisponible");
const ahora = new Date();
ahora.setMinutes(ahora.getMinutes() - ahora.getTimezoneOffset());
fechaInput.min = ahora.toISOString().slice(0, 16);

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
fechaInput.addEventListener("input", actualizarHoraFin);
fechaInput.addEventListener("change", actualizarHoraFin);
fechaInput.addEventListener("change", actualizarHorariosDisponibles);
durationInput.addEventListener("input", actualizarHoraFin);
durationInput.addEventListener("change", actualizarHoraFin);
durationInput.addEventListener("change", actualizarHorariosDisponibles);
createForm.elements.deporte.addEventListener("change", actualizarHorariosDisponibles);
createForm.elements.cancha.addEventListener("change", actualizarHorariosDisponibles);
availabilitySelect.addEventListener("change", () => {
    if (!availabilitySelect.value) return;
    fechaInput.value = availabilitySelect.value;
    actualizarHoraFin();
});
loadCatalog();
loadEncounterList();
