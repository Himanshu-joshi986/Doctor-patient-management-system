const state = {
    token: localStorage.getItem("dpmsToken"),
    role: localStorage.getItem("dpmsRole"),
    username: localStorage.getItem("dpmsUsername"),
    doctors: [],
    patients: [],
    activeSection: "overview",
    dialog: null
};

const els = {
    authView: document.getElementById("authView"),
    dashboardView: document.getElementById("dashboardView"),
    loginForm: document.getElementById("loginForm"),
    loginMessage: document.getElementById("loginMessage"),
    username: document.getElementById("username"),
    password: document.getElementById("password"),
    logoutButton: document.getElementById("logoutButton"),
    roleBadge: document.getElementById("roleBadge"),
    userBadge: document.getElementById("userBadge"),
    pageTitle: document.getElementById("pageTitle"),
    appAlert: document.getElementById("appAlert"),
    doctorsNav: document.getElementById("doctorsNav"),
    doctorWorkflow: document.getElementById("doctorWorkflow"),
    doctorCount: document.getElementById("doctorCount"),
    patientCount: document.getElementById("patientCount"),
    accessLabel: document.getElementById("accessLabel"),
    doctorsTable: document.getElementById("doctorsTable"),
    patientsTable: document.getElementById("patientsTable"),
    newDoctorButton: document.getElementById("newDoctorButton"),
    newPatientButton: document.getElementById("newPatientButton"),
    recordDialog: document.getElementById("recordDialog"),
    recordForm: document.getElementById("recordForm"),
    dialogTitle: document.getElementById("dialogTitle"),
    dialogFields: document.getElementById("dialogFields"),
    dialogMessage: document.getElementById("dialogMessage"),
    closeDialogButton: document.getElementById("closeDialogButton"),
    cancelDialogButton: document.getElementById("cancelDialogButton")
};

const resources = {
    doctors: {
        label: "Doctor",
        endpoint: "/api/doctors",
        fields: [
            { name: "doctorName", label: "Doctor name", type: "text", required: true },
            { name: "specialization", label: "Specialization", type: "text", required: true },
            { name: "email", label: "Email", type: "email", required: true }
        ]
    },
    patients: {
        label: "Patient",
        endpoint: "/api/patients",
        fields: [
            { name: "patientName", label: "Patient name", type: "text", required: true },
            { name: "age", label: "Age", type: "number", min: 0, required: true },
            { name: "disease", label: "Disease", type: "text", required: true }
        ]
    }
};

function isAdmin() {
    return state.role === "ADMIN";
}

async function apiRequest(path, options = {}) {
    let response;

    try {
        response = await fetch(path, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
                ...(options.headers || {})
            }
        });
    } catch (error) {
        throw new Error("Backend is not reachable. Start the app on http://localhost:8080 and open the UI from that address.");
    }

    if (response.status === 401 || response.status === 403) {
        throw new Error("You do not have permission for this action.");
    }

    if (!response.ok) {
        const message = await readErrorMessage(response);
        throw new Error(message || `Request failed with status ${response.status}.`);
    }

    if (response.status === 204) {
        return null;
    }

    return response.json();
}

async function readErrorMessage(response) {
    const contentType = response.headers.get("Content-Type") || "";
    if (contentType.includes("application/json")) {
        const body = await response.json();
        return body.message || JSON.stringify(body);
    }

    return response.text();
}

function setAlert(message, type = "success") {
    els.appAlert.textContent = message;
    els.appAlert.classList.toggle("error", type === "error");
    els.appAlert.classList.remove("hidden");
    window.setTimeout(() => els.appAlert.classList.add("hidden"), 3600);
}

