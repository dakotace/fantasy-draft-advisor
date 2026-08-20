const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fantasyDraftAPI', {
  fetchMarketRankings: () => ipcRenderer.invoke('fetch-market-rankings'),
});