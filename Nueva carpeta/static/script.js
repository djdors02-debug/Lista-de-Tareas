const taskForm = document.getElementById("task-form");
const messageEl = document.getElementById("message");
const taskList = document.getElementById("task-list");
const taskCountEl = document.getElementById("task-count");

const titleInput = document.getElementById("task-title");
const descriptionInput = document.getElementById("task-description");
const priorityInput = document.getElementById("task-priority");
const categoryInput = document.getElementById("task-category");
const dueDateInput = document.getElementById("task-due-date");
const submitBtn = document.getElementById("submit-btn");

const searchInput = document.getElementById("search-input");
const statusFilter = document.getElementById("status-filter");
const priorityFilter = document.getElementById("priority-filter");
const sortFilter = document.getElementById("sort-filter");

const exportBtn = document.getElementById("export-btn");
const clearCompletedBtn = document.getElementById("clear-completed-btn");

const statTotal = document.getElementById("stat-total");
const statPending = document.getElementById("stat-pending");
const statCompleted = document.getElementById("stat-completed");
const statOverdue = document.getElementById("stat-overdue");
const statUrgent = document.getElementById("stat-urgent");

const priorityWeight = {
    critical: 4,
    high: 3,
    medium: 2,
    low: 1,
};

let tasks = [];

const FLASK_BASE = "http://127.0.0.1:5000";
const API_BASE = window.location.port === "5000" ? "" : FLASK_BASE;

function apiUrl(path) {
    return `${API_BASE}${path}`;
}

function setMessage(text, isError = false) {
    messageEl.textContent = text;
    messageEl.style.color = isError ? "#9f2d25" : "#374151";
}

function normalizeText(value) {
    return String(value || "").trim().toLowerCase();
}

