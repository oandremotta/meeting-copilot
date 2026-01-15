import { useState, useEffect } from "react";

interface ApiConfig {
  host: string;
  port: number;
  baseUrl: string;
  wsUrl: string;
}

const DEFAULT_CONFIG: ApiConfig = {
  host: "127.0.0.1",
  port: 3001,
  baseUrl: "http://127.0.0.1:3001",
  wsUrl: "ws://127.0.0.1:3001/ws",
};

export function useApiConfig() {
  const [config, setConfig] = useState<ApiConfig>(DEFAULT_CONFIG);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadConfig() {
      try {
        if (window.electronAPI) {
          const apiConfig = await window.electronAPI.getApiConfig();
          setConfig(apiConfig);
        }
      } catch (error) {
        console.error("Failed to load API config:", error);
      } finally {
        setIsLoading(false);
      }
    }

    loadConfig();
  }, []);

  return { config, isLoading };
}
