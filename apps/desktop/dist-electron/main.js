"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const child_process_1 = require("child_process");
const path_1 = require("path");
// Disable hardware acceleration to prevent crashes with audio processing
electron_1.app.disableHardwareAcceleration();
// Enable Web Audio API flags
electron_1.app.commandLine.appendSwitch("enable-features", "AudioServiceOutOfProcess");
electron_1.app.commandLine.appendSwitch("disable-features", "HardwareMediaKeyHandling");
let mainWindow = null;
let apiProcess = null;
const API_PORT = process.env.API_PORT || "3001";
const API_HOST = "127.0.0.1";
async function checkApiRunning() {
    try {
        const response = await fetch(`http://${API_HOST}:${API_PORT}/api/health`);
        return response.ok;
    }
    catch {
        return false;
    }
}
function startApiServer() {
    return new Promise(async (resolve) => {
        const isDev = !electron_1.app.isPackaged;
        if (isDev) {
            const apiRunning = await checkApiRunning();
            if (apiRunning) {
                console.log("API already running, skipping spawn");
                resolve();
                return;
            }
        }
        let apiPath;
        if (isDev) {
            apiPath = (0, path_1.join)(__dirname, "../../api/src/index.ts");
            apiProcess = (0, child_process_1.spawn)("npx", ["tsx", apiPath], {
                cwd: (0, path_1.join)(__dirname, "../../api"),
                env: {
                    ...process.env,
                    PORT: API_PORT,
                    HOST: API_HOST,
                },
                shell: true,
            });
        }
        else {
            apiPath = (0, path_1.join)(process.resourcesPath || "", "api/index.js");
            apiProcess = (0, child_process_1.spawn)("node", [apiPath], {
                env: {
                    ...process.env,
                    PORT: API_PORT,
                    HOST: API_HOST,
                },
            });
        }
        apiProcess.stdout?.on("data", (data) => {
            console.log(`API: ${data}`);
            if (data.toString().includes("Server running")) {
                resolve();
            }
        });
        apiProcess.stderr?.on("data", (data) => {
            console.error(`API Error: ${data}`);
        });
        apiProcess.on("error", (error) => {
            console.error("Failed to start API:", error);
            resolve();
        });
        apiProcess.on("close", (code) => {
            console.log(`API process exited with code ${code}`);
            apiProcess = null;
        });
        setTimeout(() => {
            resolve();
        }, 5000);
    });
}
function stopApiServer() {
    if (apiProcess) {
        apiProcess.kill();
        apiProcess = null;
    }
}
function createWindow() {
    mainWindow = new electron_1.BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1000,
        minHeight: 700,
        webPreferences: {
            preload: (0, path_1.join)(__dirname, "preload.js"),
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
    }
    else {
        mainWindow.loadFile((0, path_1.join)(__dirname, "../dist/index.html"));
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
function setupIpcHandlers() {
    electron_1.ipcMain.handle("get-api-config", () => {
        return {
            host: API_HOST,
            port: parseInt(API_PORT, 10),
            baseUrl: `http://${API_HOST}:${API_PORT}`,
            wsUrl: `ws://${API_HOST}:${API_PORT}/ws`,
        };
    });
    electron_1.ipcMain.handle("check-api-status", async () => {
        try {
            const response = await fetch(`http://${API_HOST}:${API_PORT}/api/health`);
            return response.ok;
        }
        catch {
            return false;
        }
    });
}
electron_1.app.whenReady().then(async () => {
    // Grant microphone permission automatically
    electron_1.session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
        const allowedPermissions = ["media", "mediaKeySystem", "geolocation"];
        if (allowedPermissions.includes(permission)) {
            callback(true);
        }
        else {
            callback(false);
        }
    });
    electron_1.session.defaultSession.setPermissionCheckHandler((_webContents, permission) => {
        const allowedPermissions = ["media", "mediaKeySystem"];
        return allowedPermissions.includes(permission);
    });
    setupIpcHandlers();
    try {
        await startApiServer();
        createWindow();
    }
    catch (error) {
        console.error("Failed to start application:", error);
        createWindow();
    }
    electron_1.app.on("activate", () => {
        if (electron_1.BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});
electron_1.app.on("window-all-closed", () => {
    stopApiServer();
    if (process.platform !== "darwin") {
        electron_1.app.quit();
    }
});
electron_1.app.on("before-quit", () => {
    stopApiServer();
});
//# sourceMappingURL=main.js.map