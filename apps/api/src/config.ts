import { config as dotenvConfig } from "dotenv";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(__dirname, "../.env");
const result = dotenvConfig({ path: envPath });

// Debug: log env loading
console.log("Loading .env from:", envPath);
console.log("Dotenv result:", result.error ? result.error.message : "OK");
console.log("USE_LOCAL_WHISPER:", process.env.USE_LOCAL_WHISPER);

export const config = {
  port: parseInt(process.env.PORT || "3001", 10),
  host: process.env.HOST || "127.0.0.1",
  openaiApiKey: process.env.OPENAI_API_KEY || "",
  databasePath: process.env.DATABASE_PATH || "./data/meeting-copilot.sqlite",
  whisperModel: process.env.WHISPER_MODEL || "whisper-1",
  // Local Whisper settings
  useLocalWhisper: process.env.USE_LOCAL_WHISPER === "true",
  localWhisperModel: process.env.LOCAL_WHISPER_MODEL || "base",
  pythonPath: process.env.PYTHON_PATH || "python",
  maxPayloadSize: 10 * 1024 * 1024,
  audioChunkDuration: 2000,
  targetSampleRate: 16000,
};

export function isApiKeyConfigured(): boolean {
  return !!config.openaiApiKey && config.openaiApiKey !== "your_openai_api_key_here";
}