function formatDate(dateString) {
    if (!dateString) {
        return "Sin fecha";
    }
    const date = new Date(`${dateString}T00:00:00`);
    return date.toLocaleDateString("es-ES", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function isOverdue(task) {
    if (!task.due_date || task.completed) {
        return false;
    }
    const due = new Date(`${task.due_date}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return due < today;
}

function updateStats(allTasks) {
    const total = allTasks.length;
    const completed = allTasks.filter((task) => task.completed).length;
    const pending = total - completed;
    const overdue = allTasks.filter((task) => isOverdue(task)).length;
    const urgent = allTasks.filter(
        (task) => !task.completed && ["critical", "high"].includes(task.priority),
    ).length;

    statTotal.textContent = total;
    statPending.textContent = pending;
    statCompleted.textContent = completed;
    statOverdue.textContent = overdue;
    statUrgent.textContent = urgent;
}

function applyFiltersAndSort() {
    const searchTerm = normalizeText(searchInput.value);
    const status = statusFilter.value;
    const priority = priorityFilter.value;
    const sortBy = sortFilter.value;

    const filtered = tasks.filter((task) => {
        const blob = normalizeText(`${task.title} ${task.description} ${task.category}`);
        const matchSearch = !searchTerm || blob.includes(searchTerm);
        const matchPriority = priority === "all" || task.priority === priority;

        let matchStatus = true;
        if (status === "pending") {
            matchStatus = !task.completed;
        } else if (status === "completed") {
            matchStatus = task.completed;
        } else if (status === "overdue") {
            matchStatus = isOverdue(task);
        }

        return matchSearch && matchPriority && matchStatus;
    });

    filtered.sort((a, b) => {
        if (sortBy === "oldest") {
            return a.id - b.id;
        }
        if (sortBy === "due") {
            const dueA = a.due_date ? new Date(`${a.due_date}T00:00:00`).getTime() : Number.MAX_SAFE_INTEGER;
            const dueB = b.due_date ? new Date(`${b.due_date}T00:00:00`).getTime() : Number.MAX_SAFE_INTEGER;
            return dueA - dueB;
        }
        if (sortBy === "priority") {
            return priorityWeight[b.priority] - priorityWeight[a.priority];
        }
        return b.id - a.id;
    });

    return filtered;
}

function createChip(text, className) {
    const chip = document.createElement("span");
    chip.className = `chip ${className}`;
    chip.textContent = text;
    return chip;
}

function createTaskElement(task) {
    const li = document.createElement("li");
    li.className = `task-item priority-${task.priority} ${task.completed ? "is-completed" : ""}`.trim();

    const main = document.createElement("div");
    main.className = "task-main";

    const top = document.createElement("div");
    top.className = "task-top";

    const title = document.createElement("h3");
    title.className = "task-title";
    title.textContent = task.title;

    const chips = document.createElement("div");
    chips.className = "task-meta";
    chips.appendChild(createChip(`Prioridad ${task.priority}`, "chip-priority"));
    chips.appendChild(createChip(task.category || "General", "chip-category"));
    chips.appendChild(
        createChip(task.completed ? "Completada" : "Pendiente", "chip-status"),
    );
    if (task.due_date) {
        chips.appendChild(createChip(`Vence ${formatDate(task.due_date)}`, "chip-date"));
    }
    if (isOverdue(task)) {
        chips.appendChild(createChip("Vencida", "chip-overdue"));
    }

    const description = document.createElement("p");
    description.className = "task-description";
    description.textContent = task.description || "Sin descripcion";

    const stamp = document.createElement("p");
    stamp.className = "task-description";
    stamp.textContent = `Creada: ${new Date(task.created_at).toLocaleString("es-ES")}`;

    top.appendChild(title);
    main.appendChild(top);
    main.appendChild(description);
    main.appendChild(chips);
    main.appendChild(stamp);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = `btn ${task.completed ? "btn-soft" : "btn-success"}`;
    toggleBtn.textContent = task.completed ? "Reabrir" : "Completar";
    toggleBtn.addEventListener("click", async () => {
        toggleBtn.disabled = true;
        try {
            await patchTask(task.id, { completed: !task.completed });
            setMessage("Estado actualizado.");
        } catch (error) {
            setMessage(connectionMessage(error), true);
        } finally {
            toggleBtn.disabled = false;
        }
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-danger";
    deleteBtn.textContent = "Eliminar";
    deleteBtn.addEventListener("click", async () => {
        deleteBtn.disabled = true;
        try {
            await deleteTask(task.id);
            setMessage("Tarea eliminada.");
        } catch (error) {
            setMessage(connectionMessage(error), true);
        } finally {
            deleteBtn.disabled = false;
        }
    });

    actions.appendChild(toggleBtn);
    actions.appendChild(deleteBtn);

    li.appendChild(main);
    li.appendChild(actions);
    return li;
}

function renderTasks() {
    const visible = applyFiltersAndSort();
    taskList.innerHTML = "";

    const countLabel = visible.length === 1 ? "tarea visible" : "tareas visibles";
    taskCountEl.textContent = `${visible.length} ${countLabel}`;

    if (!visible.length) {
        const empty = document.createElement("li");
        empty.className = "empty";
        empty.textContent = "No hay tareas para esta combinacion de filtros.";
        taskList.appendChild(empty);
        return;
    }

    visible.forEach((task) => taskList.appendChild(createTaskElement(task)));
}

async function readApiError(response, fallback) {
    try {
        const data = await response.json();
        return data.error || fallback;
    } catch {
        return fallback;
    }
}

function connectionMessage(error) {
    if (error instanceof TypeError) {
        return "No hay conexion con Flask. Ejecuta app.py y abre http://127.0.0.1:5000";
    }
    return error.message;
}

async function checkFlaskConnection() {
    const response = await fetch(apiUrl("/api/health"));
    if (!response.ok) {
        throw new Error("Flask respondio con error en /api/health.");
    }
}

async function loadTasks() {
    const response = await fetch(apiUrl("/api/tasks"));
    if (!response.ok) {
        throw new Error(await readApiError(response, "No se pudo cargar el tablero."));
    }

    tasks = await response.json();
    updateStats(tasks);
    renderTasks();
}

async function createTask(payload) {
    const response = await fetch(apiUrl("/api/tasks"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        throw new Error(await readApiError(response, "No se pudo crear la tarea."));
    }

    await loadTasks();
}

async function patchTask(taskId, payload) {
    const response = await fetch(apiUrl(`/api/tasks/${taskId}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        throw new Error(await readApiError(response, "No se pudo actualizar la tarea."));
    }

    await loadTasks();
}

async function deleteTask(taskId) {
    const response = await fetch(apiUrl(`/api/tasks/${taskId}`), { method: "DELETE" });
    if (!response.ok) {
        throw new Error(await readApiError(response, "No se pudo eliminar la tarea."));
    }
    await loadTasks();
}

async function clearCompleted() {
    const response = await fetch(apiUrl("/api/tasks/completed"), { method: "DELETE" });
    if (!response.ok) {
        throw new Error(await readApiError(response, "No se pudo limpiar tareas completadas."));
    }
    const result = await response.json();
    await loadTasks();
    return result.deleted || 0;
}

function exportTasks() {
    if (!tasks.length) {
        setMessage("No hay tareas para exportar.", true);
        return;
    }

    const blob = new Blob([JSON.stringify(tasks, null, 2)], {
        type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `taskboard-prestige-${stamp}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setMessage("Exportacion completada.");
}

taskForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const title = titleInput.value.trim();

    if (!title) {
        setMessage("El titulo es obligatorio.", true);
        return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Guardando...";

    const payload = {
        title,
        description: descriptionInput.value.trim(),
        priority: priorityInput.value,
        category: categoryInput.value.trim() || "General",
        due_date: dueDateInput.value || null,
    };

    try {
        await createTask(payload);
        taskForm.reset();
        priorityInput.value = "medium";
        setMessage("Tarea premium creada con exito.");
        titleInput.focus();
    } catch (error) {
        setMessage(connectionMessage(error), true);
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Guardar tarea";
    }
});

[searchInput, statusFilter, priorityFilter, sortFilter].forEach((element) => {
    element.addEventListener("input", renderTasks);
    element.addEventListener("change", renderTasks);
});

clearCompletedBtn.addEventListener("click", async () => {
    clearCompletedBtn.disabled = true;
    try {
        const deleted = await clearCompleted();
        setMessage(`Se eliminaron ${deleted} tareas completadas.`);
    } catch (error) {
        setMessage(connectionMessage(error), true);
    } finally {
        clearCompletedBtn.disabled = false;
    }
});

exportBtn.addEventListener("click", exportTasks);

window.addEventListener("DOMContentLoaded", async () => {
    try {
        await checkFlaskConnection();
        await loadTasks();
        setMessage("TaskBoard Prestige activo.");
    } catch (error) {
        setMessage(connectionMessage(error), true);
    }
});
