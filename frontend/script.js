const API_URL = "https://todo-list-0tpy.onrender.com/api/tasks";

let tasks = [];
let currentFilter = "all";
let searchQuery = "";
let editingId = null;

const $ = id => document.getElementById(id);

// Display current date
if ($("date")) {
    $("date").textContent = new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

// --- 1. LOAD TASKS FROM BACKEND ---
async function loadTasks() {
    try {
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error("Failed to load tasks");
        
        const data = await response.json();

        // Format the data to match our UI needs
        tasks = data.map(task => ({
            ...task,
            status: task.status.charAt(0).toUpperCase() + task.status.slice(1).toLowerCase(),
            createdAt: task.created_at
        }));

        render();
    } catch (error) {
        console.error(error);
        // Optional: Only alert on critical failure, or just log it to keep UI clean
        // alert("Backend connection failed"); 
    }
}

// --- 2. DYNAMIC GITHUB HEATMAP ---
function renderHeatmap() {
    const heatmapGrid = $('heatmapGrid');
    const heatmapMonths = $('heatmapMonths');
    if (!heatmapGrid || !heatmapMonths) return;
    
    heatmapGrid.innerHTML = '';
    heatmapMonths.innerHTML = '';

    // Count tasks per day based on the database 'createdAt' string
    const tasksPerDay = {};
    tasks.forEach(task => {
        if (!task.createdAt) return;
        // Parse the date string from the database
        const dateObj = new Date(task.createdAt);
        if (isNaN(dateObj)) return; // Skip invalid dates
        const dateStr = dateObj.toDateString();
        tasksPerDay[dateStr] = (tasksPerDay[dateStr] || 0) + 1;
    });

    // Setup Dates (Go back exactly 6 months)
    const today = new Date();
    today.setHours(0,0,0,0);
    
    const startDate = new Date(today);
    startDate.setMonth(startDate.getMonth() - 6);
    
    // Align start date to previous Sunday
    const startDayOfWeek = startDate.getDay(); 
    startDate.setDate(startDate.getDate() - startDayOfWeek);

    const endDate = new Date(today);
    const endDayOfWeek = endDate.getDay();
    endDate.setDate(endDate.getDate() + (6 - endDayOfWeek));

    let currentDate = new Date(startDate);
    let lastMonth = -1;
    let columnIndex = 0;

    while (currentDate <= endDate) {
        const dateStr = currentDate.toDateString();
        const count = tasksPerDay[dateStr] || 0;
        const dayOfWeek = currentDate.getDay();
        const month = currentDate.getMonth();

        // Add Month Label
        if (month !== lastMonth && dayOfWeek === 0) {
            const monthLabel = document.createElement('span');
            monthLabel.className = 'month-label';
            monthLabel.textContent = currentDate.toLocaleString('default', { month: 'short' });
            monthLabel.style.left = `${columnIndex * 18}px`; 
            heatmapMonths.appendChild(monthLabel);
            lastMonth = month;
        }

        // Add the square
        const cell = document.createElement('div');
        let level = '';
        if (count > 0 && count <= 1) level = 'active-1';
        else if (count === 2) level = 'active-2';
        else if (count >= 3) level = 'active-3';

        cell.className = `heatmap-cell ${level}`;
        cell.title = `${count} tasks on ${currentDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
        heatmapGrid.appendChild(cell);

        currentDate.setDate(currentDate.getDate() + 1);
        
        if (dayOfWeek === 6) {
            columnIndex++;
        }
    }
}

// --- 3. MODAL LOGIC ---
function openModal(task = null) {
    editingId = task ? task.id : null;

    $("modalTitle").textContent = task ? "Edit Task" : "Create New Task";
    $("saveBtn").textContent = task ? "Update Task" : "Save Task";

    $("title").value = task ? task.title : "";
    $("description").value = task ? task.description : "";

    $("modalBg").classList.add("active"); // Changed to 'active' for our new CSS
    $("title").focus();
}

function closeModal() {
    $("modalBg").classList.remove("active");
    $("taskForm").reset();
    editingId = null;
}

// Modal buttons
$("addBtn").addEventListener("click", () => openModal());
$("closeBtn").addEventListener("click", closeModal);
$("cancelBtn").addEventListener("click", closeModal);
$("modalBg").addEventListener("click", (e) => {
    if (e.target === $("modalBg")) closeModal();
});

// --- 4. ADD / EDIT TASK ---
$("taskForm").addEventListener("submit", async e => {
    e.preventDefault();

    const title = $("title").value.trim();
    const description = $("description").value.trim();

    if (!title) {
        alert("Please enter a task title.");
        return;
    }

    const existingTask = editingId !== null ? tasks.find(t => t.id === editingId) : null;

    const taskData = {
        title: title,
        description: description,
        status: existingTask ? existingTask.status : "Pending" // Keep original status case
    };

    try {
        let response;
        if (editingId !== null) {
            // EDIT TASK
            response = await fetch(`${API_URL}/${editingId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(taskData)
            });
        } else {
            // ADD TASK
            response = await fetch(API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(taskData)
            });
        }

        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Task operation failed");

        closeModal();
        await loadTasks(); // Reload fresh data from database

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
});

