const contactForm = document.getElementById('contactForm');
const statusMessage = document.getElementById('form-status');
const themeToggle = document.querySelector('.theme-toggle');

function setTheme(theme) {
  document.body.setAttribute('data-theme', theme);
  localStorage.setItem('site-theme', theme);
  if (themeToggle) {
    themeToggle.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
    themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }
}

function initTheme() {
  const savedTheme = localStorage.getItem('site-theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  setTheme(savedTheme || (prefersDark ? 'dark' : 'light'));
}

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const currentTheme = document.body.getAttribute('data-theme');
    setTheme(currentTheme === 'dark' ? 'light' : 'dark');
  });
}

initTheme();

const todoForm = document.getElementById('todoForm');
const todoInput = document.getElementById('new-task-input');
const todoList = document.getElementById('todoList');
const filterButtons = document.querySelectorAll('.filter-button');
const taskSummary = document.getElementById('taskSummary');
const clearCompletedButton = document.getElementById('clearCompleted');

const TODO_STORAGE_KEY = 'todo-app-tasks';
const TODO_FILTER_KEY = 'todo-app-filter';
let todoTasks = [];
let activeFilter = 'all';

function loadTodoState() {
  try {
    const storedTasks = JSON.parse(localStorage.getItem(TODO_STORAGE_KEY) || '[]');
    const storedFilter = localStorage.getItem(TODO_FILTER_KEY);
    todoTasks = Array.isArray(storedTasks) ? storedTasks : [];
    activeFilter = storedFilter || 'all';
    if (filterButtons.length) {
      filterButtons.forEach((button) => {
        const isActive = button.dataset.filter === activeFilter;
        button.classList.toggle('active', isActive);
        button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
    }
  } catch (error) {
    todoTasks = [];
    activeFilter = 'all';
  }
}

function saveTodoState() {
  localStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(todoTasks));
  localStorage.setItem(TODO_FILTER_KEY, activeFilter);
}

function createTaskElement(task) {
  const item = document.createElement('li');
  item.className = `todo-item${task.completed ? ' completed' : ''}`;
  item.dataset.id = task.id;

  const main = document.createElement('div');
  main.className = 'todo-item-main';

  const checkboxLabel = document.createElement('label');
  checkboxLabel.className = 'todo-checkbox';

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = task.completed;
  checkbox.setAttribute('aria-label', `Mark task ${task.text} as ${task.completed ? 'active' : 'completed'}`);

  const checkboxIndicator = document.createElement('span');
  checkboxIndicator.setAttribute('aria-hidden', 'true');

  checkboxLabel.append(checkbox, checkboxIndicator);

  const textLabel = document.createElement('span');
  textLabel.className = 'todo-label';
  textLabel.textContent = task.text;
  textLabel.tabIndex = 0;
  textLabel.setAttribute('role', 'textbox');
  textLabel.setAttribute('aria-readonly', 'true');

  main.append(checkboxLabel, textLabel);

  const actions = document.createElement('div');
  actions.className = 'todo-item-actions';

  const editButton = document.createElement('button');
  editButton.type = 'button';
  editButton.className = 'icon-button edit';
  editButton.textContent = '✏️';
  editButton.setAttribute('aria-label', `Edit task ${task.text}`);

  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'icon-button delete';
  deleteButton.textContent = '🗑️';
  deleteButton.setAttribute('aria-label', `Delete task ${task.text}`);

  actions.append(editButton, deleteButton);
  item.append(main, actions);
  return item;
}

function updateSummary() {
  const taskCount = todoTasks.length;
  const completedCount = todoTasks.filter((task) => task.completed).length;
  const activeCount = taskCount - completedCount;

  if (taskCount === 0) {
    taskSummary.textContent = 'No tasks yet. Add a task to get started.';
  } else {
    taskSummary.textContent = `${activeCount} active task${activeCount === 1 ? '' : 's'}, ${completedCount} completed${completedCount === 1 ? '' : 's'}.`;
  }

  if (clearCompletedButton) {
    clearCompletedButton.disabled = completedCount === 0;
  }
}

function renderTodos() {
  if (!todoList) {
    return;
  }

  todoList.innerHTML = '';
  const filteredTasks = todoTasks.filter((task) => {
    if (activeFilter === 'active') return !task.completed;
    if (activeFilter === 'completed') return task.completed;
    return true;
  });

  if (filteredTasks.length === 0 && todoTasks.length > 0) {
    const emptyMessage = document.createElement('li');
    emptyMessage.className = 'todo-item';
    emptyMessage.textContent = activeFilter === 'completed' ? 'No completed tasks yet.' : 'No matching tasks for this filter.';
    todoList.appendChild(emptyMessage);
  } else {
    filteredTasks.forEach((task) => {
      todoList.appendChild(createTaskElement(task));
    });
  }

  updateSummary();
}

function setFilter(filter) {
  activeFilter = filter;
  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === filter;
    button.classList.toggle('active', isActive);
    button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });
  saveTodoState();
  renderTodos();
}

