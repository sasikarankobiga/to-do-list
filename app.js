// ---- DATA ----
let tasks         = [];
let currentFilter = "all";    // "all", "pending", "completed"
let currentSort   = "newest";
let editId        = null;
let toastTimer;
let msgTimer;

//  FR-6: LOAD from localStorage

const savedTasks = localStorage.getItem("todo_tasks");
const savedTheme = localStorage.getItem("todo_theme");

if (savedTasks) {
  tasks = JSON.parse(savedTasks);
}

if (savedTheme === "dark") {
  document.body.classList.add("dark");
  document.getElementById("theme-btn").textContent = "☀️ Light Mode";
}

//  FR-6: SAVE to localStorage

function saveTasks() {
  localStorage.setItem("todo_tasks", JSON.stringify(tasks));
}

//  HELPER FUNCTIONS

function formatDate(isoString) {
  const d = new Date(isoString);
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return d.getDate() + " " + months[d.getMonth()] + " " + d.getFullYear();
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function() {
    el.classList.remove("show");
  }, 2200);
}

function showFormMsg(msg, type) {
  const el = document.getElementById("form-msg");
  el.textContent = msg;
  el.className = "form-msg " + type;
  clearTimeout(msgTimer);
  msgTimer = setTimeout(function() {
    el.textContent = "";
    el.className = "form-msg";
  }, 3000);
}

//  PROGRESS BAR + STATS

function renderProgress() {
  const total   = tasks.length;
  let done      = 0;
  let pending   = 0;

  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].completed) done++;
    else pending++;
  }

  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  document.getElementById("progress-fill").style.width = pct + "%";
  document.getElementById("progress-text").textContent = done + " of " + total + " completed";
  document.getElementById("total-count").textContent   = total;
  document.getElementById("pending-count").textContent = pending;
  document.getElementById("done-count").textContent    = done;
}

//  GET FILTERED + SORTED TASKS

function getFilteredTasks() {
  const search = document.getElementById("search-input").value.toLowerCase();
  const result = [];

  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i];

    // FR-5: Filter by status
    if (currentFilter === "pending"   && task.completed) continue;
    if (currentFilter === "completed" && !task.completed) continue;

    // Search filter
    if (search && task.text.toLowerCase().indexOf(search) === -1) continue;

    result.push(task);
  }

  // Sort
  if (currentSort === "oldest") {
    result.sort(function(a, b) { return a.id - b.id; });
  } else if (currentSort === "newest") {
    result.sort(function(a, b) { return b.id - a.id; });
  } else if (currentSort === "priority") {
    const order = { high: 1, medium: 2, low: 3 };
    result.sort(function(a, b) { return order[a.priority] - order[b.priority]; });
  } else if (currentSort === "duedate") {
    result.sort(function(a, b) {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate) - new Date(b.dueDate);
    });
  }

  return result;
}

//  FR-2: RENDER TASK LIST

function renderList() {
  const list     = document.getElementById("task-list");
  const emptyMsg = document.getElementById("empty-msg");
  const countEl  = document.getElementById("task-count");
  const filtered = getFilteredTasks();

  countEl.textContent = filtered.length + " task" + (filtered.length !== 1 ? "s" : "");
  list.innerHTML = "";

  if (filtered.length === 0) {
    emptyMsg.classList.remove("hidden");
    return;
  }

  emptyMsg.classList.add("hidden");

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < filtered.length; i++) {
    const task = filtered[i];
    const li   = document.createElement("li");

    // Build CSS classes for the task row
    let rowClass = "task-row";
    if (task.completed) {
      rowClass += " completed";
    } else {
      rowClass += " priority-" + task.priority;
    }

    li.className = rowClass;

    // Checkbox symbol
    const checkSymbol = task.completed ? "✓" : "";

    // Priority tag
    const priorityTag = '<span class="priority-tag tag-' + task.priority + '">' +
      (task.priority === "high" ? "🔴 High" : task.priority === "medium" ? "🟡 Medium" : "🟢 Low") +
      '</span>';

    // Due date tag
    let dueDateTag = "";
    if (task.dueDate) {
      const due      = new Date(task.dueDate);
      due.setHours(0, 0, 0, 0);
      const isOverdue = !task.completed && due < today;
      dueDateTag = '<span class="due-tag ' + (isOverdue ? "overdue" : "") + '">' +
        (isOverdue ? "⚠️ Overdue: " : "📅 Due: ") + formatDate(task.dueDate + "T00:00:00") +
        '</span>';
    }

    // Added date
    const addedTag = '<span class="task-date-added">Added: ' + formatDate(task.date) + '</span>';

    li.innerHTML =
      '<div class="task-check" data-id="' + task.id + '">' + checkSymbol + '</div>' +
      '<div class="task-body">' +
        '<div class="task-text">' + task.text + '</div>' +
        '<div class="task-meta">' + addedTag + priorityTag + dueDateTag + '</div>' +
      '</div>' +
      '<div class="task-btns">' +
        '<button class="edit-btn" data-id="' + task.id + '" title="Edit">✏️</button>' +
        '<button class="del-btn"  data-id="' + task.id + '" title="Delete">🗑️</button>' +
      '</div>';

    list.appendChild(li);
  }

  // Attach events to checkboxes
  const checkboxes = document.querySelectorAll(".task-check");
  for (let c = 0; c < checkboxes.length; c++) {
    checkboxes[c].addEventListener("click", function() {
      const id = Number(this.getAttribute("data-id"));
      toggleTask(id);
    });
  }

  // Attach events to edit buttons
  const editBtns = document.querySelectorAll(".edit-btn");
  for (let e = 0; e < editBtns.length; e++) {
    editBtns[e].addEventListener("click", function() {
      const id = Number(this.getAttribute("data-id"));
      openEdit(id);
    });
  }

  // Attach events to delete buttons
  const delBtns = document.querySelectorAll(".del-btn");
  for (let d = 0; d < delBtns.length; d++) {
    delBtns[d].addEventListener("click", function() {
      const id = Number(this.getAttribute("data-id"));
      deleteTask(id);
    });
  }
}

