'use strict';

const { app, BrowserWindow } = require('electron');
const path = require('path');

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    fullscreen: true,
    autoHideMenuBar: true,
    title: 'Quiz Game',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  mainWindow.loadURL('http://localhost:3000/host');

  // Toggle fullscreen with F11.
  mainWindow.webContents.on('before-input-event', (_event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function startServer() {
  return new Promise((resolve, reject) => {
    const { server, PORT } = require('../server/index.js');
    // If the server is already listening (e.g. hot reload), skip listen().
    if (server.listening) {
      resolve();
      return;
    }
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`Server is running on port ${PORT}`);
      resolve();
    });
    server.once('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        // Another process already uses the port; still try opening the app window.
        console.warn(`Port ${PORT} is in use - trying to connect to an existing server`);
        resolve();
      } else {
        reject(err);
      }
    });
  });
}

app.whenReady().then(async () => {
  try {
    await startServer();
    createWindow();
  } catch (err) {
    console.error('Could not start server:', err);
    app.quit();
  }
});

app.on('window-all-closed', () => {
  const { server } = require('../server/index.js');
  server.close();
  app.quit();
});

app.on('activate', () => {
  if (mainWindow === null) createWindow();
});