function addTodoTask(text) {
  const trimmed = text.trim();
  if (!trimmed) {
    return;
  }

  todoTasks.unshift({
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    text: trimmed,
    completed: false,
    createdAt: Date.now(),
  });

  saveTodoState();
  renderTodos();
}

function toggleTaskCompletion(taskId) {
  todoTasks = todoTasks.map((task) => (task.id === taskId ? { ...task, completed: !task.completed } : task));
  saveTodoState();
  renderTodos();
}

function deleteTask(taskId) {
  todoTasks = todoTasks.filter((task) => task.id !== taskId);
  saveTodoState();
  renderTodos();
}

function startTaskEdit(taskItem, taskId) {
  const task = todoTasks.find((entry) => entry.id === taskId);
  if (!task) return;

  const label = taskItem.querySelector('.todo-label');
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'todo-edit-input';
  input.value = task.text;
  input.setAttribute('aria-label', `Edit task ${task.text}`);

  label.replaceWith(input);
  input.focus();
  input.selectionStart = input.value.length;

  function finishEdit(save) {
    if (save) {
      const trimmed = input.value.trim();
      if (trimmed) {
        todoTasks = todoTasks.map((entry) => (entry.id === taskId ? { ...entry, text: trimmed } : entry));
        saveTodoState();
      }
    }
    input.replaceWith(label);
    renderTodos();
  }

  input.addEventListener('blur', () => finishEdit(true), { once: true });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      finishEdit(true);
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      finishEdit(false);
    }
  });
}

function handleTodoAction(event) {
  const button = event.target.closest('button');
  if (!button || !todoList.contains(button)) {
    return;
  }

  const taskItem = button.closest('.todo-item');
  if (!taskItem) {
    return;
  }

  const taskId = taskItem.dataset.id;

  if (button.classList.contains('delete')) {
    deleteTask(taskId);
    return;
  }

  if (button.classList.contains('edit')) {
    startTaskEdit(taskItem, taskId);
  }
}

function handleTodoListChange(event) {
  const checkbox = event.target;
  if (checkbox.tagName !== 'INPUT' || checkbox.type !== 'checkbox') {
    return;
  }

  const taskItem = checkbox.closest('.todo-item');
  if (!taskItem) {
    return;
  }

  toggleTaskCompletion(taskItem.dataset.id);
}

if (todoForm && todoInput && todoList && filterButtons.length) {
  loadTodoState();
  renderTodos();

  todoForm.addEventListener('submit', (event) => {
    event.preventDefault();
    addTodoTask(todoInput.value);
    todoInput.value = '';
    todoInput.focus();
  });

  todoList.addEventListener('click', handleTodoAction);
  todoList.addEventListener('change', handleTodoListChange);

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => setFilter(button.dataset.filter));
  });

  if (clearCompletedButton) {
    clearCompletedButton.addEventListener('click', () => {
      todoTasks = todoTasks.filter((task) => !task.completed);
      saveTodoState();
      renderTodos();
    });
  }
}

if (contactForm && statusMessage) {
  contactForm.addEventListener('submit', function (event) {
    event.preventDefault();
    statusMessage.textContent = '';

    const name = contactForm.elements['name'];
    const email = contactForm.elements['email'];
    const subject = contactForm.elements['subject'];
    const message = contactForm.elements['message'];

    if (!name.value.trim()) {
      statusMessage.textContent = 'Please enter your name.';
      name.focus();
      return;
    }

    if (!email.value.trim() || !email.validity.valid) {
      statusMessage.textContent = 'Please enter a valid email address.';
      email.focus();
      return;
    }

    if (!subject.value.trim()) {
      statusMessage.textContent = 'Please enter a subject.';
      subject.focus();
      return;
    }

    if (!message.value.trim()) {
      statusMessage.textContent = 'Please add a message so I can better understand your request.';
      message.focus();
      return;
    }

    statusMessage.textContent = 'Thanks! Your message is ready to be sent.';
    contactForm.reset();
  });
}
