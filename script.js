// Data structure
let appData = {
    lists: [
        { id: "todo", name: "Todo" },
        { id: "shopping", name: "Shopping" },
        { id: "work", name: "Work" },
        { id: "personal", name: "Personal" },
    ],
    todos: [],
    nextId: 1,
};

// DOM Elements
const themeToggle = document.getElementById("themeToggle");
const addTodoBtn = document.getElementById("add-todo-btn");
const todoModal = document.getElementById("todo-modal");
const listModal = document.getElementById("list-modal");
const importModal = document.getElementById("import-modal");
const closeModalButtons = document.querySelectorAll(".close-modal");
const todoForm = document.getElementById("todo-form");
const listForm = document.getElementById("list-form");
const exportBtn = document.getElementById("export-btn");
const importBtn = document.getElementById("import-btn");
const clearBtn = document.getElementById("clear-btn");
const addListBtn = document.getElementById("add-list-btn");
const listsContainer = document.getElementById("lists-container");
const todosContainer = document.getElementById("todos-container");
const currentListElement = document.getElementById("current-list");
const todoListSelect = document.getElementById("todo-list");
const addSubtaskBtn = document.getElementById("add-subtask-btn");
const subtasksContainer = document.getElementById("subtasks-container");
const confirmImportBtn = document.getElementById("confirm-import");
const importDataTextarea = document.getElementById("import-data");
const filterItems = document.querySelectorAll(".filter-item");

// Current state
let currentList = "all";
let currentFilter = "all";
let editingTodoId = null;

// Initialize the app
function initApp() {
    loadData();
    renderLists();
    renderTodos();
    populateListSelect();

    // Set up event listeners
    setupEventListeners();

    // Check for saved theme preference
    if (localStorage.getItem("theme") === "dark") {
        document.body.classList.add("dark-mode");
        themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    }
}

// Set up event listeners
function setupEventListeners() {
    themeToggle.addEventListener("click", toggleTheme);
    addTodoBtn.addEventListener("click", () => openTodoModal());
    addListBtn.addEventListener("click", () => openListModal());
    closeModalButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            todoModal.style.display = "none";
            listModal.style.display = "none";
            importModal.style.display = "none";
        });
    });
    todoForm.addEventListener("submit", saveTodo);
    listForm.addEventListener("submit", saveList);
    exportBtn.addEventListener("click", exportData);
    importBtn.addEventListener("click", () => (importModal.style.display = "flex"));
    confirmImportBtn.addEventListener("click", importData);
    clearBtn.addEventListener("click", clearData);
    addSubtaskBtn.addEventListener("click", addSubtaskField);

    filterItems.forEach((item) => {
        item.addEventListener("click", () => {
            const filter = item.getAttribute("data-filter");
            applyFilter(filter);
        });
    });

    window.addEventListener("click", (e) => {
        if (e.target === todoModal) todoModal.style.display = "none";
        if (e.target === listModal) listModal.style.display = "none";
        if (e.target === importModal) importModal.style.display = "none";
    });
}

// Theme Toggle
function toggleTheme() {
    document.body.classList.toggle("dark-mode");
    if (document.body.classList.contains("dark-mode")) {
        themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
        localStorage.setItem("theme", "dark");
    } else {
        themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
        localStorage.setItem("theme", "light");
    }
}

// Load data from localStorage
function loadData() {
    const savedData = localStorage.getItem("todoAppData");
    if (savedData) {
        appData = JSON.parse(savedData);
    }
}

// Save data to localStorage
function saveData() {
    localStorage.setItem("todoAppData", JSON.stringify(appData));
}

