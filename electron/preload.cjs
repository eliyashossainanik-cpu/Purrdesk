const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('purrdeskDesktop', {
  isDesktopApp: true,
  platform: process.platform,
  setGuardState: (payload) => ipcRenderer.invoke('purrdesk:setGuardState', payload),
  onAppSwatted: (callback) => {
    const listener = (_event, appName) => callback(appName);
    ipcRenderer.on('purrdesk:appSwatted', listener);
    return () => ipcRenderer.removeListener('purrdesk:appSwatted', listener);
  },
});
