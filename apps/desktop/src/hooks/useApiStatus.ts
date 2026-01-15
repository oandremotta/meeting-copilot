import { useState, useEffect, useCallback } from "react";
import { useApiConfig } from "./useApiConfig";

interface ApiStatus {
  apiOnline: boolean;
  whisperAvailable: boolean;
  voskAvailable: boolean;
  simulationMode: boolean;
}

export function useApiStatus() {
  const { config } = useApiConfig();
  const [status, setStatus] = useState<ApiStatus>({
    apiOnline: false,
    whisperAvailable: false,
    voskAvailable: false,
    simulationMode: true,
  });
  const [isChecking, setIsChecking] = useState(true);

  const checkStatus = useCallback(async () => {
    setIsChecking(true);
    try {
      const response = await fetch(`${config.baseUrl}/api/status`);
      if (response.ok) {
        const data = await response.json();
        setStatus({
          apiOnline: true,
          whisperAvailable: data.whisperAvailable,
          voskAvailable: data.voskAvailable,
          simulationMode: data.simulationMode,
        });
      } else {
        setStatus((prev) => ({ ...prev, apiOnline: false }));
      }
    } catch {
      setStatus((prev) => ({ ...prev, apiOnline: false }));
    } finally {
      setIsChecking(false);
    }
  }, [config.baseUrl]);

  useEffect(() => {
    checkStatus();
    const interval = setInterval(checkStatus, 10000);
    return () => clearInterval(interval);
  }, [checkStatus]);

  return { status, isChecking, checkStatus };
}
