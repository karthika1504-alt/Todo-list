
const API_URL = "http://127.0.0.1:5000/api/tasks";

let tasks = [];
let currentFilter = "all";
let editingId = null;

const $ = id => document.getElementById(id);


// Date
$("date").textContent = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric"
});


// API Response Handler
async function apiRequest(url, options = {}) {
    const response = await fetch(url, options);

    let result;

    try {
        result = await response.json();
    } catch {
        result = {};
    }

    if (!response.ok) {
        throw new Error(result.error || "Something went wrong");
    }

    return result;
}


// Normalize Task Data
function normalizeTask(task) {
    return {
        ...task,
        id: Number(task.id),
        title: task.title || "",
        description: task.description || "",
        status: (task.status || "Pending").toLowerCase() === "completed"
            ? "Completed"
            : "Pending",
        createdAt: task.created_at || ""
    };
}


// LOAD TASKS FROM MYSQL
async function loadTasks() {
    try {
        const data = await apiRequest(API_URL);

        tasks = data.map(normalizeTask);

        render();

    } catch (error) {
        console.error(error);
        alert("Backend connection failed: " + error.message);
    }
}


// OPEN MODAL
function openModal(task = null) {
    editingId = task ? task.id : null;

    $("modalTitle").textContent = task
        ? "Edit Task"
        : "Create New Task";

    $("saveBtn").textContent = task
        ? "Update Task"
        : "Save Task";

    $("title").value = task ? task.title : "";
    $("description").value = task ? task.description : "";

    $("modalBg").classList.add("show");
    $("title").focus();
}


// CLOSE MODAL
function closeModal() {
    $("modalBg").classList.remove("show");
    $("taskForm").reset();
    editingId = null;
}


// MODAL BUTTONS
$("addBtn").addEventListener("click", () => openModal());

$("closeBtn").addEventListener("click", closeModal);

$("cancelBtn").addEventListener("click", closeModal);


// ADD TASK + EDIT TASK
$("taskForm").addEventListener("submit", async e => {
    e.preventDefault();

    const title = $("title").value.trim();
    const description = $("description").value.trim();

    if (!title) {
        alert("Please enter a task title.");
        return;
    }

    const existingTask = editingId !== null
        ? tasks.find(task => task.id === editingId)
        : null;

    const taskData = {
        title: title,
        description: description
    };

    if (editingId !== null) {
        taskData.status = existingTask
            ? existingTask.status
            : "Pending";
    }

    try {
        const isEditing = editingId !== null;

        const url = isEditing
            ? `${API_URL}/${editingId}`
            : API_URL;

        const method = isEditing ? "PUT" : "POST";

        const result = await apiRequest(url, {
            method: method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(taskData)
        });

        alert(result.message);

        closeModal();

        await loadTasks();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
});


// COMPLETE / UNDO TASK
async function changeStatus(id) {
    const task = tasks.find(t => t.id === id);

    if (!task) return;

    const newStatus = task.status === "Pending"
        ? "Completed"
        : "Pending";

    try {
        const result = await apiRequest(`${API_URL}/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                status: newStatus
            })
        });

        await loadTasks();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}


// EDIT TASK
function editTask(id) {
    const task = tasks.find(t => t.id === id);

    if (task) {
        openModal(task);
    }
}


// DELETE TASK
async function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    try {
        const result = await apiRequest(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        alert(result.message);

        await loadTasks();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}


// SEARCH + FILTER + DISPLAY
function render() {
    const search = $("search").value.trim().toLowerCase();

    const filtered = tasks.filter(task => {

        const matchesFilter =
            currentFilter === "all" ||
            task.status.toLowerCase() === currentFilter;

        const matchesSearch =
            task.title.toLowerCase().includes(search) ||
            task.description.toLowerCase().includes(search);

        return matchesFilter && matchesSearch;
    });


    // Dashboard Counts
    $("total").textContent = tasks.length;

    $("pending").textContent =
        tasks.filter(t => t.status === "Pending").length;

    $("completed").textContent =
        tasks.filter(t => t.status === "Completed").length;


    // List Title
    $("listTitle").textContent =
        currentFilter === "all"
            ? "My Task List"
            : currentFilter.charAt(0).toUpperCase() +
              currentFilter.slice(1) + " Tasks";


    // Clear Task List
    $("taskList").innerHTML = "";


    // Empty Message
    if (filtered.length === 0) {
        $("taskList").innerHTML =
            '<div class="empty">▤<strong>No tasks found</strong><p>Add a task or change your search and filters.</p></div>';

        return;
    }


    // Display Tasks
    filtered.forEach(task => {

        const card = document.createElement("article");

        card.className =
            "task " + (task.status === "Completed" ? "completed" : "");


        // Task Information
        const info = document.createElement("div");

        const heading = document.createElement("h3");
        heading.textContent = task.title;

        const description = document.createElement("p");
        description.textContent =
            task.description || "No description";

        const status = document.createElement("span");
        status.className = "status " + task.status.toLowerCase();
        status.textContent = task.status;

        const created = document.createElement("p");
        created.className = "created";
        created.textContent =
            "Created: " + (task.createdAt || "Date unavailable");

        info.append(heading, description, status, created);


        // Action Buttons
        const actions = document.createElement("div");
        actions.className = "actions";


        // Complete / Undo
        const complete = document.createElement("button");
        complete.className = "done";

        complete.textContent =
            task.status === "Pending"
                ? "✓ Complete"
                : "↩ Undo";

        complete.onclick = () => changeStatus(task.id);


        // Edit
        const edit = document.createElement("button");
        edit.className = "edit";
        edit.textContent = "Edit";

        edit.onclick = () => editTask(task.id);


        // Delete
        const del = document.createElement("button");
        del.className = "delete";
        del.textContent = "Delete";

        del.onclick = () => deleteTask(task.id);


        actions.append(complete, edit, del);

        card.append(info, actions);

        $("taskList").append(card);
    });
}


// FILTER BUTTONS
function setFilter(filter) {
    currentFilter = filter;

    document.querySelectorAll("[data-filter]").forEach(btn => {
        btn.classList.toggle(
            "active",
            btn.dataset.filter === filter
        );
    });

    render();
}


document.querySelectorAll("[data-filter]").forEach(btn => {
    btn.addEventListener("click", () => {
        setFilter(btn.dataset.filter);
    });
});


// SEARCH
$("search").addEventListener("input", render);


// INITIAL LOAD
loadTasks();
