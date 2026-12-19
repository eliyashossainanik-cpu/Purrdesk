const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('purrdeskDesktop', {
  isDesktopApp: true,
  platform: process.platform,
  setGuardState: (payload) => ipcRenderer.invoke('purrdesk:setGuardState', payload),
  syncState: (payload) => ipcRenderer.invoke('purrdesk:syncState', payload),
  setPetVisible: (visible) => ipcRenderer.invoke('purrdesk:setPetVisible', visible),
  showMainWindow: () => ipcRenderer.invoke('purrdesk:showMainWindow'),
  sendPetAction: (action) => ipcRenderer.invoke('purrdesk:petAction', action),
  triggerTestSwat: (target) => ipcRenderer.invoke('purrdesk:triggerTestSwat', target),
  getAppVersion: () => ipcRenderer.invoke('purrdesk:getAppVersion'),
  checkForUpdates: () => ipcRenderer.invoke('purrdesk:checkUpdates'),
  downloadUpdate: () => ipcRenderer.invoke('purrdesk:downloadUpdate'),
  installUpdate: () => ipcRenderer.invoke('purrdesk:installUpdate'),
  setAutoUpdate: (enabled) => ipcRenderer.invoke('purrdesk:setAutoUpdate', enabled),
  onAppSwatted: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('purrdesk:appSwatted', listener);
    return () => ipcRenderer.removeListener('purrdesk:appSwatted', listener);
  },
  onPetState: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('purrdesk:petState', listener);
    return () => ipcRenderer.removeListener('purrdesk:petState', listener);
  },
  onPetAction: (callback) => {
    const listener = (_event, action) => callback(action);
    ipcRenderer.on('purrdesk:petActionFromOverlay', listener);
    return () => ipcRenderer.removeListener('purrdesk:petActionFromOverlay', listener);
  },
  onUpdateStatus: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('purrdesk:updateStatus', listener);
    return () => ipcRenderer.removeListener('purrdesk:updateStatus', listener);
  },
  onCursorMove: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('purrdesk:cursorMove', listener);
    return () => ipcRenderer.removeListener('purrdesk:cursorMove', listener);
  },
  onGlobalKeyTap: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('purrdesk:globalKeyTap', listener);
    return () => ipcRenderer.removeListener('purrdesk:globalKeyTap', listener);
  },
  onSwatStrike: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('purrdesk:swatStrike', listener);
    return () => ipcRenderer.removeListener('purrdesk:swatStrike', listener);
  },
});
