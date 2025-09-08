// Global variables
let allTasks = [];
let currentFilter = 'all';

// Load tasks when the page loads
document.addEventListener('DOMContentLoaded', () => {
  // Initialize theme
  initTheme();
  
  // Initialize task filters
  initTaskFilters();
  
  // Load tasks
  loadTasks();
  
  // Add event listener for Enter key on task input
  document.getElementById('taskInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      addTask();
    }
  });
});

// Initialize theme functionality
function initTheme() {
  const themeToggle = document.getElementById('themeToggle');
  const icon = themeToggle.querySelector('i');
  
  // Check for saved theme preference
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'dark') {
    document.body.classList.add('dark-mode');
    icon.classList.remove('fa-moon');
    icon.classList.add('fa-sun');
  }
  
  // Add event listener for theme toggle
  themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    
    // Update icon
    if (document.body.classList.contains('dark-mode')) {
      icon.classList.remove('fa-moon');
      icon.classList.add('fa-sun');
      localStorage.setItem('theme', 'dark');
    } else {
      icon.classList.remove('fa-sun');
      icon.classList.add('fa-moon');
      localStorage.setItem('theme', 'light');
    }
  });
}

// Initialize task filters
function initTaskFilters() {
  const filterButtons = document.querySelectorAll('.filter-btn');
  
  filterButtons.forEach(button => {
    button.addEventListener('click', () => {
      // Remove active class from all buttons
      filterButtons.forEach(btn => btn.classList.remove('active'));
      
      // Add active class to clicked button
      button.classList.add('active');
      
      // Update current filter
      currentFilter = button.getAttribute('data-filter');
      
      // Re-render tasks with the new filter
      renderTasks(allTasks);
    });
  });
}

// Function to load tasks from the backend
async function loadTasks() {
  try {
    const tasks = await window.taskAPI.getTasks();
    allTasks = tasks;
    updateTaskStats(tasks);
    renderTasks(tasks);
  } catch (error) {
    console.error('Error loading tasks:', error);
    showErrorNotification('Failed to load tasks. Please try again.');
  }
}

// Function to add a new task
async function addTask() {
  const taskInput = document.getElementById('taskInput');
  const prioritySelect = document.getElementById('prioritySelect');
  const taskText = taskInput.value.trim();
  const priority = prioritySelect.value;
  
  if (taskText) {
    try {
      const newTask = {
        id: Date.now().toString(),
        text: taskText,
        status: 'pending',
        priority: priority,
        createdAt: new Date().toISOString()
      };
      
      await window.taskAPI.addTask(newTask);
      taskInput.value = '';
      loadTasks(); // Reload tasks after adding
    } catch (error) {
      console.error('Error adding task:', error);
      showErrorNotification('Failed to add task. Please try again.');
    }
  } else {
    // Shake the input to indicate it's required
    taskInput.classList.add('shake');
    setTimeout(() => taskInput.classList.remove('shake'), 500);
  }
}

// Function to update a task's status
async function updateTaskStatus(taskId, newStatus) {
  try {
    await window.taskAPI.updateTask(taskId, newStatus);
    loadTasks(); // Reload tasks after updating
  } catch (error) {
    console.error('Error updating task:', error);
    showErrorNotification('Failed to update task. Please try again.');
  }
}

// Function to delete a task
async function deleteTask(taskId) {
  if (confirm('Are you sure you want to delete this task?')) {
    try {
      await window.taskAPI.deleteTask(taskId);
      loadTasks(); // Reload tasks after deleting
    } catch (error) {
      console.error('Error deleting task:', error);
      showErrorNotification('Failed to delete task. Please try again.');
    }
  }
}

// Function to update task statistics
function updateTaskStats(tasks) {
  const pendingCount = tasks.filter(task => task.status === 'pending').length;
  const inProgressCount = tasks.filter(task => task.status === 'in-progress').length;
  const completedCount = tasks.filter(task => task.status === 'completed').length;
  
  document.getElementById('pendingCount').textContent = pendingCount;
  document.getElementById('inProgressCount').textContent = inProgressCount;
  document.getElementById('completedCount').textContent = completedCount;
}

