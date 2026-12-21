const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('alma', {
  command: (action, input) => ipcRenderer.invoke('alma:command', action, input),
});
