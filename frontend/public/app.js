
// ─── CONFIGURATION ────────────────────────────────────────────────────────────
const API_BASE = window.location.origin + '/api';

// ─── STATE ────────────────────────────────────────────────────────────────────

const state = {
  token: localStorage.getItem('token'),  
  user: null,                              
  currentProjectId: null,                
  users: []                               
};

async function api(method, path, body = null) {
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${state.token}`  
    }
  };

  if (body) options.body = JSON.stringify(body);

  const res = await fetch(API_BASE + path, options);
  const data = await res.json();

  // If server returns an error, throw it so we can catch it
  if (!res.ok) throw new Error(data.error || 'Request failed');

  return data;
}

// ─── AUTH FUNCTIONS ───────────────────────────────────────────────────────────

function switchTab(tab) {
  document.getElementById('login-form').classList.toggle('hidden', tab !== 'login');
  document.getElementById('signup-form').classList.toggle('hidden', tab !== 'signup');
  document.querySelectorAll('.tab-btn').forEach((btn, i) => {
    btn.classList.toggle('active', (i === 0 && tab === 'login') || (i === 1 && tab === 'signup'));
  });
  hideError('auth-error');
}

async function login() {
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  try {
    const data = await api('POST', '/auth/login', { email, password });
    handleAuthSuccess(data);
  } catch (err) {
    showError('auth-error', err.message);
  }
}

async function signup() {
  const name = document.getElementById('signup-name').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const password = document.getElementById('signup-password').value;
  const role = document.getElementById('signup-role').value;
  try {
    const data = await api('POST', '/auth/signup', { name, email, password, role });
    handleAuthSuccess(data);
  } catch (err) {
    showError('auth-error', err.message);
  }
}

function handleAuthSuccess(data) {
  // Save token and user to state
  state.token = data.token;
  state.user = data.user;
  localStorage.setItem('token', data.token);

  // Update UI for logged-in state
  document.getElementById('nav-username').textContent = data.user.name;
  document.getElementById('nav-role').textContent = data.user.role;
  document.getElementById('nav-role').className = `badge badge-${data.user.role}`;
  document.getElementById('nav-avatar').textContent = data.user.name[0].toUpperCase();

  // Show admin-only elements if user is admin
  if (data.user.role === 'admin') {
    document.querySelectorAll('.admin-only').forEach(el => el.classList.remove('hidden'));
  }

  // Switch screens
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app-screen').classList.remove('hidden');

  // Load first page
  showPage('dashboard');

  // Preload users list for task assignment dropdown
  if (data.user.role === 'admin') loadUsers();
}

function logout() {
  state.token = null;
  state.user = null;
  localStorage.removeItem('token');
  document.getElementById('auth-screen').classList.remove('hidden');
  document.getElementById('app-screen').classList.add('hidden');
}

// ─── NAVIGATION ───────────────────────────────────────────────────────────────

function showPage(pageName) {
 
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));

  document.getElementById(`page-${pageName}`).classList.remove('hidden');
 
  document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));


  if (pageName === 'dashboard') loadDashboard();
  else if (pageName === 'projects') loadProjects();
  else if (pageName === 'tasks') loadTasks();
  else if (pageName === 'users') loadUsers();
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────

async function loadDashboard() {
  try {
    const data = await api('GET', '/tasks/dashboard');
    renderStats(data.stats);
    renderMyTasks(data.myTasks);
  } catch (err) {
    console.error('Dashboard error:', err);
  }
}

function renderStats(stats) {
  document.getElementById('stats-grid').innerHTML = `
    <div class="stat-card">
      <div class="stat-number">${stats.totalTasks}</div>
      <div class="stat-label">Total Tasks</div>
    </div>
    <div class="stat-card">
      <div class="stat-number">${stats.todoTasks}</div>
      <div class="stat-label">To Do</div>
    </div>
    <div class="stat-card">
      <div class="stat-number">${stats.inProgressTasks}</div>
      <div class="stat-label">In Progress</div>
    </div>
    <div class="stat-card success">
      <div class="stat-number">${stats.doneTasks}</div>
      <div class="stat-label">Completed</div>
    </div>
    <div class="stat-card danger">
      <div class="stat-number">${stats.overdueTasks}</div>
      <div class="stat-label">Overdue</div>
    </div>
  `;
}

function renderMyTasks(tasks) {
  const container = document.getElementById('my-tasks-list');
  if (!tasks.length) {
    container.innerHTML = '<div class="empty-state">🎉 No open tasks assigned to you!</div>';
    return;
  }
  container.innerHTML = tasks.map(task => renderTaskItem(task)).join('');
}

// ─── PROJECTS ─────────────────────────────────────────────────────────────────

async function loadProjects() {
  try {
    const data = await api('GET', '/projects');
    renderProjects(data.projects);
  } catch (err) {
    console.error('Projects error:', err);
  }
}

function renderProjects(projects) {
  const container = document.getElementById('projects-list');
  if (!projects.length) {
    container.innerHTML = '<div class="empty-state">No projects yet. Create one!</div>';
    return;
  }

  container.innerHTML = projects.map(p => {
    const percent = p.taskCount ? Math.round((p.completedCount / p.taskCount) * 100) : 0;
    return `
      <div class="project-card" onclick="openProjectDetail(${p.id})">
        <h3>${escapeHtml(p.name)}</h3>
        <p>${escapeHtml(p.description || 'No description')}</p>
        <div class="mini-progress">
          <div class="mini-progress-fill" style="width: ${percent}%"></div>
        </div>
        <div class="project-meta">
          <span>${p.taskCount} tasks · ${p.completedCount} done</span>
          <span class="badge badge-${p.status}">${p.status}</span>
        </div>
      </div>
    `;
  }).join('');
}

async function openProjectDetail(projectId) {
  state.currentProjectId = projectId;
  showPage('project-detail');

  try {
    const data = await api('GET', `/projects/${projectId}`);
    const project = data.project;

    document.getElementById('detail-project-name').textContent = project.name;

    // Calculate progress
    const total = project.tasks.length;
    const done = project.tasks.filter(t => t.status === 'done').length;
    const percent = total ? Math.round((done / total) * 100) : 0;
    document.getElementById('detail-progress').style.width = percent + '%';
    document.getElementById('detail-progress-label').textContent = `${percent}% (${done}/${total})`;

    // Render tasks as kanban board
    renderTaskBoard(project.tasks);

  } catch (err) {
    console.error('Project detail error:', err);
  }
}

function renderTaskBoard(tasks) {
  const columns = { todo: [], in_progress: [], done: [] };
  tasks.forEach(t => columns[t.status]?.push(t));

  const labels = { todo: 'To Do', in_progress: 'In Progress', done: 'Done' };

  document.getElementById('detail-tasks').innerHTML = Object.entries(columns).map(([status, colTasks]) => `
    <div class="board-col">
      <div class="board-col-header">${labels[status]} (${colTasks.length})</div>
      ${colTasks.map(task => `
        <div class="board-task" onclick="openEditTask(${task.id})">
          <div style="font-weight: 500; margin-bottom: 6px">${escapeHtml(task.title)}</div>
          <div style="display: flex; gap: 6px; flex-wrap: wrap">
            <span class="badge badge-${task.priority}">${task.priority}</span>
            ${task.assignee ? `<span style="font-size: 12px; color: var(--muted)">→ ${task.assignee.name}</span>` : ''}
            ${task.dueDate ? `<span style="font-size: 12px; color: var(--muted)">${formatDate(task.dueDate)}</span>` : ''}
          </div>
        </div>
      `).join('')}
    </div>
  `).join('');
}

// ─── ALL TASKS ────────────────────────────────────────────────────────────────

async function loadTasks() {
  const status = document.getElementById('filter-status')?.value || '';
  const priority = document.getElementById('filter-priority')?.value || '';
  const assignedTo = document.getElementById('filter-assigned')?.value || '';

  // Build query string from filters
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (priority) params.set('priority', priority);
  if (assignedTo) params.set('assignedTo', assignedTo);

  try {
    const data = await api('GET', `/tasks?${params.toString()}`);
    const container = document.getElementById('all-tasks-list');

    if (!data.tasks.length) {
      container.innerHTML = '<div class="empty-state">No tasks found</div>';
      return;
    }

    container.innerHTML = data.tasks.map(task => renderTaskItem(task)).join('');
  } catch (err) {
    console.error('Tasks error:', err);
  }
}

function renderTaskItem(task) {
  const today = new Date().toISOString().split('T')[0];
  const isOverdue = task.dueDate && task.dueDate < today && task.status !== 'done';
  const isDone = task.status === 'done';

  return `
    <div class="task-item ${isOverdue ? 'overdue' : ''}">
      <div class="task-checkbox ${isDone ? 'done' : ''}" onclick="quickUpdateStatus(${task.id}, '${isDone ? 'todo' : 'done'}')">
        ${isDone ? '✓' : ''}
      </div>
      <div class="task-body">
        <div class="task-title ${isDone ? 'done' : ''}">${escapeHtml(task.title)}</div>
        <div class="task-meta">
          ${task.project ? `<span>📁 ${task.project.name}</span>` : ''}
          ${task.assignee ? `<span>👤 ${task.assignee.name}</span>` : ''}
          ${task.dueDate ? `<span ${isOverdue ? 'style="color:var(--danger)"' : ''}>📅 ${formatDate(task.dueDate)}</span>` : ''}
          <span class="badge badge-${task.priority}">${task.priority}</span>
          <span class="badge badge-${task.status}">${task.status.replace('_', ' ')}</span>
        </div>
      </div>
    </div>
  `;
}

async function quickUpdateStatus(taskId, newStatus) {
  try {
    await api('PUT', `/tasks/${taskId}`, { status: newStatus });
    // Reload whatever page is active
    loadDashboard();
    loadTasks();
  } catch (err) {
    alert(err.message);
  }
}

// ─── USERS ────────────────────────────────────────────────────────────────────

async function loadUsers() {
  try {
    const data = await api('GET', '/users');
    state.users = data.users;

    const container = document.getElementById('users-list');
    if (container) {
      container.innerHTML = data.users.map(user => `
        <div class="user-card">
          <div class="user-card-avatar">${user.name[0].toUpperCase()}</div>
          <div>
            <div class="user-card-name">${escapeHtml(user.name)}</div>
            <div class="user-card-email">${escapeHtml(user.email)}</div>
            <div class="user-card-role">
              <span class="badge badge-${user.role}">${user.role}</span>
            </div>
          </div>
        </div>
      `).join('');
    }

    // Populate task assignment dropdown
    const assigneeSelect = document.getElementById('task-assignee');
    if (assigneeSelect) {
      assigneeSelect.innerHTML = `<option value="">Unassigned</option>` +
        data.users.map(u => `<option value="${u.id}">${u.name}</option>`).join('');
    }
  } catch (err) {
    console.error('Users error:', err);
  }
}

// ─── MODALS ───────────────────────────────────────────────────────────────────

function openModal(id) {
  document.getElementById(id).classList.remove('hidden');
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
  hideError(`${id.replace('-modal', '')}-modal-error`);
}

// Close modal when clicking outside
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal')) {
    e.target.classList.add('hidden');
  }
});

// ─── PROJECT MODAL ────────────────────────────────────────────────────────────

async function createProject() {
  const name = document.getElementById('project-name').value.trim();
  const description = document.getElementById('project-desc').value.trim();

  if (!name) return showError('project-modal-error', 'Project name is required');

  try {
    await api('POST', '/projects', { name, description });
    closeModal('project-modal');
    document.getElementById('project-name').value = '';
    document.getElementById('project-desc').value = '';
    loadProjects();
  } catch (err) {
    showError('project-modal-error', err.message);
  }
}

// ─── TASK MODAL ───────────────────────────────────────────────────────────────

let editingTaskId = null;  // null = creating, number = editing

function openTaskModal() {
  editingTaskId = null;
  document.getElementById('task-modal-title').textContent = 'New Task';
  document.getElementById('task-title').value = '';
  document.getElementById('task-desc').value = '';
  document.getElementById('task-status').value = 'todo';
  document.getElementById('task-priority').value = 'medium';
  document.getElementById('task-due').value = '';
  openModal('task-modal');
}

async function openEditTask(taskId) {
  try {
    // Get task details - find from current project data
    const data = await api('GET', `/projects/${state.currentProjectId}`);
    const task = data.project.tasks.find(t => t.id === taskId);
    if (!task) return;

    editingTaskId = taskId;
    document.getElementById('task-modal-title').textContent = 'Edit Task';
    document.getElementById('task-title').value = task.title;
    document.getElementById('task-desc').value = task.description || '';
    document.getElementById('task-status').value = task.status;
    document.getElementById('task-priority').value = task.priority;
    document.getElementById('task-due').value = task.dueDate || '';
    if (document.getElementById('task-assignee')) {
      document.getElementById('task-assignee').value = task.assignedTo || '';
    }
    openModal('task-modal');
  } catch (err) {
    alert('Could not load task: ' + err.message);
  }
}

async function saveTask() {
  const title = document.getElementById('task-title').value.trim();
  const description = document.getElementById('task-desc').value.trim();
  const status = document.getElementById('task-status').value;
  const priority = document.getElementById('task-priority').value;
  const dueDate = document.getElementById('task-due').value;
  const assigneeEl = document.getElementById('task-assignee');
  const assignedTo = assigneeEl ? assigneeEl.value || null : null;

  if (!title) return showError('task-modal-error', 'Task title is required');

  try {
    if (editingTaskId) {
      // UPDATE existing task
      await api('PUT', `/tasks/${editingTaskId}`, { title, description, status, priority, dueDate, assignedTo });
    } else {
      // CREATE new task
      await api('POST', '/tasks', {
        title, description, status, priority, dueDate,
        assignedTo,
        projectId: state.currentProjectId
      });
    }
    closeModal('task-modal');
    openProjectDetail(state.currentProjectId);  // Reload project detail
  } catch (err) {
    showError('task-modal-error', err.message);
  }
}

// ─── UTILITY FUNCTIONS ────────────────────────────────────────────────────────
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric'
  });
}

function showError(id, message) {
  const el = document.getElementById(id);
  if (el) { el.textContent = message; el.classList.remove('hidden'); }
}

function hideError(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('hidden');
}

// ─── KEYBOARD SHORTCUTS ───────────────────────────────────────────────────────
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal:not(.hidden)').forEach(m => m.classList.add('hidden'));
  }
});

// ─── ON PAGE LOAD ─────────────────────────────────────────────────────────────
(async () => {
  if (state.token) {
    try {
      const data = await api('GET', '/auth/me');
      handleAuthSuccess({ token: state.token, user: data.user });
    } catch (err) {
      localStorage.removeItem('token');
      state.token = null;
    }
  }
})();