// --- 5. CHANGE STATUS (Complete / Undo) ---
async function changeStatus(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    const newStatus = task.status.toLowerCase() === "pending" ? "Completed" : "Pending";

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                title: task.title,
                description: task.description || "",
                status: newStatus
            })
        });

        if (!response.ok) {
            const result = await response.json();
            throw new Error(result.error || "Status update failed");
        }

        await loadTasks();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}

// --- 6. DELETE TASK ---
async function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) return;

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            const result = await response.json();
            throw new Error(result.error || "Delete failed");
        }

        await loadTasks();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}

// --- 7. RENDER UI ---
function render() {
    const search = $("search").value.toLowerCase();

    const filtered = tasks.filter(task => {
        const matchesFilter = currentFilter === "all" || task.status.toLowerCase() === currentFilter;
        const matchesSearch = task.title.toLowerCase().includes(search) ||
                              (task.description || "").toLowerCase().includes(search);
        return matchesFilter && matchesSearch;
    });

    // Dashboard counts
    $("total").textContent = tasks.length;
    $("pending").textContent = tasks.filter(t => t.status.toLowerCase() === "pending").length;
    $("completed").textContent = tasks.filter(t => t.status.toLowerCase() === "completed").length;

    $("listTitle").textContent = currentFilter === "all" ? "Recent Tasks" : currentFilter + " Tasks";

    $("taskList").innerHTML = "";

    // Dynamic Empty State
    const emptyState = $("emptyState");
    if (filtered.length === 0) {
        if (emptyState) emptyState.style.display = "flex";
    } else {
        if (emptyState) emptyState.style.display = "none";

        filtered.forEach(task => {
            const card = document.createElement("article");
            card.className = "task " + (task.status.toLowerCase() === "completed" ? "completed" : "");
            
            // Format date safely
            let dateDisplay = "Date unavailable";
            if (task.createdAt) {
                const d = new Date(task.createdAt);
                if (!isNaN(d)) {
                    dateDisplay = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                }
            }

            // Generate our Premium UI Card HTML
            card.innerHTML = `
                <div class="task-content">
                    <h3>${task.title}</h3>
                    <p>${task.description || 'No description provided.'}</p>
                    <div class="created">📅 Created: ${dateDisplay}</div>
                </div>
                <div class="task-right">
                    <span class="status ${task.status.toLowerCase()}">${task.status.toUpperCase()}</span>
                    <div class="actions">
                        ${task.status.toLowerCase() === 'pending' 
                            ? `<button class="done" data-action="toggle" data-id="${task.id}">✓ Done</button>` 
                            : `<button class="edit" data-action="toggle" data-id="${task.id}">↺ Undo</button>`}
                        <button class="edit" data-action="edit" data-id="${task.id}">✎ Edit</button>
                        <button class="delete" data-action="delete" data-id="${task.id}">🗑 Delete</button>
                    </div>
                </div>
            `;

            $("taskList").appendChild(card);
        });
    }

    // Update the Heatmap
    renderHeatmap();
}

// --- 8. EVENT DELEGATION FOR BUTTONS ---
$("taskList").addEventListener("click", (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;

    const action = btn.dataset.action;
    const taskId = Number(btn.dataset.id);

    if (action === 'toggle') changeStatus(taskId);
    else if (action === 'delete') deleteTask(taskId);
    else if (action === 'edit') {
        const task = tasks.find(t => t.id === taskId);
        if (task) openModal(task);
    }
});

// --- 9. FILTERS & SEARCH ---
document.querySelectorAll("[data-filter]").forEach(btn => {
    btn.addEventListener("click", () => {
        currentFilter = btn.dataset.filter;
        
        // Update active class on all filter buttons
        document.querySelectorAll("[data-filter]").forEach(b => {
            b.classList.toggle("active", b.dataset.filter === currentFilter);
        });

        render();
    });
});

$("search").addEventListener("input", render);

// --- 10. INITIAL LOAD ---
loadTasks();
