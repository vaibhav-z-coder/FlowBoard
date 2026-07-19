const STORAGE_KEY = "flowboard-premium-v1";

    const avatarMap = {
      "Vaibhav Singh": { initials: "VS", className: "avatar-purple" },
      "Aarav Rao": { initials: "AR", className: "avatar-blue" },
      "Meera Shah": { initials: "MS", className: "avatar-green" },
      "Rohan Kumar": { initials: "RK", className: "avatar-orange" }
    };

    const statusNames  = {
      backlog: "Backlog",
      todo: "To Do",
      progress: "In Progress",
      review: "Review",
      done: "Done"
    };
const defaultColumnNames = { ...statusNames };
    const initialTasks = [
      {
        id: 101,
        title: "Research competitor onboarding",
        description: "Review leading SaaS onboarding experiences and collect actionable patterns.",
        status: "backlog",
        priority: "medium",
        assignee: "Aarav Rao",
        dueDate: offsetDate(8),
        tags: ["Research", "UX"],
        progress: 18,
        comments: 3,
        attachments: 2
      },
      {
        id: 102,
        title: "Define analytics event map",
        description: "Document the key product events required for the new dashboard funnel.",
        status: "backlog",
        priority: "low",
        assignee: "Vaibhav Singh",
        dueDate: offsetDate(12),
        tags: ["Analytics"],
        progress: 10,
        comments: 1,
        attachments: 1
      },
      {
        id: 103,
        title: "Create design system tokens",
        description: "Finalize spacing, typography, colors and elevation tokens for consistency.",
        status: "todo",
        priority: "high",
        assignee: "Aarav Rao",
        dueDate: offsetDate(3),
        tags: ["Design", "System"],
        progress: 34,
        comments: 7,
        attachments: 4
      },
      {
        id: 104,
        title: "Build responsive navigation",
        description: "Implement desktop and mobile navigation with accessible interactions.",
        status: "todo",
        priority: "medium",
        assignee: "Meera Shah",
        dueDate: offsetDate(6),
        tags: ["Frontend", "Responsive"],
        progress: 25,
        comments: 4,
        attachments: 1
      },
      {
        id: 105,
        title: "Dashboard card components",
        description: "Create reusable metric cards with loading and empty states.",
        status: "progress",
        priority: "high",
        assignee: "Vaibhav Singh",
        dueDate: offsetDate(1),
        tags: ["Frontend", "Components"],
        progress: 68,
        comments: 9,
        attachments: 3
      },
      {
        id: 106,
        title: "Optimize image delivery",
        description: "Compress large assets and introduce responsive image rendering.",
        status: "progress",
        priority: "medium",
        assignee: "Meera Shah",
        dueDate: offsetDate(-1),
        tags: ["Performance"],
        progress: 52,
        comments: 5,
        attachments: 2
      },
      {
        id: 107,
        title: "Accessibility audit",
        description: "Check keyboard navigation, labels, focus order and contrast levels.",
        status: "review",
        priority: "high",
        assignee: "Rohan Kumar",
        dueDate: offsetDate(2),
        tags: ["QA", "A11y"],
        progress: 86,
        comments: 6,
        attachments: 2
      },
      {
        id: 108,
        title: "Hero section redesign",
        description: "Approved responsive hero layout with simplified hierarchy and CTA.",
        status: "done",
        priority: "medium",
        assignee: "Aarav Rao",
        dueDate: offsetDate(-2),
        tags: ["Design", "Landing"],
        progress: 100,
        comments: 11,
        attachments: 5
      }
    ];

    const initialActivities = [
      { name: "Vaibhav Singh", action: "moved Dashboard card components to In Progress", time: "12 min ago" },
      { name: "Rohan Kumar", action: "started reviewing Accessibility audit", time: "32 min ago" },
      { name: "Meera Shah", action: "updated the deadline for Optimize image delivery", time: "1 hr ago" },
      { name: "Aarav Rao", action: "completed Hero section redesign", time: "2 hrs ago" }
    ];

    let state = loadState();
    let draggedTaskId = null;
    let highPriorityOnly = false;
    let editingTaskId = null;

    const board = document.getElementById("board");
    const searchInput = document.getElementById("taskSearch");
    const modal = document.getElementById("taskModal");
    const taskForm = document.getElementById("taskForm");
    const formError = document.getElementById("formError");
    const activityList = document.getElementById("activityList");
    const toast = document.getElementById("toast");

    function offsetDate(days) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() + days);
      return date.toISOString().slice(0, 10);
    }

  function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (
      saved &&
      Array.isArray(saved.tasks) &&
      Array.isArray(saved.activities)
    ) {
      return {
        tasks: saved.tasks,
        activities: saved.activities,
        columnNames: {
          ...defaultColumnNames,
          ...(saved.columnNames || {})
        }
      };
    }
  } catch (error) {
    console.warn("Saved board could not be loaded.", error);
  }

  return {
    tasks: initialTasks,
    activities: initialActivities,
    columnNames: { ...defaultColumnNames }
  };
}

    function saveState() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }

    function escapeHTML(value) {
      return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
    }

    function getDueState(dateString) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const due = new Date(dateString + "T00:00:00");
      const difference = Math.ceil((due - today) / 86400000);
      if (difference < 0) return { className: "overdue", label: "Overdue" };
      if (difference <= 3) return { className: "soon", label: difference === 0 ? "Due today" : `Due in ${difference}d` };
      return { className: "safe", label: due.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) };
    }

    function taskCardTemplate(task) {
      const avatar = avatarMap[task.assignee] || { initials: "NA", className: "avatar-pink" };
      const due = getDueState(task.dueDate);
      const tags = (task.tags || []).map(tag => `<span class="tag">${escapeHTML(tag)}</span>`).join("");

      return `
        <article class="task-card" draggable="true" data-task-id="${task.id}" tabindex="0" aria-label="${escapeHTML(task.title)}">
          <div class="task-top">
            <span class="priority ${task.priority}">${escapeHTML(task.priority)}</span>
            <span class="task-id">FB-${task.id}</span>
          </div>
          <h3>${escapeHTML(task.title)}</h3>
          <p>${escapeHTML(task.description || "No description added yet.")}</p>
          ${tags ? `<div class="tag-row">${tags}</div>` : ""}
          <div class="progress-block">
            <div class="progress-meta"><span>Progress</span><span>${task.progress || 0}%</span></div>
            <div class="progress-track"><div class="progress-bar" style="width:${task.progress || 0}%"></div></div>
          </div>
          <div class="task-footer">
            <div class="avatar ${avatar.className}" title="${escapeHTML(task.assignee)}">${avatar.initials}</div>
            <div class="card-stats">
              <span class="due-date ${due.className}">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>
                ${due.label}
              </span>
              <span class="card-stat">◌ ${task.comments || 0}</span>
              <span class="card-stat">⌁ ${task.attachments || 0}</span>
            </div>
          </div>
        </article>`;
    }

    function renderBoard() {
      const query = searchInput.value.trim().toLowerCase();
      const visibleTasks = state.tasks.filter(task => {
        const searchText = [task.title, task.description, task.assignee, ...(task.tags || [])].join(" ").toLowerCase();
        return searchText.includes(query) && (!highPriorityOnly || task.priority === "high");
      });

     document.querySelectorAll(".column").forEach(column => {
  const status = column.dataset.status;
  const titleElement = column.querySelector(".column-title");

  if (titleElement) {
    titleElement.textContent =
      state.columnNames?.[status] || statusNames[status];
  }

  const tasks = visibleTasks.filter(task => task.status === status);
        const taskList = column.querySelector(".task-list");
        taskList.innerHTML = tasks.length
          ? tasks.map(taskCardTemplate).join("")
          : '<div class="empty-state">No matching tasks here</div>';
        column.querySelector(".task-count").textContent = tasks.length;
      });

      bindTaskDragEvents();
      updateSummary();
    }

    function renderActivities() {
      activityList.innerHTML = state.activities.slice(0, 8).map(activity => {
        const avatar = avatarMap[activity.name] || { initials: "FB", className: "avatar-pink" };
        return `
          <article class="activity-item">
            <div class="avatar ${avatar.className}">${avatar.initials}</div>
            <div class="activity-copy">
              <p><strong>${escapeHTML(activity.name)}</strong> ${escapeHTML(activity.action)}</p>
              <time>${escapeHTML(activity.time)}</time>
            </div>
          </article>`;
      }).join("");
    }

    function updateSummary() {
      document.getElementById("totalTasks").textContent = state.tasks.length;
      document.getElementById("doneTasks").textContent = state.tasks.filter(task => task.status === "done").length;
      document.getElementById("highTasks").textContent = state.tasks.filter(task => task.priority === "high").length;
      document.getElementById("overdueTasks").textContent = state.tasks.filter(task => getDueState(task.dueDate).className === "overdue" && task.status !== "done").length;
    }

    function bindTaskDragEvents() {
      document.querySelectorAll(".task-card").forEach(card => {
        card.addEventListener("click", event => {
          if (card.classList.contains("dragging")) return;
          const taskId = String(card.dataset.taskId);
          openEditModal(taskId);
        });

        card.addEventListener("keydown", event => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openEditModal(String(card.dataset.taskId));
          }
        });

        card.addEventListener("dragstart", () => {
          draggedTaskId = Number(card.dataset.taskId);
          card.classList.add("dragging");
        });

        card.addEventListener("dragend", () => {
          card.classList.remove("dragging");
          draggedTaskId = null;
          document.querySelectorAll(".column").forEach(column => column.classList.remove("drag-over"));
        });
      });
    }

    document.querySelectorAll(".column").forEach(column => {
      column.addEventListener("dragover", event => {
        event.preventDefault();
        column.classList.add("drag-over");
      });

      column.addEventListener("dragleave", event => {
        if (!column.contains(event.relatedTarget)) column.classList.remove("drag-over");
      });

      column.addEventListener("drop", event => {
        event.preventDefault();
        column.classList.remove("drag-over");
        const task = state.tasks.find(item => item.id === draggedTaskId);
        if (!task || task.status === column.dataset.status) return;

        const previousStatus = task.status;
        task.status = column.dataset.status;
        task.progress = task.status === "done" ? 100 : Math.min(task.progress || 0, 92);
        addActivity("Vaibhav Singh", `moved ${task.title} from ${statusNames[previousStatus]} to ${statusNames[task.status]}`);
        saveState();
        renderBoard();
        renderActivities();
        showToast(`Task moved to ${statusNames[task.status]}`);
      });
    });

    function openModal(status = "todo") {
      editingTaskId = null;
      taskForm.reset();
      document.getElementById("taskStatus").value = status;
      document.getElementById("taskPriority").value = "medium";
      document.getElementById("taskDueDate").min = offsetDate(0);
      document.getElementById("taskDueDate").value = offsetDate(3);
      formError.classList.remove("show");
      updateModalMode(false);
      modal.classList.add("open");
      setTimeout(() => document.getElementById("taskTitle").focus(), 50);
    }

    function openEditModal(taskId) {
      const task = state.tasks.find(item => String(item.id) === String(taskId));
      if (!task) return;

      editingTaskId = String(task.id);
      taskForm.reset();
      document.getElementById("taskTitle").value = task.title || "";
      document.getElementById("taskDescription").value = task.description || "";
      document.getElementById("taskStatus").value = task.status;
      document.getElementById("taskPriority").value = task.priority;
      document.getElementById("taskAssignee").value = task.assignee;
      document.getElementById("taskDueDate").min = offsetDate(0);
      document.getElementById("taskDueDate").value = task.dueDate;
      formError.classList.remove("show");
      updateModalMode(true);
      modal.classList.add("open");
      setTimeout(() => document.getElementById("taskTitle").focus(), 50);
    }

    function updateModalMode(isEditing) {
      const modalTitle = modal.querySelector("h2");
      const submitButton = taskForm.querySelector('button[type="submit"]');
      let deleteButton = document.getElementById("deleteTask");

      if (modalTitle) modalTitle.textContent = isEditing ? "Edit Task" : "Create New Task";
      if (submitButton) submitButton.textContent = isEditing ? "Save Changes" : "Create Task";

      if (!deleteButton) {
        deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.id = "deleteTask";
        deleteButton.className = "btn danger-btn";
        deleteButton.textContent = "Delete Task";
        deleteButton.style.display = "none";
        deleteButton.addEventListener("click", deleteCurrentTask);

        const cancelButton = document.getElementById("cancelTask");
        if (cancelButton?.parentElement) {
          cancelButton.parentElement.insertBefore(deleteButton, cancelButton);
        } else {
          taskForm.appendChild(deleteButton);
        }
      }

      deleteButton.style.display = isEditing ? "inline-flex" : "none";
    }

    function deleteCurrentTask() {
      if (!editingTaskId) return;
      const task = state.tasks.find(item => String(item.id) === editingTaskId);
      if (!task) return;

      const confirmed = window.confirm(`Delete "${task.title}"? This action cannot be undone.`);
      if (!confirmed) return;

      state.tasks = state.tasks.filter(item => String(item.id) !== editingTaskId);
      addActivity("Vaibhav Singh", `deleted ${task.title}`);
      saveState();
      renderBoard();
      renderActivities();
      closeModal();
      showToast("Task deleted successfully");
    }

    function closeModal() {
      editingTaskId = null;
      modal.classList.remove("open");
      formError.classList.remove("show");
    }

    function addActivity(name, action) {
      state.activities.unshift({ name, action, time: "Just now" });
    }

    function showToast(message) {
      toast.textContent = message;
      toast.classList.add("show");
      clearTimeout(showToast.timer);
      showToast.timer = setTimeout(() => toast.classList.remove("show"), 2400);
    }

    document.getElementById("openTaskModal").addEventListener("click", () => openModal("todo"));
    document.getElementById("closeTaskModal").addEventListener("click", closeModal);
    document.getElementById("cancelTask").addEventListener("click", closeModal);
    updateModalMode(false);

    document.querySelectorAll("[data-add-status]").forEach(button => {
      button.addEventListener("click", () => openModal(button.dataset.addStatus));
    });

    modal.addEventListener("click", event => {
      if (event.target === modal) closeModal();
    });

    document.addEventListener("keydown", event => {
      if (event.key === "Escape") closeModal();
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInput.focus();
      }
    });

    taskForm.addEventListener("submit", event => {
      event.preventDefault();
      const formData = new FormData(taskForm);
      const title = formData.get("title").trim();
      const dueDate = formData.get("dueDate");

      if (!title) {
        formError.textContent = "Task title cannot be empty.";
        formError.classList.add("show");
        return;
      }

      if (!dueDate || dueDate < offsetDate(0)) {
        formError.textContent = "Due date cannot be in the past.";
        formError.classList.add("show");
        return;
      }

      const taskData = {
        title,
        description: formData.get("description").trim(),
        status: formData.get("status"),
        priority: formData.get("priority"),
        assignee: formData.get("assignee"),
        dueDate
      };

      if (editingTaskId) {
        const task = state.tasks.find(item => String(item.id) === editingTaskId);
        if (!task) return;

        const previousStatus = task.status;
        Object.assign(task, taskData);
        task.progress = task.status === "done" ? 100 : Math.min(task.progress || 0, 92);

        const statusChange = previousStatus !== task.status
          ? ` and moved it to ${statusNames[task.status]}`
          : "";
        addActivity("Vaibhav Singh", `updated ${task.title}${statusChange}`);
        saveState();
        renderBoard();
        renderActivities();
        closeModal();
        showToast("Task updated successfully");
        return;
      }

      const newTask = {
        id: Date.now().toString().slice(-6),
        ...taskData,
        tags: ["New"],
        progress: taskData.status === "done" ? 100 : 0,
        comments: 0,
        attachments: 0
      };

      state.tasks.push(newTask);
      addActivity("Vaibhav Singh", `created ${newTask.title} in ${statusNames[newTask.status]}`);
      saveState();
      renderBoard();
      renderActivities();
      closeModal();
      showToast("Task created successfully");
    });

    searchInput.addEventListener("input", renderBoard);

    document.getElementById("filterHigh").addEventListener("click", () => {
      highPriorityOnly = true;
      renderBoard();
      showToast("Showing high-priority tasks");
    });

    document.getElementById("clearFilter").addEventListener("click", () => {
      highPriorityOnly = false;
      searchInput.value = "";
      renderBoard();
      showToast("Filters cleared");
    });

    function closeAllColumnMenus() {
  document.querySelectorAll(".column-action-menu.open").forEach(menu => {
    menu.classList.remove("open");
  });

  document
    .querySelectorAll('.column-menu-btn[aria-expanded="true"]')
    .forEach(button => {
      button.setAttribute("aria-expanded", "false");
    });
}

