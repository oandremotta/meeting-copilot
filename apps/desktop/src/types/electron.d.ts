interface ApiConfig {
  host: string;
  port: number;
  baseUrl: string;
  wsUrl: string;
}

interface ElectronAPI {
  getApiConfig: () => Promise<ApiConfig>;
  checkApiStatus: () => Promise<boolean>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};
