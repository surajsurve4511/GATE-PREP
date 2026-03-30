const { app, BrowserWindow, dialog } = require('electron');
const { spawn } = require('child_process');
const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const logDir = path.join(os.homedir(), '.cache', 'gate-nexus');
const logFile = path.join(logDir, 'desktop-app.log');

app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-gpu-sandbox');

fs.mkdirSync(logDir, { recursive: true });

function log(message) {
  const line = `[${new Date().toISOString()}] ${message}\n`;
  fs.appendFileSync(logFile, line);
}

function resolveBin(name, candidates = []) {
  const envPath = process.env.PATH || '';
  const parts = envPath.split(':').filter(Boolean);
  for (const part of parts) {
    const candidate = path.join(part, name);
    if (fs.existsSync(candidate)) return candidate;
  }
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function waitForPort(port, host = '127.0.0.1', timeoutMs = 90000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();

    const attempt = () => {
      const socket = new net.Socket();

      socket.setTimeout(1500);

      socket.once('connect', () => {
        socket.destroy();
        resolve(true);
      });

      const retry = () => {
        socket.destroy();
        if (Date.now() - start >= timeoutMs) {
          reject(new Error(`Timed out waiting for ${host}:${port}`));
          return;
        }
        setTimeout(attempt, 700);
      };

      socket.once('error', retry);
      socket.once('timeout', retry);
      socket.connect(port, host);
    };

    attempt();
  });
}

function isPortOpen(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(1200);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    const done = () => {
      socket.destroy();
      resolve(false);
    };
    socket.once('error', done);
    socket.once('timeout', done);
    socket.connect(port, host);
  });
}

let mainWindow = null;
const serviceProcesses = [];
let ownsServices = false;

function spawnService(npmBin, args, cwd, label) {
  const child = spawn(npmBin, args, {
    cwd,
    env: {
      ...process.env,
      PATH: `/usr/local/bin:/usr/bin:/bin:${process.env.PATH || ''}`,
    },
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  child.stdout.on('data', (chunk) => log(`[${label}] ${chunk.toString().trimEnd()}`));
  child.stderr.on('data', (chunk) => log(`[${label}:err] ${chunk.toString().trimEnd()}`));
  child.on('exit', (code, signal) => {
    log(`[${label}] exited. code=${code} signal=${signal || 'none'}`);
  });

  serviceProcesses.push(child);
}

async function startServicesIfNeeded() {
  const frontendRunning = await isPortOpen(5173);
  const backendRunning = await isPortOpen(5000);

  const npmBin = resolveBin('npm', ['/usr/bin/npm', '/usr/local/bin/npm']);
  if (!npmBin) {
    throw new Error('npm not found in PATH. Install Node.js/npm first.');
  }

  ownsServices = false;

  if (frontendRunning && backendRunning) {
    log('Detected existing backend (5000) and frontend (5173). Reusing services.');
    return;
  }

  if (!backendRunning && !frontendRunning) {
    log(`Starting backend+frontend with ${npmBin} start in ${projectRoot}`);
    ownsServices = true;
    spawnService(npmBin, ['start'], projectRoot, 'services');
  } else if (backendRunning && !frontendRunning) {
    log(`Backend already running on 5000. Starting frontend only with ${npmBin} run dev in client/`);
    ownsServices = true;
    spawnService(npmBin, ['run', 'dev'], path.join(projectRoot, 'client'), 'frontend');
  } else if (!backendRunning && frontendRunning) {
    log(`Frontend already running on 5173. Starting backend only with ${npmBin} start in server/`);
    ownsServices = true;
    spawnService(npmBin, ['start'], path.join(projectRoot, 'server'), 'backend');
  }

  if (!backendRunning) {
    await waitForPort(5000, '127.0.0.1', 120000);
    log('Port 5000 is ready.');
  }

  if (!frontendRunning) {
    await waitForPort(5173, '127.0.0.1', 120000);
    log('Port 5173 is ready.');
  }
}

function stopServices() {
  if (!ownsServices || serviceProcesses.length === 0) return;

  while (serviceProcesses.length > 0) {
    const child = serviceProcesses.pop();
    if (!child || !child.pid) continue;

    try {
      log(`Stopping services process group pid=${child.pid}`);
      process.kill(-child.pid, 'SIGTERM');
    } catch (err) {
      log(`Failed SIGTERM for pid ${child.pid}: ${err.message}`);
    }
  }
}

function createWindow() {
  const iconPath = path.join(projectRoot, 'physics.png');
  const browserOptions = {
    width: 1366,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    autoHideMenuBar: true,
    title: 'GATE Nexus',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  };

  if (fs.existsSync(iconPath)) {
    browserOptions.icon = iconPath;
  }

  mainWindow = new BrowserWindow(browserOptions);
  mainWindow.loadURL('http://localhost:5173');

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

async function boot() {
  try {
    log('Desktop app boot started.');
    await startServicesIfNeeded();
    createWindow();
  } catch (error) {
    log(`Boot failed: ${error.message}`);
    dialog.showErrorBox(
      'GATE Nexus failed to start',
      `${error.message}\n\nCheck logs at:\n${logFile}`
    );
    app.quit();
  }
}

const singleInstance = app.requestSingleInstanceLock();
if (!singleInstance) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(boot);

  app.on('window-all-closed', () => {
    stopServices();
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });

  app.on('before-quit', () => {
    stopServices();
  });

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await boot();
    }
  });
}
