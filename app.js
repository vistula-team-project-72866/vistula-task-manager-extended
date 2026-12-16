let config = null;
let editingId = null;
let tasks = [];
let categories = [];

const taskForm = document.getElementById('task-form');
const titleInput = document.getElementById('task-title');
const descInput = document.getElementById('task-description');
const categorySelect = document.getElementById('task-category');
const submitBtn = document.getElementById('task-submit');
const listEl = document.getElementById('task-list');
const statusEl = document.getElementById('status-message');
const categoryForm = document.getElementById('category-form');
const categoryNameInput = document.getElementById('category-name');
const categoryListEl = document.getElementById('category-list');
const filterCategory = document.getElementById('filter-category');
const filterStatus = document.getElementById('filter-status');

const colours = ['#ff0000', '#ffff00', '#ffffff']; // add-colour

function getTaskColour(task) { // add-colour
  return colours[task.id % colours.length]; // add-colour
} // add-colour

function showStatus(message, type) {
  statusEl.textContent = message;
  statusEl.className = type || '';
}

// Generic REST call: table is "tasks" or "categories", path is the query string.
function api(table, path, options = {}) {
  const url = `${config.supabaseUrl}/rest/v1/${table}${path}`;
  const headers = {
    apikey: config.supabasePublishableKey,
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  return fetch(url, { ...options, headers }).then(async (res) => {
    if (!res.ok) {
      let detail = '';
      try { detail = (await res.json()).message || ''; } catch (e) { /* ignore */ }
      throw new Error(`Request failed (${res.status}) ${detail}`.trim());
    }
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  });
}

// ---------- Categories ----------

async function loadCategories() {
  // GET /categories?select=*
  categories = await api('categories', '?select=*&order=name.asc');
  renderCategories();
}

function fillSelect(select, firstLabel, firstValue, selectedValue) {
  select.innerHTML = '';
  const first = document.createElement('option');
  first.value = firstValue;
  first.textContent = firstLabel;
  select.appendChild(first);
  categories.forEach((c) => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.name;
    select.appendChild(opt);
  });
  select.value = selectedValue;
}

function renderCategories() {
  const currentTaskCat = categorySelect.value;
  const currentFilter = filterCategory.value;
  fillSelect(categorySelect, 'No category', '', currentTaskCat);
  fillSelect(filterCategory, 'All categories', '', currentFilter);
  categoryListEl.textContent = categories.length
    ? 'Available: ' + categories.map((c) => c.name).join(', ')
    : 'No categories yet.';
}

categoryForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = categoryNameInput.value.trim();
  if (!name) {
    showStatus('Category name is required.', 'error');
    return;
  }
  try {
    // POST /categories
    await api('categories', '', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ name })
    });
    categoryForm.reset();
    await loadCategories();
    showStatus('Category added.', 'ok');
  } catch (err) {
    showStatus('Could not add category: ' + err.message, 'error');
  }
});

// ---------- Tasks ----------

async function loadTasks() {
  // GET /tasks?select=*,categories(name)  (+ optional filters)
  let query = '?select=*,categories(name)&order=id.asc';
  if (filterCategory.value !== '') {
    query += `&category_id=eq.${encodeURIComponent(filterCategory.value)}`;
  }
  if (filterStatus.value !== '') {
    query += `&completed=eq.${encodeURIComponent(filterStatus.value)}`;
  }
  try {
    tasks = await api('tasks', query);
    renderTasks();
  } catch (err) {
    showStatus('Could not load tasks: ' + err.message, 'error');
  }
}

function renderTasks() {
  listEl.innerHTML = '';
  if (tasks.length === 0) {
    showStatus('No tasks match the current filters.', '');
  }
  tasks.forEach((task) => {
    const item = document.createElement('div');
    item.className = 'task-item' + (task.completed ? ' completed' : '');
    item.dataset.id = task.id;

    item.style.backgroundColor = getTaskColour(task); // add-colour

    const title = document.createElement('div');
    title.className = 'task-title';
    title.textContent = task.title;

    const desc = document.createElement('div');
    desc.className = 'task-description';
    desc.textContent = task.description || '';

    const cat = document.createElement('div');
    cat.className = 'task-category';
    cat.textContent = 'Category: ' + (task.categories ? task.categories.name : 'No category');

    const status = document.createElement('div');
    status.className = 'task-status';
    status.textContent = task.completed ? 'Completed' : 'Not completed';

    const toggle = document.createElement('button');
    toggle.className = 'toggle-task';
    toggle.type = 'button';
    toggle.textContent = task.completed ? 'Mark incomplete' : 'Mark complete';

    const edit = document.createElement('button');
    edit.className = 'edit-task';
    edit.type = 'button';
    edit.textContent = 'Edit';

    const del = document.createElement('button');
    del.className = 'delete-task';
    del.type = 'button';
    del.textContent = 'Delete';

    item.append(title, desc, cat, status, toggle, edit, del);
    listEl.appendChild(item);
  });
}

function resetForm() {
  editingId = null;
  taskForm.reset();
  categorySelect.value = '';
  submitBtn.textContent = 'Add task';
}

taskForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = titleInput.value.trim();
  const description = descInput.value.trim();
  const category_id = categorySelect.value === '' ? null : Number(categorySelect.value);
  if (!title) {
    showStatus('Title is required.', 'error');
    return;
  }
  try {
    if (editingId === null) {
      // POST /tasks
      await api('tasks', '', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ title, description, completed: false, category_id })
      });
      showStatus('Task added.', 'ok');
    } else {
      // PATCH /tasks?id=eq.X  (also changes the category)
      await api('tasks', `?id=eq.${editingId}`, {
        method: 'PATCH',
        body: JSON.stringify({ title, description, category_id })
      });
      showStatus('Task updated.', 'ok');
    }
    resetForm();
    await loadTasks();
  } catch (err) {
    showStatus('Could not save task: ' + err.message, 'error');
  }
});

listEl.addEventListener('click', async (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const item = btn.closest('.task-item');
  if (!item) return;
  const id = Number(item.dataset.id);
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  try {
    if (btn.classList.contains('delete-task')) {
      await api('tasks', `?id=eq.${id}`, { method: 'DELETE' });
      if (editingId === id) resetForm();
      showStatus('Task deleted.', 'ok');
      await loadTasks();
    } else if (btn.classList.contains('toggle-task')) {
      await api('tasks', `?id=eq.${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed: !task.completed })
      });
      showStatus('Task status changed.', 'ok');
      await loadTasks();
    } else if (btn.classList.contains('edit-task')) {
      editingId = id;
      titleInput.value = task.title;
      descInput.value = task.description || '';
      categorySelect.value = task.category_id === null ? '' : String(task.category_id);
      submitBtn.textContent = 'Save changes';
      titleInput.focus();
    }
  } catch (err) {
    showStatus('Operation failed: ' + err.message, 'error');
  }
});

filterCategory.addEventListener('change', loadTasks);
filterStatus.addEventListener('change', loadTasks);

async function init() {
  try {
    const res = await fetch('config.json');
    if (!res.ok) throw new Error('config.json not found');
    config = await res.json();
  } catch (err) {
    showStatus('Could not load configuration: ' + err.message, 'error');
    return;
  }
  try {
    await loadCategories();
  } catch (err) {
    showStatus('Could not load categories: ' + err.message, 'error');
  }
  await loadTasks();
}

init();