//  RENDER ALL

function renderAll() {
  renderProgress();
  renderList();
}

//  FR-1: ADD TASK

document.getElementById("add-btn").addEventListener("click", function() {
  const text     = document.getElementById("task-input").value;
  const priority = document.getElementById("priority-input").value;
  const dueDate  = document.getElementById("due-date-input").value;

  // Validate
  if (!text.trim()) {
    showFormMsg("Please enter a task description.", "err");
    return;
  }

  // Build task object
  const newTask = {
    id:        Date.now(),
    text:      text.trim(),
    completed: false,          // FR-1: default status is "pending"
    priority:  priority,
    dueDate:   dueDate,
    date:      new Date().toISOString()
  };

  // Add to array
  tasks.unshift(newTask);

  // FR-6: save to localStorage
  saveTasks();

  // Refresh UI
  renderAll();

  // Clear form
  document.getElementById("task-input").value    = "";
  document.getElementById("due-date-input").value = "";
  document.getElementById("priority-input").value = "low";

  showFormMsg("✓ Task added!", "ok");
  showToast("Task added successfully");
});

// Enter key to add task
document.getElementById("task-input").addEventListener("keydown", function(e) {
  if (e.key === "Enter") {
    document.getElementById("add-btn").click();
  }
});

//  FR-3: TOGGLE TASK STATUS

function toggleTask(id) {
  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].id === id) {
      tasks[i].completed = !tasks[i].completed;   
      break;
    }
  }
  saveTasks();    // FR-6
  renderAll();
  showToast(tasks.find(function(t) { return t.id === id; }).completed ? "Task completed! ✓" : "Task marked pending");
}

//  FR-4: DELETE TASK

function deleteTask(id) {
  const newList = [];
  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].id !== id) newList.push(tasks[i]);
  }
  tasks = newList;
  saveTasks();    // FR-6
  renderAll();
  showToast("Task deleted");
}

//  EDIT TASK

function openEdit(id) {
  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].id === id) {
      editId = id;
      document.getElementById("edit-task-input").value = tasks[i].text;
      document.getElementById("edit-priority").value   = tasks[i].priority;
      document.getElementById("edit-due-date").value   = tasks[i].dueDate || "";
      document.getElementById("edit-popup").classList.add("open");
      break;
    }
  }
}

function closeEdit() {
  document.getElementById("edit-popup").classList.remove("open");
  editId = null;
}

document.getElementById("save-edit-btn").addEventListener("click", function() {
  if (editId === null) return;

  const text     = document.getElementById("edit-task-input").value;
  const priority = document.getElementById("edit-priority").value;
  const dueDate  = document.getElementById("edit-due-date").value;

  if (!text.trim()) {
    showToast("Task description cannot be empty");
    return;
  }

  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].id === editId) {
      tasks[i].text     = text.trim();
      tasks[i].priority = priority;
      tasks[i].dueDate  = dueDate;
      break;
    }
  }

  saveTasks();
  closeEdit();
  renderAll();
  showToast("Task updated ✓");
});

document.getElementById("cancel-edit-btn").addEventListener("click", function() {
  closeEdit();
});

document.getElementById("edit-popup").addEventListener("click", function(e) {
  if (e.target === this) closeEdit();
});

document.addEventListener("keydown", function(e) {
  if (e.key === "Escape") closeEdit();
});

//  FR-5: FILTER TABS

document.getElementById("tab-all").addEventListener("click", function() {
  currentFilter = "all";
  document.getElementById("tab-all").classList.add("active");
  document.getElementById("tab-pending").classList.remove("active");
  document.getElementById("tab-completed").classList.remove("active");
  renderList();
});

document.getElementById("tab-pending").addEventListener("click", function() {
  currentFilter = "pending";
  document.getElementById("tab-pending").classList.add("active");
  document.getElementById("tab-all").classList.remove("active");
  document.getElementById("tab-completed").classList.remove("active");
  renderList();
});

document.getElementById("tab-completed").addEventListener("click", function() {
  currentFilter = "completed";
  document.getElementById("tab-completed").classList.add("active");
  document.getElementById("tab-all").classList.remove("active");
  document.getElementById("tab-pending").classList.remove("active");
  renderList();
});

//  SEARCH + SORT

document.getElementById("search-input").addEventListener("input", function() {
  renderList();
});

document.getElementById("sort-input").addEventListener("change", function() {
  currentSort = this.value;
  renderList();
});

//  DARK MODE

document.getElementById("theme-btn").addEventListener("click", function() {
  document.body.classList.toggle("dark");
  if (document.body.classList.contains("dark")) {
    this.textContent = "☀️ Light Mode";
    localStorage.setItem("todo_theme", "dark");
  } else {
    this.textContent = "🌙 Dark Mode";
    localStorage.setItem("todo_theme", "light");
  }
});

//  SHOW TODAY'S DATE IN HEADER

const today  = new Date();
const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const days   = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
document.getElementById("header-date").textContent =
  days[today.getDay()] + ", " + today.getDate() + " " + months[today.getMonth()] + " " + today.getFullYear();

//  START: Draw everything on page load (FR-6)

renderAll();