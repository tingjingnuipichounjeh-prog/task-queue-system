const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("taskAPI", {
  getTasks: () => ipcRenderer.invoke("get-tasks"),
  addTask: (task) => ipcRenderer.invoke("add-task", task),
  updateTask: (id, status) => ipcRenderer.invoke("update-task", id, status),
  deleteTask: (taskId) => ipcRenderer.invoke("delete-task", taskId)
});