function showDashboard() {
    els.authView.classList.add("hidden");
    els.dashboardView.classList.remove("hidden");
    els.roleBadge.textContent = state.role || "ROLE";
    els.userBadge.textContent = state.username || "user";
    els.accessLabel.textContent = isAdmin() ? "Full" : "Read";
    els.doctorsNav.classList.toggle("hidden", !isAdmin());
    els.doctorWorkflow.classList.toggle("hidden", !isAdmin());
    els.newDoctorButton.classList.toggle("hidden", !isAdmin());
    els.newPatientButton.classList.toggle("hidden", !isAdmin());
    if (!isAdmin() && state.activeSection === "doctors") {
        state.activeSection = "patients";
    }
    showSection(state.activeSection);
}

function showAuth() {
    els.dashboardView.classList.add("hidden");
    els.authView.classList.remove("hidden");
}

function showSection(section) {
    if (section === "doctors" && !isAdmin()) {
        section = "patients";
    }
    state.activeSection = section;
    document.querySelectorAll(".section-panel").forEach(panel => panel.classList.add("hidden"));
    document.getElementById(`${section}Section`).classList.remove("hidden");
    document.querySelectorAll(".nav-item").forEach(item => {
        item.classList.toggle("active", item.dataset.section === section);
    });
    els.pageTitle.textContent = section.charAt(0).toUpperCase() + section.slice(1);
}

function renderCounts() {
    els.doctorCount.textContent = state.doctors.length;
    els.patientCount.textContent = state.patients.length;
}

function renderDoctors() {
    if (!state.doctors.length) {
        els.doctorsTable.innerHTML = `<tr><td class="empty-row" colspan="4">No doctors added yet.</td></tr>`;
        return;
    }

    els.doctorsTable.innerHTML = state.doctors.map(doctor => `
        <tr>
            <td>${escapeHtml(doctor.doctorName)}</td>
            <td>${escapeHtml(doctor.specialization)}</td>
            <td>${escapeHtml(doctor.email)}</td>
            <td>
                <div class="row-actions">
                    <button class="secondary-action" type="button" data-edit="doctors" data-id="${doctor.id}">Edit</button>
                    <button class="danger-action" type="button" data-delete="doctors" data-id="${doctor.id}">Delete</button>
                </div>
            </td>
        </tr>
    `).join("");
}

function renderPatients() {
    if (!state.patients.length) {
        els.patientsTable.innerHTML = `<tr><td class="empty-row" colspan="4">No patients added yet.</td></tr>`;
        return;
    }

    els.patientsTable.innerHTML = state.patients.map(patient => `
        <tr>
            <td>${escapeHtml(patient.patientName)}</td>
            <td>${patient.age}</td>
            <td>${escapeHtml(patient.disease)}</td>
            <td>
                <div class="row-actions">
                    ${isAdmin() ? `
                        <button class="secondary-action" type="button" data-edit="patients" data-id="${patient.id}">Edit</button>
                        <button class="danger-action" type="button" data-delete="patients" data-id="${patient.id}">Delete</button>
                    ` : `<span class="helper-text">View only</span>`}
                </div>
            </td>
        </tr>
    `).join("");
}

function renderAll() {
    renderCounts();
    if (isAdmin()) {
        renderDoctors();
    }
    renderPatients();
}

async function loadData() {
    try {
        state.patients = await apiRequest(resources.patients.endpoint);
        if (isAdmin()) {
            state.doctors = await apiRequest(resources.doctors.endpoint);
        } else {
            state.doctors = [];
        }
        renderAll();
    } catch (error) {
        setAlert(error.message, "error");
    }
}

function openDialog(resourceName, record = null) {
    const resource = resources[resourceName];
    state.dialog = { resourceName, id: record?.id || null };
    els.dialogTitle.textContent = `${record ? "Edit" : "New"} ${resource.label.toLowerCase()}`;
    els.dialogMessage.textContent = "";
    els.dialogFields.innerHTML = resource.fields.map(field => `
        <label>
            ${field.label}
            <input
                name="${field.name}"
                type="${field.type}"
                ${field.required ? "required" : ""}
                ${field.min !== undefined ? `min="${field.min}"` : ""}
                value="${escapeAttribute(record?.[field.name] ?? "")}"
            >
        </label>
    `).join("");
    els.recordDialog.showModal();
}

