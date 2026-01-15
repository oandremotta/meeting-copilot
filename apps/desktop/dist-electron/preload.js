"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
electron_1.contextBridge.exposeInMainWorld("electronAPI", {
    getApiConfig: () => electron_1.ipcRenderer.invoke("get-api-config"),
    checkApiStatus: () => electron_1.ipcRenderer.invoke("check-api-status"),
});
//# sourceMappingURL=preload.js.map