// Render lists in sidebar
function renderLists() {
    listsContainer.innerHTML = "";

    appData.lists.forEach((list) => {
        const listItem = document.createElement("div");
        listItem.className = `list-item ${currentList === list.id ? "active" : ""}`;
        listItem.setAttribute("data-id", list.id);

        const count = appData.todos.filter((todo) => todo.listId === list.id && !todo.completed).length;

        listItem.innerHTML = `
            <span><i class="fas fa-list"></i> ${list.name}</span>
            <div>
                <span class="list-count">${count}</span>
                <button class="delete-list-btn" data-id="${list.id}">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;

        listItem.addEventListener("click", (e) => {
            if (!e.target.closest(".delete-list-btn")) {
                selectList(list.id);
            }
        });

        const deleteBtn = listItem.querySelector(".delete-list-btn");
        deleteBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            deleteList(list.id);
        });

        listsContainer.appendChild(listItem);
    });
}

// Render todos
function renderTodos() {
    todosContainer.innerHTML = "";

    let filteredTodos = appData.todos;

    // Apply list filter
    if (currentList !== "all") {
        filteredTodos = filteredTodos.filter((todo) => todo.listId === currentList);
    }

    // Apply status filter
    if (currentFilter === "today") {
        const today = new Date().toDateString();
        filteredTodos = filteredTodos.filter((todo) => {
            if (!todo.dueDate) return false;
            return new Date(todo.dueDate).toDateString() === today && !todo.completed;
        });
    } else if (currentFilter === "upcoming") {
        const today = new Date();
        filteredTodos = filteredTodos.filter((todo) => {
            if (!todo.dueDate || todo.completed) return false;
            return new Date(todo.dueDate) > today;
        });
    } else if (currentFilter === "overdue") {
        const today = new Date();
        filteredTodos = filteredTodos.filter((todo) => {
            if (!todo.dueDate || todo.completed) return false;
            return new Date(todo.dueDate) < today;
        });
    } else if (currentFilter === "all") {
        // Show all non-completed todos, or all if viewing a specific list
        if (currentList === "all") {
            filteredTodos = filteredTodos.filter((todo) => !todo.completed);
        }
    }

    if (filteredTodos.length === 0) {
        todosContainer.innerHTML = "<p>No todos found. Add a new todo to get started!</p>";
        return;
    }

    filteredTodos.forEach((todo) => {
        const todoElement = document.createElement("div");
        todoElement.className = "todo-item";
        if (todo.completed) {
            todoElement.style.opacity = "0.6";
            todoElement.style.textDecoration = "line-through";
        }

        const dueDate = todo.dueDate ? new Date(todo.dueDate) : null;
        const now = new Date();
        let tag = "";

        if (dueDate) {
            if (dueDate < now && !todo.completed) {
                tag = '<span class="tag tag-overdue">Overdue</span>';
            } else if (dueDate.toDateString() === now.toDateString() && !todo.completed) {
                tag = '<span class="tag tag-today">Today</span>';
            } else if (dueDate > now && !todo.completed) {
                tag = '<span class="tag tag-upcoming">Upcoming</span>';
            }
        }

        const list = appData.lists.find((l) => l.id === todo.listId);

        todoElement.innerHTML = `
            <input type="checkbox" class="todo-checkbox" ${todo.completed ? "checked" : ""} data-id="${todo.id}">
            <div class="todo-content">
                <div class="todo-title">${todo.title}</div>
                <div class="todo-details">
                    <span><i class="fas fa-list"></i> ${list ? list.name : "todo"}</span>
                    ${
                        todo.dueDate
                            ? `<span><i class="fas fa-calendar"></i> ${formatDate(todo.dueDate)} ${
                                  todo.dueTime || ""
                              }</span>`
                            : ""
                    }
                    ${tag}
                </div>
                ${todo.notes ? `<div class="notes-container">${todo.notes}</div>` : ""}
                ${todo.subtasks && todo.subtasks.length > 0 ? renderSubtasks(todo) : ""}
            </div>
            <div class="todo-actions">
                <button class="todo-action-btn" data-id="${todo.id}"><i class="fas fa-edit"></i></button>
                <button class="todo-action-btn" data-id="${todo.id}"><i class="fas fa-trash"></i></button>
            </div>
        `;

        const checkbox = todoElement.querySelector(".todo-checkbox");
        checkbox.addEventListener("change", () => toggleTodoComplete(todo.id));

        const editBtn = todoElement.querySelector(".todo-action-btn:first-child");
        editBtn.addEventListener("click", () => openTodoModal(todo.id));

        const deleteBtn = todoElement.querySelector(".todo-action-btn:last-child");
        deleteBtn.addEventListener("click", () => deleteTodo(todo.id));

        // Add event listeners for subtask checkboxes
        if (todo.subtasks && todo.subtasks.length > 0) {
            todo.subtasks.forEach((subtask, index) => {
                const subtaskCheckbox = todoElement.querySelector(`.subtask-input[data-index="${index}"]`);
                if (subtaskCheckbox) {
                    subtaskCheckbox.addEventListener("change", () => toggleSubtask(todo.id, index));
                }
            });
        }

        todosContainer.appendChild(todoElement);
    });
}

// Render subtasks for a todo
function renderSubtasks(todo) {
    let subtasksHtml = '<div class="subtasks-container">';
    todo.subtasks.forEach((subtask, index) => {
        subtasksHtml += `
            <div class="subtask">
                <input type="checkbox" class="subtask-input" data-index="${index}" ${
            subtask.completed ? "checked" : ""
        }>
                <span>${subtask.title}</span>
            </div>
        `;
    });
    subtasksHtml += "</div>";
    return subtasksHtml;
}

// Populate list select in todo form
function populateListSelect() {
    todoListSelect.innerHTML = "";
    appData.lists.forEach((list) => {
        const option = document.createElement("option");
        option.value = list.id;
        option.textContent = list.name;
        todoListSelect.appendChild(option);
    });
}

// Select a list
function selectList(listId) {
    currentList = listId;
    currentFilter = "all";
    renderLists();

    const list = appData.lists.find((l) => l.id === listId);
    currentListElement.textContent = list ? list.name : "All Tasks";

    renderTodos();
}

// Apply a filter
function applyFilter(filter) {
    currentFilter = filter;
    currentList = "all";
    renderLists();

    let filterName = "All Tasks";
    if (filter === "today") filterName = "Today";
    else if (filter === "upcoming") filterName = "Upcoming";
    else if (filter === "overdue") filterName = "Overdue";

    currentListElement.textContent = filterName;
    renderTodos();
}

// Open todo modal for adding/editing
function openTodoModal(todoId = null) {
    editingTodoId = todoId;
    const modalTitle = document.getElementById("todo-modal-title");
    const todoIdInput = document.getElementById("todo-id");
    const todoTitleInput = document.getElementById("todo-title");
    const todoDueDateInput = document.getElementById("todo-due-date");
    const todoDueTimeInput = document.getElementById("todo-due-time");
    const todoRepeatSelect = document.getElementById("todo-repeat");
    const todoNotesInput = document.getElementById("todo-notes");

    // Clear subtasks container
    subtasksContainer.innerHTML = "";

    if (todoId) {
        // Editing existing todo
        modalTitle.textContent = "Edit Todo";
        const todo = appData.todos.find((t) => t.id === todoId);

        if (todo) {
            todoIdInput.value = todo.id;
            todoTitleInput.value = todo.title;
            todoListSelect.value = todo.listId;
            todoDueDateInput.value = todo.dueDate || "";
            todoDueTimeInput.value = todo.dueTime || "";
            todoRepeatSelect.value = todo.repeat || "never";
            todoNotesInput.value = todo.notes || "";

            // Add subtask fields
            if (todo.subtasks && todo.subtasks.length > 0) {
                todo.subtasks.forEach((subtask) => {
                    addSubtaskField(subtask.title, subtask.completed);
                });
            }
        }
    } else {
        // Adding new todo
        modalTitle.textContent = "Add New Todo";
        todoIdInput.value = "";
        todoForm.reset();
    }

    todoModal.style.display = "flex";
}

// Open list modal for adding/editing
function openListModal(listId = null) {
    const modalTitle = document.getElementById("list-modal-title");
    const listIdInput = document.getElementById("list-id");
    const listNameInput = document.getElementById("list-name");

    if (listId) {
        // Editing existing list
        modalTitle.textContent = "Edit List";
        const list = appData.lists.find((l) => l.id === listId);

        if (list) {
            listIdInput.value = list.id;
            listNameInput.value = list.name;
        }
    } else {
        // Adding new list
        modalTitle.textContent = "Add New List";
        listIdInput.value = "";
        listForm.reset();
    }

    listModal.style.display = "flex";
}

// Save todo
function saveTodo(e) {
    e.preventDefault();

    const todoId = document.getElementById("todo-id").value;
    const title = document.getElementById("todo-title").value;
    const listId = document.getElementById("todo-list").value;
    const dueDate = document.getElementById("todo-due-date").value;
    const dueTime = document.getElementById("todo-due-time").value;
    const repeat = document.getElementById("todo-repeat").value;
    const notes = document.getElementById("todo-notes").value;

    // Get subtasks
    const subtaskInputs = subtasksContainer.querySelectorAll(".subtask-input");
    const subtasks = [];

    subtaskInputs.forEach((input) => {
        if (input.value.trim()) {
            subtasks.push({
                title: input.value.trim(),
                completed: input.checked,
            });
        }
    });

    if (todoId) {
        // Update existing todo
        const index = appData.todos.findIndex((t) => t.id === todoId);
        if (index !== -1) {
            appData.todos[index] = {
                ...appData.todos[index],
                title,
                listId,
                dueDate,
                dueTime,
                repeat,
                notes,
                subtasks,
            };
        }
    } else {
        // Add new todo
        const newTodo = {
            id: Date.now().toString(),
            title,
            listId,
            dueDate,
            dueTime,
            repeat,
            notes,
            subtasks,
            completed: false,
            createdAt: new Date().toISOString(),
        };

        appData.todos.push(newTodo);
    }

    saveData();
    renderLists();
    renderTodos();
    todoModal.style.display = "none";
}

// Save list
function saveList(e) {
    e.preventDefault();

    const listId = document.getElementById("list-id").value;
    const name = document.getElementById("list-name").value;

    if (listId) {
        // Update existing list
        const index = appData.lists.findIndex((l) => l.id === listId);
        if (index !== -1) {
            appData.lists[index].name = name;
        }
    } else {
        // Add new list
        const newList = {
            id: Date.now().toString(),
            name,
        };

        appData.lists.push(newList);
    }

    saveData();
    renderLists();
    populateListSelect();
    listModal.style.display = "none";
}

// Toggle todo completion status
function toggleTodoComplete(todoId) {
    const index = appData.todos.findIndex((t) => t.id === todoId);
    if (index !== -1) {
        appData.todos[index].completed = !appData.todos[index].completed;
        saveData();
        renderLists();
        renderTodos();
    }
}

// Toggle subtask completion status
function toggleSubtask(todoId, subtaskIndex) {
    const todoIndex = appData.todos.findIndex((t) => t.id === todoId);
    if (todoIndex !== -1 && appData.todos[todoIndex].subtasks) {
        appData.todos[todoIndex].subtasks[subtaskIndex].completed =
            !appData.todos[todoIndex].subtasks[subtaskIndex].completed;
        saveData();
        renderTodos();
    }
}

// Delete todo
function deleteTodo(todoId) {
    if (confirm("Are you sure you want to delete this todo?")) {
        appData.todos = appData.todos.filter((t) => t.id !== todoId);
        saveData();
        renderLists();
        renderTodos();
    }
}

// Delete list
function deleteList(listId) {
    // Check if there are todos in this list
    const todosInList = appData.todos.filter((t) => t.listId === listId);

    if (todosInList.length > 0) {
        if (
            !confirm(
                `This list contains ${todosInList.length} todo(s). Deleting the list will also delete these todos. Are you sure?`
            )
        ) {
            return;
        }
    }

    // Delete the list and its todos
    appData.lists = appData.lists.filter((l) => l.id !== listId);
    appData.todos = appData.todos.filter((t) => t.listId !== listId);

    if (currentList === listId) {
        currentList = "all";
        currentListElement.textContent = "All Tasks";
    }

    saveData();
    renderLists();
    renderTodos();
    populateListSelect();
}

// Add subtask field
function addSubtaskField(title = "", completed = false) {
    const subtaskDiv = document.createElement("div");
    subtaskDiv.className = "subtask";
    subtaskDiv.innerHTML = `
        <input type="checkbox" class="subtask-checkbox" ${completed ? "checked" : ""}>
        <input type="text" class="form-control subtask-input" placeholder="Subtask" value="${title}">
        <button type="button" class="btn btn-danger" style="margin-left: 10px;">
            <i class="fas fa-trash"></i>
        </button>
    `;

    const deleteBtn = subtaskDiv.querySelector("button");
    deleteBtn.addEventListener("click", () => {
        subtaskDiv.remove();
    });

    subtasksContainer.appendChild(subtaskDiv);
}

// Export data
function exportData() {
    const dataStr = JSON.stringify(appData, null, 2);
    const dataUri = "data:application/json;charset=utf-8," + encodeURIComponent(dataStr);

    const exportFileDefaultName = "todo-data.json";

    const linkElement = document.createElement("a");
    linkElement.setAttribute("href", dataUri);
    linkElement.setAttribute("download", exportFileDefaultName);
    linkElement.click();
}

// Import data
function importData() {
    const data = importDataTextarea.value.trim();

    if (!data) {
        alert("Please paste JSON data to import");
        return;
    }

    try {
        const parsedData = JSON.parse(data);

        // Validate the data structure
        if (!parsedData.lists || !parsedData.todos) {
            throw new Error("Invalid data format");
        }

        if (confirm("Importing data will replace your current todos and lists. Are you sure?")) {
            appData = parsedData;
            saveData();
            renderLists();
            renderTodos();
            populateListSelect();
            importModal.style.display = "none";
            importDataTextarea.value = "";
            alert("Data imported successfully!");
        }
    } catch (error) {
        alert("Error parsing JSON: " + error.message);
    }
}

// Clear data
function clearData() {
    if (confirm("Are you sure you want to clear all data? This action cannot be undone.")) {
        appData = {
            lists: [
                { id: "todo", name: "todo" },
                { id: "shopping", name: "Shopping" },
                { id: "work", name: "Work" },
                { id: "personal", name: "Personal" },
            ],
            todos: [],
            nextId: 1,
        };

        saveData();
        renderLists();
        renderTodos();
        populateListSelect();
        alert("All data has been cleared!");
    }
}

// Format date for display
function formatDate(dateString) {
    const options = { year: "numeric", month: "short", day: "numeric" };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

// Initialize the app when the DOM is loaded
document.addEventListener("DOMContentLoaded", initApp);
