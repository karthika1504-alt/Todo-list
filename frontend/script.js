document.addEventListener('DOMContentLoaded', () => {
  // --- 1. State Management ---
  let tasks = JSON.parse(localStorage.getItem('taskflow_tasks')) || [];
  let currentFilter = 'all';
  let searchQuery = '';

  // --- 2. DOM Elements ---
  const taskList = document.getElementById('taskList');
  const emptyState = document.getElementById('emptyState');
  const totalEl = document.getElementById('total');
  const pendingEl = document.getElementById('pending');
  const completedEl = document.getElementById('completed');
  
  const modalBg = document.getElementById('modalBg');
  const addBtn = document.getElementById('addBtn');
  const closeBtn = document.getElementById('closeBtn');
  const cancelBtn = document.getElementById('cancelBtn');
  const taskForm = document.getElementById('taskForm');
  const modalTitle = document.getElementById('modalTitle');
  const titleInput = document.getElementById('title');
  const descInput = document.getElementById('description');
  
  const filterBtns = document.querySelectorAll('.filter');
  const navBtns = document.querySelectorAll('.nav button');
  const searchInput = document.getElementById('search');

  // State for editing
  let editingId = null;

  // --- 3. Core Functions ---

  function saveToLocalStorage() {
    localStorage.setItem('taskflow_tasks', JSON.stringify(tasks));
  }

  function updateStats() {
    const total = tasks.length;
    const pending = tasks.filter(t => t.status === 'pending').length;
    const completed = tasks.filter(t => t.status === 'completed').length;

    // Animate numbers (optional simple effect)
    totalEl.textContent = total;
    pendingEl.textContent = pending;
    completedEl.textContent = completed;
  }

  function renderTasks() {
    // Filter tasks based on current filter and search query
    let filteredTasks = tasks.filter(task => {
      const matchesFilter = currentFilter === 'all' || task.status === currentFilter;
      const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            (task.description && task.description.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesFilter && matchesSearch;
    });

    // Sort tasks: Pending first, then by date created (newest first)
    filteredTasks.sort((a, b) => {
      if (a.status === b.status) return b.id - a.id;
      return a.status === 'pending' ? -1 : 1;
    });

    taskList.innerHTML = '';

    if (filteredTasks.length === 0) {
      // Show Empty State
      if (emptyState) emptyState.style.display = 'flex';
    } else {
      // Hide Empty State
      if (emptyState) emptyState.style.display = 'none';

      filteredTasks.forEach(task => {
        const card = document.createElement('div');
        card.className = `task ${task.status === 'completed' ? 'completed' : ''}`;
        card.dataset.id = task.id;

        const dateStr = new Date(task.id).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

        card.innerHTML = `
          <div class="task-content">
            <h3>${task.title}</h3>
            <p>${task.description || 'No description provided.'}</p>
            <div class="created">📅 Created: ${dateStr}</div>
          </div>
          <div class="task-actions-container" style="display: flex; flex-direction: column; align-items: flex-end; gap: 12px;">
            <span class="status ${task.status}">${task.status.toUpperCase()}</span>
            <div class="actions">
              ${task.status === 'pending' ? `<button class="done" data-action="toggle">✓ Done</button>` : `<button class="edit" data-action="toggle">↺ Undo</button>`}
              <button class="edit" data-action="edit">✎ Edit</button>
              <button class="delete" data-action="delete">🗑 Delete</button>
            </div>
          </div>
        `;

        taskList.appendChild(card);
      });
    }

    updateStats();
    saveToLocalStorage();
  }

  function openModal(isEdit = false, task = null) {
    modalBg.classList.add('active');
    if (isEdit && task) {
      modalTitle.textContent = 'Edit Task';
      titleInput.value = task.title;
      descInput.value = task.description || '';
      editingId = task.id;
    } else {
      modalTitle.textContent = 'Create New Task';
      taskForm.reset();
      editingId = null;
    }
    titleInput.focus();
  }

  function closeModal() {
    modalBg.classList.remove('active');
    taskForm.reset();
    editingId = null;
  }

  // --- 4. Event Listeners ---

  // Open Modal
  addBtn.addEventListener('click', () => openModal(false));
  
  // Close Modal
  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);
  modalBg.addEventListener('click', (e) => {
    if (e.target === modalBg) closeModal();
  });

  // Submit Form (Add / Edit)
  taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = titleInput.value.trim();
    const description = descInput.value.trim();

    if (!title) return;

    if (editingId) {
      // Edit existing task
      const taskIndex = tasks.findIndex(t => t.id === editingId);
      if (taskIndex > -1) {
        tasks[taskIndex].title = title;
        tasks[taskIndex].description = description;
      }
    } else {
      // Add new task
      tasks.push({
        id: Date.now(),
        title: title,
        description: description,
        status: 'pending'
      });
    }

    closeModal();
    renderTasks();
  });

  // --- EVENT DELEGATION FOR DYNAMIC BUTTONS ---
  taskList.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;

    const action = btn.dataset.action;
    const taskCard = btn.closest('.task');
    const taskId = Number(taskCard.dataset.id);
    const taskIndex = tasks.findIndex(t => t.id === taskId);

    if (taskIndex === -1) return;

    if (action === 'toggle') {
      tasks[taskIndex].status = tasks[taskIndex].status === 'pending' ? 'completed' : 'pending';
      renderTasks();
    } 
    else if (action === 'delete') {
      // Optional: Add a confirm dialog
      if (confirm('Are you sure you want to delete this task?')) {
        tasks.splice(taskIndex, 1);
        renderTasks();
      }
    } 
    else if (action === 'edit') {
      openModal(true, tasks[taskIndex]);
    }
  });

  // Filter Buttons
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      renderTasks();
    });
  });

  // Sidebar Navigation (Syncs with filters)
  navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      navBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      const filter = btn.dataset.filter;
      currentFilter = filter;
      
      // Update active state on the main filter buttons
      filterBtns.forEach(b => {
        if (b.dataset.filter === filter) b.classList.add('active');
        else b.classList.remove('active');
      });

      renderTasks();
    });
  });

  // Search Input
  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderTasks();
  });

  // Initial Render
  renderTasks();
});