function bindColumnMenus() {
  document.querySelectorAll(".column").forEach(column => {
    const menuButton = column.querySelector(".column-menu-btn");
    const menu = column.querySelector(".column-action-menu");
    const renameButton = column.querySelector(".rename-column-action");
    const clearButton = column.querySelector(".clear-column-action");
    const titleElement = column.querySelector(".column-title");

    if (!menuButton || !menu) return;

    menuButton.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();

      const shouldOpen = !menu.classList.contains("open");

      closeAllColumnMenus();

      if (shouldOpen) {
        menu.classList.add("open");
        menuButton.setAttribute("aria-expanded", "true");
      }
    });

    menu.addEventListener("click", event => {
      event.stopPropagation();
    });

    renameButton?.addEventListener("click", () => {
      closeAllColumnMenus();

      const currentName = titleElement?.textContent.trim() || "Section";
      const nextName = window.prompt("Rename section", currentName);

      if (!nextName || !nextName.trim() || !titleElement) return;

      const status = column.dataset.status;
      const renamedSection = nextName.trim();

      titleElement.textContent = renamedSection;
      state.columnNames = {
        ...defaultColumnNames,
        ...(state.columnNames || {}),
        [status]: renamedSection
      };

      saveState();
      showToast("Section renamed successfully");
    });

    clearButton?.addEventListener("click", () => {
      closeAllColumnMenus();

      const status = column.dataset.status;

      const sectionTasks = state.tasks.filter(task => {
        return task.status === status;
      });

      if (!sectionTasks.length) {
        showToast("This section is already empty");
        return;
      }

      const sectionName =
        titleElement?.textContent.trim() || "section";

      const confirmed = window.confirm(
        `Delete all ${sectionTasks.length} tasks from "${sectionName}"?`
      );

      if (!confirmed) return;

      state.tasks = state.tasks.filter(task => {
        return task.status !== status;
      });

      addActivity(
        "Vaibhav Singh",
        `cleared all tasks from ${sectionName}`
      );

      saveState();
      renderBoard();
      renderActivities();
      showToast("Section cleared successfully");
    });
  });
}

document.addEventListener("click", closeAllColumnMenus);

bindColumnMenus();
    renderBoard();
    renderActivities();
