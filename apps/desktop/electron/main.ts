import { app, BrowserWindow, ipcMain, session } from "electron";
import { spawn, ChildProcess } from "child_process";
import { join } from "path";

// Disable hardware acceleration to prevent crashes with audio processing
app.disableHardwareAcceleration();

// Enable Web Audio API flags
app.commandLine.appendSwitch("enable-features", "AudioServiceOutOfProcess");
app.commandLine.appendSwitch("disable-features", "HardwareMediaKeyHandling");

let mainWindow: BrowserWindow | null = null;
let apiProcess: ChildProcess | null = null;

const API_PORT = process.env.API_PORT || "3001";
const API_HOST = "127.0.0.1";

async function checkApiRunning(): Promise<boolean> {
  try {
    const response = await fetch(`http://${API_HOST}:${API_PORT}/api/health`);
    return response.ok;
  } catch {
    return false;
  }
}

function startApiServer(): Promise<void> {
  return new Promise(async (resolve) => {
    const isDev = !app.isPackaged;

    if (isDev) {
      const apiRunning = await checkApiRunning();
      if (apiRunning) {
        console.log("API already running, skipping spawn");
        resolve();
        return;
      }
    }

    let apiPath: string;
    if (isDev) {
      apiPath = join(__dirname, "../../api/src/index.ts");
      apiProcess = spawn("npx", ["tsx", apiPath], {
        cwd: join(__dirname, "../../api"),
        env: {
          ...process.env,
          PORT: API_PORT,
          HOST: API_HOST,
        },
        shell: true,
      });
    } else {
      apiPath = join(process.resourcesPath || "", "api/index.js");
      apiProcess = spawn("node", [apiPath], {
        env: {
          ...process.env,
          PORT: API_PORT,
          HOST: API_HOST,
        },
      });
    }

    apiProcess.stdout?.on("data", (data: Buffer) => {
      console.log(`API: ${data}`);
      if (data.toString().includes("Server running")) {
        resolve();
      }
    });

    apiProcess.stderr?.on("data", (data: Buffer) => {
      console.error(`API Error: ${data}`);
    });

    apiProcess.on("error", (error: Error) => {
      console.error("Failed to start API:", error);
      resolve();
    });

    apiProcess.on("close", (code: number) => {
      console.log(`API process exited with code ${code}`);
      apiProcess = null;
    });

    setTimeout(() => {
      resolve();
    }, 5000);
  });
}

function stopApiServer(): void {
  if (apiProcess) {
    apiProcess.kill();
    apiProcess = null;
  }
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    webPreferences: {
      preload: join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
      sandbox: false,
    },
    title: "Meeting Copilot",
    show: false,
  });

  mainWindow.once("ready-to-show", () => {
    mainWindow?.show();
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(join(__dirname, "../dist/index.html"));
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  // Handle renderer process crashes
  mainWindow.webContents.on("render-process-gone", (_event, details) => {
    console.error("Renderer process gone:", details.reason, details.exitCode);
  });

  mainWindow.webContents.on("crashed", () => {
    console.error("Renderer process crashed");
  });

  mainWindow.webContents.on("unresponsive", () => {
    console.error("Renderer process unresponsive");
  });
}

function setupIpcHandlers(): void {
  ipcMain.handle("get-api-config", () => {
    return {
      host: API_HOST,
      port: parseInt(API_PORT, 10),
      baseUrl: `http://${API_HOST}:${API_PORT}`,
      wsUrl: `ws://${API_HOST}:${API_PORT}/ws`,
    };
  });

  ipcMain.handle("check-api-status", async () => {
    try {
      const response = await fetch(`http://${API_HOST}:${API_PORT}/api/health`);
      return response.ok;
    } catch {
      return false;
    }
  });
}

app.whenReady().then(async () => {
  // Grant microphone permission automatically
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    const allowedPermissions = ["media", "mediaKeySystem", "geolocation"];
    if (allowedPermissions.includes(permission)) {
      callback(true);
    } else {
      callback(false);
    }
  });

  session.defaultSession.setPermissionCheckHandler((_webContents, permission) => {
    const allowedPermissions = ["media", "mediaKeySystem"];
    return allowedPermissions.includes(permission);
  });

  setupIpcHandlers();

  try {
    await startApiServer();
    createWindow();
  } catch (error) {
    console.error("Failed to start application:", error);
    createWindow();
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  stopApiServer();
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  stopApiServer();
});