// Function to render tasks in the UI
function renderTasks(tasks) {
  const taskList = document.getElementById('task-list');
  taskList.innerHTML = '';
  
  // Filter tasks based on current filter
  let filteredTasks = tasks;
  if (currentFilter !== 'all') {
    filteredTasks = tasks.filter(task => task.status === currentFilter);
  }
  
  // Check if there are no tasks to display
  if (filteredTasks.length === 0) {
    const emptyState = document.createElement('div');
    emptyState.className = 'empty-state';
    emptyState.innerHTML = `
      <i class="fas fa-clipboard-list"></i>
      <p>No ${currentFilter === 'all' ? '' : currentFilter} tasks found</p>
      ${currentFilter === 'all' ? '<button class="add-btn" onclick="document.getElementById(\'taskInput\').focus()"><i class="fas fa-plus"></i> Add Your First Task</button>' : ''}
    `;
    taskList.appendChild(emptyState);
    return;
  }
  
  // Sort tasks: pending first, then in-progress, then completed
  // Within each status, sort by priority (high, medium, low)
  const statusOrder = { 'pending': 0, 'in-progress': 1, 'completed': 2 };
  const priorityOrder = { 'high': 0, 'medium': 1, 'low': 2 };
  
  filteredTasks.sort((a, b) => {
    // First sort by status
    if (statusOrder[a.status] !== statusOrder[b.status]) {
      return statusOrder[a.status] - statusOrder[b.status];
    }
    
    // Then sort by priority
    const aPriority = a.priority || 'medium';
    const bPriority = b.priority || 'medium';
    if (priorityOrder[aPriority] !== priorityOrder[bPriority]) {
      return priorityOrder[aPriority] - priorityOrder[bPriority];
    }
    
    // Finally sort by creation date (newest first)
    return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
  });
  
  filteredTasks.forEach(task => {
    const taskElement = document.createElement('div');
    taskElement.className = 'task-item';
    
    // Set priority if not defined (for backward compatibility)
    const priority = task.priority || 'medium';
    
    // Create task content
    const taskContent = document.createElement('div');
    taskContent.className = 'task-content';
    
    const statusIndicator = document.createElement('div');
    statusIndicator.className = `task-status ${task.status}`;
    taskContent.appendChild(statusIndicator);
    
    const taskTitle = document.createElement('div');
    taskTitle.className = 'task-title';
    taskTitle.textContent = task.text;
    taskContent.appendChild(taskTitle);
    
    const taskPriority = document.createElement('div');
    taskPriority.className = `task-priority ${priority}`;
    taskPriority.textContent = priority.charAt(0).toUpperCase() + priority.slice(1);
    taskContent.appendChild(taskPriority);
    
    taskElement.appendChild(taskContent);
    
    // Create task actions
    const taskActions = document.createElement('div');
    taskActions.className = 'task-actions';
    
    // Add buttons based on current status
    if (task.status === 'pending') {
      const startButton = document.createElement('button');
      startButton.className = 'task-btn start-btn';
      startButton.innerHTML = '<i class="fas fa-play"></i> Start';
      startButton.onclick = () => updateTaskStatus(task.id, 'in-progress');
      taskActions.appendChild(startButton);
    } else if (task.status === 'in-progress') {
      const completeButton = document.createElement('button');
      completeButton.className = 'task-btn complete-btn';
      completeButton.innerHTML = '<i class="fas fa-check"></i> Complete';
      completeButton.onclick = () => updateTaskStatus(task.id, 'completed');
      taskActions.appendChild(completeButton);
    }
    
    // Add delete button for all tasks
    const deleteButton = document.createElement('button');
    deleteButton.className = 'task-btn delete-btn';
    deleteButton.innerHTML = '<i class="fas fa-trash"></i>';
    deleteButton.onclick = (e) => {
      e.stopPropagation(); // Prevent event bubbling
      deleteTask(task.id);
    };
    taskActions.appendChild(deleteButton);
    
    taskElement.appendChild(taskActions);
    taskList.appendChild(taskElement);
  });
}

// Function to show error notification
function showErrorNotification(message) {
  // Create notification element
  const notification = document.createElement('div');
  notification.className = 'notification error';
  notification.innerHTML = `
    <i class="fas fa-exclamation-circle"></i>
    <span>${message}</span>
  `;
  
  // Add to document
  document.body.appendChild(notification);
  
  // Remove after 3 seconds
  setTimeout(() => {
    notification.classList.add('fade-out');
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

// Add CSS for notifications and animations
const style = document.createElement('style');
style.textContent = `
  .notification {
    position: fixed;
    bottom: 20px;
    right: 20px;
    padding: 15px 20px;
    border-radius: var(--border-radius);
    background-color: white;
    color: var(--dark-text);
    box-shadow: var(--box-shadow);
    display: flex;
    align-items: center;
    gap: 10px;
    z-index: 1000;
    animation: slide-in 0.3s ease;
  }
  
  .notification.error {
    border-left: 4px solid var(--warning-color);
  }
  
  .notification.error i {
    color: var(--warning-color);
  }
  
  .notification.fade-out {
    animation: slide-out 0.3s ease forwards;
  }
  
  @keyframes slide-in {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  
  @keyframes slide-out {
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(100%); opacity: 0; }
  }
  
  .shake {
    animation: shake 0.5s ease-in-out;
  }
  
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
    20%, 40%, 60%, 80% { transform: translateX(5px); }
  }
`;

document.head.appendChild(style);

