// State Management
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFilter = 'all';

// DOM Elements
const taskList = document.getElementById('task-list');
const taskInput = document.getElementById('task-input');
const taskDateInput = document.getElementById('task-date-input');
const datePickerBtn = document.getElementById('date-picker-btn');
const addTaskBtn = document.getElementById('add-task-btn');
const completedCount = document.getElementById('completed-count');
const remainingCount = document.getElementById('remaining-count');
const progressCircle = document.getElementById('progress-circle');
const filterTabs = document.querySelectorAll('.filter-tab');

// Initialize
function init() {
  renderTasks();
  updateStats();
  
  // Event Listeners
  if (datePickerBtn) {
    datePickerBtn.addEventListener('click', () => {
      try {
        taskDateInput.showPicker();
      } catch (e) {
        taskDateInput.focus();
        taskDateInput.click();
      }
    });
  }
  addTaskBtn.addEventListener('click', addTask);
  taskInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTask();
  });

  filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      filterTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentFilter = tab.getAttribute('data-filter');
      renderTasks();
    });
  });
}

// Core Functions
function formatDate(dateInput, isDue = false) {
  if (!dateInput) return isDue ? null : 'Just now';
  
  const date = new Date(dateInput);
  const now = new Date();
  const diffInMs = now - date;
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));
  
  const options = { hour: '2-digit', minute: '2-digit' };
  const timeStr = date.toLocaleString('en-US', options);
  
  const prefix = isDue ? 'Due: ' : '';
  
  // For due dates, we want more absolute descriptions if they are in the future
  if (isDue) {
    if (diffInDays === 0) return `${prefix}Today at ${timeStr}`;
    if (diffInDays === -1) return `${prefix}Tomorrow at ${timeStr}`;
    return `${prefix}${date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`;
  }

  // For creation dates
  if (diffInMs < 60000) return 'Just now';
  if (diffInMs < 3600000) return `${Math.floor(diffInMs / 60000)}m ago`;
  if (diffInDays === 0) return `Today at ${timeStr}`;
  if (diffInDays === 1) return `Yesterday at ${timeStr}`;
  
  return date.toLocaleString('en-US', { month: 'short', day: 'numeric', ...options });
}

function addTask() {
  const text = taskInput.value.trim();
  const dateValue = taskDateInput.value;
  if (!text) return;

  const now = new Date();
  const displayDate = formatDate(dateValue, !!dateValue) || formatDate(now);

  const newTask = {
    id: Date.now(),
    text,
    completed: false,
    createdAt: now.toISOString(),
    dueDate: dateValue || null,
    displayDate: displayDate
  };

  tasks.unshift(newTask);
  saveTasks();
  taskInput.value = '';
  taskDateInput.value = '';
  renderTasks();
  updateStats();
}

function toggleTask(id) {
  tasks = tasks.map(task => 
    task.id === id ? { ...task, completed: !task.completed } : task
  );
  saveTasks();
  renderTasks();
  updateStats();
}

function deleteTask(id) {
  const taskElement = document.querySelector(`[data-id="${id}"]`);
  if (taskElement) {
    taskElement.classList.add('removing');
    taskElement.addEventListener('animationend', () => {
      tasks = tasks.filter(task => task.id !== id);
      saveTasks();
      renderTasks();
      updateStats();
    });
  } else {
    tasks = tasks.filter(task => task.id !== id);
    saveTasks();
    renderTasks();
    updateStats();
  }
}

function saveTasks() {
  localStorage.setItem('tasks', JSON.stringify(tasks));
}

function renderTasks() {
  taskList.innerHTML = '';
  
  const filteredTasks = tasks.filter(task => {
    if (currentFilter === 'active') return !task.completed;
    if (currentFilter === 'completed') return task.completed;
    return true;
  });

  if (filteredTasks.length === 0) {
    taskList.innerHTML = `<li class="empty-state">No tasks to show.</li>`;
    return;
  }

  filteredTasks.forEach(task => {
    const li = document.createElement('li');
    li.className = `task-item ${task.completed ? 'completed' : ''}`;
    li.setAttribute('data-id', task.id);
    
    li.innerHTML = `
      <div class="task-check" onclick="event.stopPropagation()">
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
      </div>
      <div class="task-info">
        <span class="task-content" title="${task.text}">${task.text}</span>
        <span class="task-date">${task.displayDate || 'Just now'}</span>
      </div>
      <button class="delete-btn" aria-label="Delete Task" onclick="event.stopPropagation()">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
      </button>
    `;

    // Click anywhere on the item to toggle (except delete btn)
    li.addEventListener('click', () => toggleTask(task.id));
    
    // Delete button logic
    const delBtn = li.querySelector('.delete-btn');
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteTask(task.id);
    });

    taskList.appendChild(li);
  });
}

function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const remaining = total - completed;

  completedCount.innerText = completed;
  remainingCount.innerText = remaining;

  // Progress Circle logic
  const percentage = total === 0 ? 0 : (completed / total) * 100;
  // Circumference is 2 * PI * R (R=18) = ~113.1
  const offset = 113.1 - (percentage / 100) * 113.1;
  progressCircle.style.strokeDashoffset = offset;
}

// Global scope injection for onclick handlers if needed (though we use event listeners)
window.toggleTask = toggleTask;
window.deleteTask = deleteTask;

init();
