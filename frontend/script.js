
const API_URL = "https://todo-list-0tpy.onrender.com/api/tasks";

let tasks = [];
let currentFilter = "all";
let editingId = null;

const $ = id => document.getElementById(id);

// Display current date
$("date").textContent = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric"
});

// Load tasks from MySQL through Flask
async function loadTasks() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Failed to load tasks");
        }

        const data = await response.json();

        tasks = data.map(task => ({
            ...task,
            status: task.status.charAt(0).toUpperCase() +
                    task.status.slice(1).toLowerCase(),
            createdAt: task.created_at
        }));

        render();

    } catch (error) {
        console.error(error);
        alert("Backend connection failed");
    }
}

// Open modal
function openModal(task = null) {
    editingId = task ? task.id : null;

    $("modalTitle").textContent = task ? "Edit Task" : "Create New Task";
    $("saveBtn").textContent = task ? "Update Task" : "Save Task";

    $("title").value = task ? task.title : "";
    $("description").value = task ? task.description : "";

    $("modalBg").classList.add("show");
    $("title").focus();
}

// Close modal
function closeModal() {
    $("modalBg").classList.remove("show");
    $("taskForm").reset();
    editingId = null;
}

// Modal buttons
$("addBtn").addEventListener("click", () => openModal());
$("closeBtn").addEventListener("click", closeModal);
$("cancelBtn").addEventListener("click", closeModal);


// 1. ADD TASK + 2. EDIT TASK
$("taskForm").addEventListener("submit", async e => {

    e.preventDefault();

    const title = $("title").value.trim();
    const description = $("description").value.trim();

    if (!title) {
        alert("Please enter a task title.");
        return;
    }

    const existingTask = editingId !== null
        ? tasks.find(t => t.id === editingId)
        : null;

    const taskData = {
        title: title,
        description: description,
        status: existingTask ? existingTask.status : "Pending"
    };

    try {
        let response;

        if (editingId !== null) {

            // EDIT TASK - PUT
            response = await fetch(`${API_URL}/${editingId}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(taskData)
            });

        } else {

            // ADD TASK - POST
            response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(taskData)
            });
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Task operation failed");
        }

        alert(result.message);

        closeModal();

        // Reload data from MySQL
        await loadTasks();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
});


// 3. COMPLETE / UNDO TASK
async function changeStatus(id) {

    const task = tasks.find(t => t.id === id);

    if (!task) return;

    const newStatus = task.status === "Pending"
        ? "Completed"
        : "Pending";

    try {

        const response = await fetch(`${API_URL}/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                title: task.title,
                description: task.description || "",
                status: newStatus
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Status update failed");
        }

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


// 4. DELETE TASK
async function deleteTask(id) {

    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    try {

        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Delete failed");
        }

        alert(result.message);

        await loadTasks();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}


// 5. SEARCH + FILTER + DISPLAY
function render() {

    const search = $("search").value.toLowerCase();

    const filtered = tasks.filter(task => {

        const matchesFilter =
            currentFilter === "all" ||
            task.status.toLowerCase() === currentFilter;

        const matchesSearch =
            task.title.toLowerCase().includes(search) ||
            (task.description || "").toLowerCase().includes(search);

        return matchesFilter && matchesSearch;
    });

    // Dashboard counts
    $("total").textContent = tasks.length;

    $("pending").textContent =
        tasks.filter(t => t.status === "Pending").length;

    $("completed").textContent =
        tasks.filter(t => t.status === "Completed").length;

    $("listTitle").textContent =
        currentFilter === "all"
            ? "My Task List"
            : currentFilter + " Tasks";

    $("taskList").innerHTML = "";

    if (filtered.length === 0) {

        $("taskList").innerHTML =
            '<div class="empty">▤<strong>No tasks found</strong><p>Add a task or change your search and filters.</p></div>';

        return;
    }

    filtered.forEach(task => {

        const card = document.createElement("article");

        card.className =
            "task " + (task.status === "Completed" ? "completed" : "");

        const info = document.createElement("div");

        const heading = document.createElement("h3");
        heading.textContent = task.title;

        const description = document.createElement("p");
        description.textContent = task.description || "No description";

        const status = document.createElement("span");
        status.className = "status " + task.status.toLowerCase();
        status.textContent = task.status;

        const created = document.createElement("p");
        created.className = "created";
        created.textContent = "Created: " +
            (task.createdAt || "Date unavailable");

        info.append(heading, description, status, created);

        const actions = document.createElement("div");
        actions.className = "actions";

        // Complete / Undo button
        const complete = document.createElement("button");
        complete.className = "done";

        complete.textContent =
            task.status === "Pending" ? "✓ Complete" : "↩ Undo";

        complete.onclick = () => changeStatus(task.id);

        // Edit button
        const edit = document.createElement("button");
        edit.className = "edit";
        edit.textContent = "Edit";
        edit.onclick = () => editTask(task.id);

        // Delete button
        const del = document.createElement("button");
        del.className = "delete";
        del.textContent = "Delete";
        del.onclick = () => deleteTask(task.id);

        actions.append(complete, edit, del);

        card.append(info, actions);

        $("taskList").append(card);
    });
}


// Filter buttons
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

// Search
$("search").addEventListener("input", render);


// Initial loading
loadTasks();
