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
  const heatmapGrid = document.getElementById('heatmapGrid');
  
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

  let editingId = null;

  // --- 3. Core Functions ---

  function saveToLocalStorage() {
    localStorage.setItem('taskflow_tasks', JSON.stringify(tasks));
  }

  function updateStats() {
    totalEl.textContent = tasks.length;
    pendingEl.textContent = tasks.filter(t => t.status === 'pending').length;
    completedEl.textContent = tasks.filter(t => t.status === 'completed').length;
  }

  // --- DYNAMIC GITHUB HEATMAP ---
    function renderHeatmap() {
    const heatmapGrid = document.getElementById('heatmapGrid');
    const heatmapMonths = document.getElementById('heatmapMonths');
    if (!heatmapGrid || !heatmapMonths) return;
    
    heatmapGrid.innerHTML = '';
    heatmapMonths.innerHTML = '';

    // 1. Count tasks per day
    const tasksPerDay = {};
    tasks.forEach(task => {
      const dateStr = new Date(task.id).toDateString();
      tasksPerDay[dateStr] = (tasksPerDay[dateStr] || 0) + 1;
    });

    // 2. Setup Dates (Go back exactly 6 months)
    const today = new Date();
    today.setHours(0,0,0,0);
    
    const startDate = new Date(today);
    startDate.setMonth(startDate.getMonth() - 6);
    
    // Align start date to the previous Sunday so the grid lines up perfectly
    const startDayOfWeek = startDate.getDay(); // 0 is Sunday
    startDate.setDate(startDate.getDate() - startDayOfWeek);

    const endDate = new Date(today);
    // Align end date to the next Saturday
    const endDayOfWeek = endDate.getDay();
    endDate.setDate(endDate.getDate() + (6 - endDayOfWeek));

    // 3. Generate Grid & Month Labels
    let currentDate = new Date(startDate);
    let lastMonth = -1;
    let columnIndex = 0;

    while (currentDate <= endDate) {
      const dateStr = currentDate.toDateString();
      const count = tasksPerDay[dateStr] || 0;
      const dayOfWeek = currentDate.getDay();
      const month = currentDate.getMonth();

      // Add Month Label (on the first week of the month)
      if (month !== lastMonth && dayOfWeek === 0) {
        const monthLabel = document.createElement('span');
        monthLabel.className = 'month-label';
        monthLabel.textContent = currentDate.toLocaleString('default', { month: 'short' });
        // Position based on column index (each column is 14px wide + 4px gap = 18px)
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

      // Move to next day
      currentDate.setDate(currentDate.getDate() + 1);
      
      // If it's Saturday (end of the week), increment the column index for the month labels
      if (dayOfWeek === 6) {
        columnIndex++;
      }
    }
  }
  }

  function renderTasks() {
    let filteredTasks = tasks.filter(task => {
      const matchesFilter = currentFilter === 'all' || task.status === currentFilter;
      const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            (task.description && task.description.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesFilter && matchesSearch;
    });

    filteredTasks.sort((a, b) => {
      if (a.status === b.status) return b.id - a.id;
      return a.status === 'pending' ? -1 : 1;
    });

    taskList.innerHTML = '';

    if (filteredTasks.length === 0) {
      if (emptyState) emptyState.style.display = 'flex';
    } else {
      if (emptyState) emptyState.style.display = 'none';

      filteredTasks.forEach(task => {
        const card = document.createElement('div');
        card.className = `task ${task.status === 'completed' ? 'completed' : ''}`;
        card.dataset.id = task.id;

        const dateStr = new Date(task.id).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

        // Note: wrapped the status and buttons in a .task-right div
        card.innerHTML = `
          <div class="task-content">
            <h3>${task.title}</h3>
            <p>${task.description || 'No description provided.'}</p>
            <div class="created">📅 Created: ${dateStr}</div>
          </div>
          <div class="task-right">
            <span class="status ${task.status}">${task.status.toUpperCase()}</span>
            <div class="actions">
              ${task.status === 'pending' 
                ? `<button class="done" data-action="toggle">✓ Done</button>` 
                : `<button class="edit" data-action="toggle">↺ Undo</button>`}
              <button class="edit" data-action="edit">✎ Edit</button>
              <button class="delete" data-action="delete">🗑 Delete</button>
            </div>
          </div>
        `;

        taskList.appendChild(card);
      });
    }

    updateStats();
    renderHeatmap(); // Update heatmap whenever tasks change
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

  addBtn.addEventListener('click', () => openModal(false));
  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);
  modalBg.addEventListener('click', (e) => {
    if (e.target === modalBg) closeModal();
  });

  taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = titleInput.value.trim();
    const description = descInput.value.trim();

    if (!title) return;

    if (editingId) {
      const taskIndex = tasks.findIndex(t => t.id === editingId);
      if (taskIndex > -1) {
        tasks[taskIndex].title = title;
        tasks[taskIndex].description = description;
      }
    } else {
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

  // Event Delegation for Task Buttons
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
      if (confirm('Are you sure you want to delete this task?')) {
        tasks.splice(taskIndex, 1);
        renderTasks();
      }
    } 
    else if (action === 'edit') {
      openModal(true, tasks[taskIndex]);
    }
  });

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      renderTasks();
    });
  });

  navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      navBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      currentFilter = btn.dataset.filter;
      
      filterBtns.forEach(b => {
        if (b.dataset.filter === currentFilter) b.classList.add('active');
        else b.classList.remove('active');
      });

      renderTasks();
    });
  });

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderTasks();
  });

  // Initial Render
  renderTasks();
});