function closeDialog() {
    els.recordDialog.close();
    state.dialog = null;
}

async function saveRecord(event) {
    event.preventDefault();
    const { resourceName, id } = state.dialog;
    const resource = resources[resourceName];
    const data = Object.fromEntries(new FormData(els.recordForm).entries());
    if (resourceName === "patients") {
        data.age = Number(data.age);
    }

    try {
        await apiRequest(id ? `${resource.endpoint}/${id}` : resource.endpoint, {
            method: id ? "PUT" : "POST",
            body: JSON.stringify(data)
        });
        closeDialog();
        await loadData();
        setAlert(`${resource.label} saved successfully.`);
    } catch (error) {
        els.dialogMessage.textContent = readableError(error.message);
    }
}

async function deleteRecord(resourceName, id) {
    const resource = resources[resourceName];
    const recordName = resourceName === "doctors"
        ? state.doctors.find(item => item.id === id)?.doctorName
        : state.patients.find(item => item.id === id)?.patientName;

    if (!confirm(`Delete ${recordName || resource.label.toLowerCase()}?`)) {
        return;
    }

    try {
        await apiRequest(`${resource.endpoint}/${id}`, { method: "DELETE" });
        await loadData();
        setAlert(`${resource.label} deleted.`);
    } catch (error) {
        setAlert(error.message, "error");
    }
}

function logout() {
    localStorage.removeItem("dpmsToken");
    localStorage.removeItem("dpmsRole");
    localStorage.removeItem("dpmsUsername");
    state.token = null;
    state.role = null;
    state.username = null;
    showAuth();
}

function readableError(message) {
    if (message.includes("could not execute statement") || message.includes("Duplicate")) {
        return "This record conflicts with existing data. Check unique fields such as email.";
    }
    return message;
}

function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function escapeAttribute(value) {
    return escapeHtml(value);
}

els.loginForm.addEventListener("submit", async event => {
    event.preventDefault();
    els.loginMessage.textContent = "";

    try {
        const auth = await apiRequest("/api/auth/login", {
            method: "POST",
            body: JSON.stringify({
                username: els.username.value.trim(),
                password: els.password.value
            })
        });
        state.token = auth.token;
        state.role = auth.role;
        state.username = els.username.value.trim();
        localStorage.setItem("dpmsToken", state.token);
        localStorage.setItem("dpmsRole", state.role);
        localStorage.setItem("dpmsUsername", state.username);
        showDashboard();
        await loadData();
    } catch (error) {
        els.loginMessage.textContent = error.message.includes("Backend is not reachable")
            ? error.message
            : "Invalid username or password.";
    }
});

document.querySelectorAll("[data-section]").forEach(button => {
    button.addEventListener("click", () => showSection(button.dataset.section));
});

document.querySelectorAll("[data-section-jump]").forEach(button => {
    button.addEventListener("click", () => showSection(button.dataset.sectionJump));
});

els.newDoctorButton.addEventListener("click", () => openDialog("doctors"));
els.newPatientButton.addEventListener("click", () => openDialog("patients"));
els.logoutButton.addEventListener("click", logout);
els.recordForm.addEventListener("submit", saveRecord);
els.closeDialogButton.addEventListener("click", closeDialog);
els.cancelDialogButton.addEventListener("click", closeDialog);

document.addEventListener("click", event => {
    const editButton = event.target.closest("[data-edit]");
    const deleteButton = event.target.closest("[data-delete]");

    if (editButton) {
        const resourceName = editButton.dataset.edit;
        const id = Number(editButton.dataset.id);
        const record = state[resourceName].find(item => item.id === id);
        openDialog(resourceName, record);
    }

    if (deleteButton) {
        const resourceName = deleteButton.dataset.delete;
        const id = Number(deleteButton.dataset.id);
        deleteRecord(resourceName, id);
    }
});

if (state.token && state.role) {
    showDashboard();
    loadData();
} else {
    showAuth();
}
