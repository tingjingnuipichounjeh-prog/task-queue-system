const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

// Path for local storage
const TASKS_FILE = path.join(__dirname, 'tasks.json');

// Create window
function createWindow() {
  const win = new BrowserWindow({
    width: 1000,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    },
    // Set icon for the window
    icon: path.join(__dirname, 'icon.png')
  });

  win.loadFile('index.html');
  
  // Open DevTools in development environment
  if (process.env.NODE_ENV === 'development') {
    win.webContents.openDevTools();
  }
  
  return win;
}

// Read tasks
function loadTasks() {
  try {
    if (!fs.existsSync(TASKS_FILE)) {
      fs.writeFileSync(TASKS_FILE, JSON.stringify([]));
      return [];
    }
    return JSON.parse(fs.readFileSync(TASKS_FILE, 'utf-8'));
  } catch (error) {
    console.error('Error reading tasks file:', error);
    return [];
  }
}

// Save tasks
function saveTasks(tasks) {
  try {
    fs.writeFileSync(TASKS_FILE, JSON.stringify(tasks, null, 2));
    return tasks;
  } catch (error) {
    console.error('Error writing tasks file:', error);
    return tasks;
  }
}

// Migrate old task format to new format if needed
function migrateTaskFormat(tasks) {
  return tasks.map(task => {
    // If the task doesn't have an id, add one
    if (!task.id) {
      task.id = Date.now().toString();
    }
    
    // If the task has a title property but no text property, migrate it
    if (task.title && !task.text) {
      task.text = task.title;
      delete task.title;
    }
    
    // Ensure task has a status
    if (!task.status) {
      task.status = 'pending';
    }
    
    // Ensure task has a priority
    if (!task.priority) {
      task.priority = 'medium';
    }
    
    // Ensure task has a createdAt timestamp
    if (!task.createdAt) {
      task.createdAt = new Date().toISOString();
    }
    
    return task;
  });
}

// IPC handlers (communication between frontend and backend)
ipcMain.handle('get-tasks', () => {
  const tasks = loadTasks();
  // Migrate tasks to new format if needed
  const migratedTasks = migrateTaskFormat(tasks);
  
  // If tasks were migrated, save them back to the file
  if (JSON.stringify(tasks) !== JSON.stringify(migratedTasks)) {
    return saveTasks(migratedTasks);
  }
  
  return tasks;
});

ipcMain.handle('add-task', (event, task) => {
  const tasks = loadTasks();
  
  // Ensure task has all required properties
  const newTask = {
    id: task.id || Date.now().toString(),
    text: task.text,
    status: task.status || 'pending',
    priority: task.priority || 'medium',
    createdAt: task.createdAt || new Date().toISOString()
  };
  
  tasks.push(newTask);
  return saveTasks(tasks);
});

ipcMain.handle('update-task', (event, id, status) => {
  let tasks = loadTasks();
  tasks = tasks.map(t => t.id === id ? { ...t, status } : t);
  return saveTasks(tasks);
});

ipcMain.handle('delete-task', (event, taskId) => {
  const tasks = loadTasks();
  const filteredTasks = tasks.filter(task => task.id !== taskId);
  
  if (filteredTasks.length !== tasks.length) {
    return saveTasks(filteredTasks);
  }
  
  return tasks;
});

app.whenReady().then(() => {
  const mainWindow = createWindow();
  
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

