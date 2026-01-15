import { contextBridge, ipcRenderer } from "electron";

export interface ApiConfig {
  host: string;
  port: number;
  baseUrl: string;
  wsUrl: string;
}

contextBridge.exposeInMainWorld("electronAPI", {
  getApiConfig: (): Promise<ApiConfig> => ipcRenderer.invoke("get-api-config"),
  checkApiStatus: (): Promise<boolean> => ipcRenderer.invoke("check-api-status"),
});
