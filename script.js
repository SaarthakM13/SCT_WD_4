document.addEventListener('DOMContentLoaded', () => {

  /* ==========================================================================
     1. State variables
     ========================================================================== */
  let lists = ['All Tasks', 'Work', 'Personal', 'Shopping'];
  let currentList = 'All Tasks';
  let tasks = [];
  
  let currentFilter = 'all'; // 'all', 'active', 'completed'
  let currentSort = 'created'; // 'created', 'due', 'alphabetical'
  
  // Audio state
  let isAudioEnabled = false;
  let audioCtx = null;

  /* ==========================================================================
     2. DOM Elements
     ========================================================================== */
  const categoryNavList = document.getElementById('category-nav-list');
  const addListForm = document.getElementById('add-list-form');
  const newListInput = document.getElementById('new-list-input');
  
  const soundToggle = document.getElementById('sound-toggle');
  const soundOnSvg = soundToggle.querySelector('.sound-on-svg');
  const soundOffSvg = soundToggle.querySelector('.sound-off-svg');
  
  const activeListHeading = document.getElementById('active-list-name-heading');
  const currentDateEl = document.getElementById('current-date-el');
  
  const progressPercent = document.getElementById('list-progress-percent');
  const progressFill = document.getElementById('list-progress-fill');
  
  const taskCreationForm = document.getElementById('task-creation-form');
  const taskNameInput = document.getElementById('task-name-input');
  const taskCategorySelect = document.getElementById('task-category-select');
  const taskDateInput = document.getElementById('task-date-input');
  const taskTimeInput = document.getElementById('task-time-input');
  
  const filterTabs = document.querySelectorAll('.filter-tab');
  const sortSelect = document.getElementById('sort-tasks-select');
  const tasksListContainer = document.getElementById('tasks-list-container');

  /* ==========================================================================
     3. Date display
     ========================================================================== */
  const updateDateDisplay = () => {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const today = new Date();
    currentDateEl.innerText = today.toLocaleDateString('en-US', options);
  };
  updateDateDisplay();

  /* ==========================================================================
     4. Web Audio Synthesizer Cues
     ========================================================================== */
  const initAudio = () => {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
  };

  const playTone = (freq, type = 'sine', duration = 0.08, delay = 0, volume = 0.08) => {
    if (!isAudioEnabled) return;
    try {
      initAudio();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      
      setTimeout(() => {
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        
        gainNode.gain.setValueAtTime(volume, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
        
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
      }, delay * 1000);
    } catch (e) {
      // Audio fails silently
    }
  };

  // Sound cue triggers
  const playAddTaskSound = () => {
    playTone(880, 'triangle', 0.05); // High D5 ping
  };

  const playCompleteTaskSound = () => {
    // Pleasant rising chime: C5 -> E5
    playTone(523.25, 'sine', 0.1, 0);
    playTone(659.25, 'sine', 0.15, 0.05);
  };

  const playDeleteTaskSound = () => {
    // Descending warning sweep
    playTone(329.63, 'sawtooth', 0.1, 0, 0.04);
    playTone(220.00, 'sawtooth', 0.15, 0.06, 0.04);
  };

  const playEditSaveSound = () => {
    playTone(659.25, 'sine', 0.08);
  };

  soundToggle.addEventListener('click', () => {
    isAudioEnabled = !isAudioEnabled;
    if (isAudioEnabled) {
      soundOnSvg.style.display = 'block';
      soundOffSvg.style.display = 'none';
      initAudio();
      playTone(1000, 'sine', 0.05);
    } else {
      soundOnSvg.style.display = 'none';
      soundOffSvg.style.display = 'block';
    }
  });

  /* ==========================================================================
     5. LocalStorage Synchronization
     ========================================================================== */
  const loadData = () => {
    const cachedLists = localStorage.getItem('focusflow-lists');
    const cachedTasks = localStorage.getItem('focusflow-tasks');
    
    if (cachedLists) {
      lists = JSON.parse(cachedLists);
    } else {
      saveLists();
    }
    
    if (cachedTasks) {
      tasks = JSON.parse(cachedTasks);
    } else {
      // Seed default initial tasks
      tasks = [
        {
          id: 'seed-task-1',
          name: 'Create a responsive web portfolio mockup',
          list: 'Work',
          dueDate: new Date().toISOString().split('T')[0], // Today
          dueTime: '18:00',
          completed: false,
          createdTime: Date.now() - 3600000
        },
        {
          id: 'seed-task-2',
          name: 'Organize grocery list items',
          list: 'Shopping',
          dueDate: '',
          dueTime: '',
          completed: true,
          createdTime: Date.now() - 7200000
        }
      ];
      saveTasks();
    }
  };

  const saveLists = () => {
    localStorage.setItem('focusflow-lists', JSON.stringify(lists));
  };

  const saveTasks = () => {
    localStorage.setItem('focusflow-tasks', JSON.stringify(tasks));
  };

  /* ==========================================================================
     6. Rendering Functions
     ========================================================================== */
  
  // Render Sidebar
  const renderSidebar = () => {
    categoryNavList.innerHTML = '';
    
    lists.forEach(list => {
      const isAllTasks = list === 'All Tasks';
      
      // Calculate active task count
      const activeCount = tasks.filter(task => {
        if (task.completed) return false;
        if (isAllTasks) return true;
        return task.list === list;
      }).length;
      
      const li = document.createElement('li');
      li.innerHTML = `
        <button class="nav-item-btn ${list === currentList ? 'active' : ''}" data-list="${list}">
          <span>${list}</span>
          <span class="nav-badge-count">${activeCount}</span>
        </button>
      `;
      
      categoryNavList.appendChild(li);
    });
    
    // Register clicks on list items
    const listButtons = categoryNavList.querySelectorAll('.nav-item-btn');
    listButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const clickedList = e.currentTarget.getAttribute('data-list');
        currentList = clickedList;
        activeListHeading.innerText = clickedList;
        
        playTone(600, 'sine', 0.03);
        
        renderSidebar();
        renderTasks();
      });
    });
  };

  // Render form dropdown select matching categories
  const renderFormDropdowns = () => {
    // Categories should exclude 'All Tasks'
    const availableCategories = lists.filter(l => l !== 'All Tasks');
    
    // Update task form selector
    taskCategorySelect.innerHTML = '';
    availableCategories.forEach(cat => {
      const option = document.createElement('option');
      option.value = cat;
      option.innerText = cat;
      taskCategorySelect.appendChild(option);
    });
  };

  // Check if task is overdue
  const checkIsOverdue = (task) => {
    if (task.completed || !task.dueDate) return false;
    
    const timeStr = task.dueTime ? task.dueTime : '23:59';
    const dueDateTime = new Date(`${task.dueDate}T${timeStr}`);
    return dueDateTime < new Date();
  };

  // Render main tasks feed
  const renderTasks = () => {
    tasksListContainer.innerHTML = '';
    
    // Filter tasks belonging to active category
    let listTasks = tasks.filter(task => {
      if (currentList === 'All Tasks') return true;
      return task.list === currentList;
    });

    // Update progress meter calculations
    const totalCount = listTasks.length;
    const completedCount = listTasks.filter(t => t.completed).length;
    const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
    
    progressPercent.innerText = `${percent}%`;
    progressFill.style.width = `${percent}%`;

    // Filter by tab (All, Active, Completed)
    listTasks = listTasks.filter(task => {
      if (currentFilter === 'all') return true;
      if (currentFilter === 'active') return !task.completed;
      return task.completed;
    });

    // Sort tasks
    listTasks.sort((a, b) => {
      if (currentSort === 'created') {
        return b.createdTime - a.createdTime; // newest first
      } else if (currentSort === 'due') {
        // Tasks without due date go to the end
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        
        const dueA = new Date(`${a.dueDate}T${a.dueTime ? a.dueTime : '00:00'}`);
        const dueB = new Date(`${b.dueDate}T${b.dueTime ? b.dueTime : '00:00'}`);
        return dueA - dueB; // earliest first
      } else {
        return a.name.localeCompare(b.name); // alphabetical
      }
    });

    if (listTasks.length === 0) {
      tasksListContainer.innerHTML = `
        <div class="empty-state-notice" style="text-align: center; padding: 40px; color: var(--text-muted); font-size: 0.9rem;">
          No tasks found in this view.
        </div>
      `;
      return;
    }

    listTasks.forEach(task => {
      const isOverdue = checkIsOverdue(task);
      const row = document.createElement('div');
      row.className = `task-row ${task.completed ? 'completed' : ''}`;
      row.setAttribute('data-id', task.id);
      
      // Format display date
      let dateText = '';
      if (task.dueDate) {
        const parts = task.dueDate.split('-');
        // Display month and day: e.g. Jun 12
        const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
        const formattedDate = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        dateText = task.dueTime ? `${formattedDate} at ${task.dueTime}` : formattedDate;
      }

      row.innerHTML = `
        <div class="task-content-wrapper">
          <div class="task-left-block">
            <label class="custom-checkbox-container">
              <input type="checkbox" class="task-checkbox-input" ${task.completed ? 'checked' : ''}>
              <span class="checkmark"></span>
            </label>
            <div class="task-details">
              <span class="task-title-text">${escapeHtml(task.name)}</span>
              <div class="task-badges">
                <span class="badge-tag badge-list">${task.list}</span>
                ${task.dueDate ? `<span class="badge-tag badge-due ${isOverdue ? 'overdue' : ''}">Due ${dateText}</span>` : ''}
              </div>
            </div>
          </div>
          
          <div class="task-actions">
            <button class="action-btn btn-edit" aria-label="Edit task" title="Edit Task">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4z"/>
              </svg>
            </button>
            <button class="action-btn btn-delete" aria-label="Delete task" title="Delete Task">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              </svg>
            </button>
          </div>
        </div>
        
        <!-- Inline Editing panel, hidden by default -->
        <div class="inline-edit-panel" style="display: none;">
          <div class="edit-input-row">
            <input type="text" class="edit-task-name-input" value="${escapeHtml(task.name)}" required>
          </div>
          <div class="edit-meta-row">
            <div class="edit-control">
              <label>List</label>
              <select class="edit-task-category-select">
                <!-- Injected dynamically -->
              </select>
            </div>
            <div class="edit-control">
              <label>Due Date</label>
              <input type="date" class="edit-task-date-input" value="${task.dueDate}">
            </div>
            <div class="edit-control">
              <label>Due Time</label>
              <input type="time" class="edit-task-time-input" value="${task.dueTime}">
            </div>
            <div class="edit-actions">
              <button class="btn btn-secondary btn-sm btn-edit-cancel">Cancel</button>
              <button class="btn btn-primary btn-sm btn-edit-save">Save</button>
            </div>
          </div>
        </div>
      `;

      tasksListContainer.appendChild(row);
      
      /* Register Row Clicks events */
      const checkbox = row.querySelector('.task-checkbox-input');
      checkbox.addEventListener('change', () => {
        task.completed = checkbox.checked;
        saveTasks();
        
        if (task.completed) {
          row.classList.add('completed');
          playCompleteTaskSound();
        } else {
          row.classList.remove('completed');
          playTone(500, 'sine', 0.05);
        }
        
        // Re-render task view and list counters
        renderSidebar();
        renderTasks();
      });

      // Delete Button click
      row.querySelector('.btn-delete').addEventListener('click', () => {
        tasks = tasks.filter(t => t.id !== task.id);
        saveTasks();
        playDeleteTaskSound();
        
        renderSidebar();
        renderTasks();
      });

      // Inline Edit Open toggling
      const editPanel = row.querySelector('.inline-edit-panel');
      const contentWrapper = row.querySelector('.task-content-wrapper');
      
      row.querySelector('.btn-edit').addEventListener('click', () => {
        if (editPanel.style.display === 'none') {
          // Close other open edit panels first
          tasksListContainer.querySelectorAll('.inline-edit-panel').forEach(p => p.style.display = 'none');
          tasksListContainer.querySelectorAll('.task-content-wrapper').forEach(w => w.style.display = 'flex');
          
          editPanel.style.display = 'flex';
          contentWrapper.style.display = 'none';
          playTone(600, 'sine', 0.04);
          
          // Populate list selector
          const editListSelect = editPanel.querySelector('.edit-task-category-select');
          editListSelect.innerHTML = '';
          lists.filter(l => l !== 'All Tasks').forEach(list => {
            const opt = document.createElement('option');
            opt.value = list;
            opt.innerText = list;
            if (list === task.list) opt.selected = true;
            editListSelect.appendChild(opt);
          });
        }
      });

      // Inline Edit Cancel
      editPanel.querySelector('.btn-edit-cancel').addEventListener('click', () => {
        editPanel.style.display = 'none';
        contentWrapper.style.display = 'flex';
        playTone(450, 'sine', 0.04);
      });

      // Inline Edit Save
      editPanel.querySelector('.btn-edit-save').addEventListener('click', () => {
        const newNameInput = editPanel.querySelector('.edit-task-name-input');
        const newCategorySelect = editPanel.querySelector('.edit-task-category-select');
        const newDateInput = editPanel.querySelector('.edit-task-date-input');
        const newTimeInput = editPanel.querySelector('.edit-task-time-input');

        const nameVal = newNameInput.value.trim();
        if (!nameVal) return;

        task.name = nameVal;
        task.list = newCategorySelect.value;
        task.dueDate = newDateInput.value;
        task.dueTime = newTimeInput.value;
        
        saveTasks();
        playEditSaveSound();
        
        renderSidebar();
        renderTasks();
      });
    });
  };

  const escapeHtml = (text) => {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, function(m) { return map[m]; });
  };

  /* ==========================================================================
     7. Dynamic Events Handlers
     ========================================================================== */
  
  // Custom List Creator Form
  addListForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const listTitle = newListInput.value.trim();
    
    if (!listTitle) return;
    
    // Check if list exists (case-insensitive)
    const exists = lists.some(l => l.toLowerCase() === listTitle.toLowerCase());
    if (exists) {
      newListInput.focus();
      playTone(200, 'sawtooth', 0.12); // error alert tone
      return;
    }
    
    lists.push(listTitle);
    saveLists();
    newListInput.value = '';
    
    playTone(700, 'triangle', 0.06);
    
    renderSidebar();
    renderFormDropdowns();
  });

  // Task Creator Form Add Task
  taskCreationForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const taskName = taskNameInput.value.trim();
    if (!taskName) return;
    
    const newTask = {
      id: Date.now().toString() + Math.random().toString(36).substring(2, 5),
      name: taskName,
      list: taskCategorySelect.value,
      dueDate: taskDateInput.value,
      dueTime: taskTimeInput.value,
      completed: false,
      createdTime: Date.now()
    };
    
    tasks.push(newTask);
    saveTasks();
    taskNameInput.value = '';
    taskDateInput.value = '';
    taskTimeInput.value = '';
    
    playAddTaskSound();
    
    renderSidebar();
    renderTasks();
  });

  // Filter Tabs Event Listeners
  filterTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      filterTabs.forEach(t => t.classList.remove('active'));
      e.target.classList.add('active');
      
      currentFilter = e.target.getAttribute('data-filter');
      playTone(550, 'sine', 0.03);
      
      renderTasks();
    });
  });

  // Sorting Selector Changed
  sortSelect.addEventListener('change', () => {
    currentSort = sortSelect.value;
    playTone(550, 'sine', 0.03);
    
    renderTasks();
  });

  /* ==========================================================================
     8. App Initial Startup
     ========================================================================== */
  loadData();
  renderSidebar();
  renderFormDropdowns();
  renderTasks();

});
