const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

let mainWindow;

ipcMain.handle('fetch-market-rankings', async () => {
  const response = await fetch('https://www.fantasypros.com/nfl/rankings/half-point-ppr-flex.php');
  if (!response.ok) {
    throw new Error(`Market rankings request failed: ${response.status}`);
  }
  return response.text();
});

function getProductionIndex() {
  const prodIndex = path.join(__dirname, '../build/index.html');

  if (fs.existsSync(prodIndex)) {
    return prodIndex;
  }

  return null;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    show: true,
    title: 'Fantasy Draft Advisor',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:3000');
  } else {
    const prodIndex = getProductionIndex();

    if (prodIndex) {
      mainWindow.loadFile(prodIndex).catch((error) => {
        console.error('Unable to load the packaged app:', error);
      });
    } else {
      mainWindow.loadURL('about:blank');
      console.error('Packaged app HTML was not found.');
    }
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('ready', createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});
