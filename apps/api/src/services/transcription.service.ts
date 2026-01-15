import OpenAI from "openai";
import { spawn } from "child_process";
import { writeFile, unlink, mkdir } from "fs/promises";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { randomUUID } from "crypto";
import type { TranscriptionResult, Language } from "@meeting-copilot/shared";
import { config, isApiKeyConfigured } from "../config.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
// Use faster-whisper for ~4x speedup
const PYTHON_SCRIPT_PATH = join(__dirname, "../../python/faster_whisper_transcribe.py");
const TEMP_DIR = join(__dirname, "../../temp");

let openai: OpenAI | null = null;
let localWhisperChecked = false;
let localWhisperAvailable = false;

function getOpenAI(): OpenAI {
  if (!openai) {
    openai = new OpenAI({ apiKey: config.openaiApiKey });
  }
  return openai;
}

async function ensureTempDir(): Promise<void> {
  try {
    await mkdir(TEMP_DIR, { recursive: true });
  } catch {
    // Directory might already exist
  }
}

async function transcribeWithLocalWhisper(
  audioBuffer: Buffer,
  language: Language
): Promise<TranscriptionResult> {
  await ensureTempDir();

  // Use .webm extension as that's the format from the frontend
  const tempFile = join(TEMP_DIR, `audio_${randomUUID()}.webm`);
  console.log(`Writing ${audioBuffer.length} bytes to temp file: ${tempFile}`);

  try {
    // Write audio buffer to temp file
    await writeFile(tempFile, audioBuffer);
    console.log("Temp file written successfully");

    const langCode = language === "pt-BR" ? "pt" : "en";

    console.log(`Running Python script: ${config.pythonPath} ${PYTHON_SCRIPT_PATH} ${tempFile} --language ${langCode} --model ${config.localWhisperModel}`);

    // Run Python script with UTF-8 encoding
    const result = await new Promise<TranscriptionResult>((resolve, reject) => {
      const pythonProcess = spawn(config.pythonPath, [
        "-X", "utf8",
        PYTHON_SCRIPT_PATH,
        tempFile,
        "--language", langCode,
        "--model", config.localWhisperModel,
      ], {
        env: { ...globalThis.process.env, PYTHONIOENCODING: "utf-8" },
      });

      let stdout = "";
      let stderr = "";

      pythonProcess.stdout.on("data", (data) => {
        stdout += data.toString("utf-8");
      });

      pythonProcess.stderr.on("data", (data) => {
        stderr += data.toString("utf-8");
      });

      pythonProcess.on("close", (code) => {
        console.log("Python process closed with code:", code);
        console.log("Python stdout:", stdout);
        console.log("Python stderr:", stderr);

        if (code !== 0) {
          console.error("Whisper process error:", stderr);
          reject(new Error(`Whisper process exited with code ${code}`));
          return;
        }

        try {
          const parsed = JSON.parse(stdout);

          if (parsed.error) {
            reject(new Error(parsed.error));
            return;
          }

          resolve({
            text: parsed.text || "",
            segments: (parsed.segments || []).map((seg: { text: string; start: number; end: number; confidence?: number }) => ({
              text: seg.text,
              start: seg.start,
              end: seg.end,
              confidence: seg.confidence || 0.9, // Python already calculates 1 - no_speech_prob
            })),
            language: parsed.language || langCode,
          });
        } catch (e) {
          reject(new Error(`Failed to parse Whisper output: ${stdout}`));
        }
      });

      pythonProcess.on("error", (err) => {
        reject(err);
      });
    });

    return result;
  } finally {
    // Clean up temp file
    try {
      await unlink(tempFile);
    } catch {
      // Ignore cleanup errors
    }
  }
}

export async function transcribeAudio(
  audioBuffer: Buffer,
  language: Language
): Promise<TranscriptionResult> {
  console.log(`transcribeAudio called - buffer size: ${audioBuffer.length}, language: ${language}`);
  console.log(`Config - useLocalWhisper: ${config.useLocalWhisper}`);

  // Use local Whisper (faster-whisper)
  if (config.useLocalWhisper) {
    console.log("Using local Whisper transcription...");
    const result = await transcribeWithLocalWhisper(audioBuffer, language);
    console.log("Local Whisper result:", result.text || "(empty)");
    return result;
  }

  // Use OpenAI API
  if (!isApiKeyConfigured()) {
    throw new Error("No transcription method configured. Set USE_LOCAL_WHISPER=true or provide OPENAI_API_KEY.");
  }

  const client = getOpenAI();
  const file = new File([audioBuffer], "audio.webm", { type: "audio/webm" });

  const response = await client.audio.transcriptions.create({
    file,
    model: config.whisperModel,
    language: language === "pt-BR" ? "pt" : "en",
    response_format: "verbose_json",
    timestamp_granularities: ["segment"],
  });

  const segments = (response as { segments?: Array<{ text: string; start: number; end: number }> }).segments || [];

  return {
    text: response.text,
    segments: segments.map((seg) => ({
      text: seg.text,
      start: seg.start,
      end: seg.end,
      confidence: 0.95,
    })),
    language: language === "pt-BR" ? "pt" : "en",
  };
}

export async function checkLocalWhisperAvailable(): Promise<boolean> {
  if (localWhisperChecked) {
    return localWhisperAvailable;
  }

  try {
    const result = await new Promise<boolean>((resolve) => {
      const process = spawn(config.pythonPath, ["-c", "import whisper; print('ok')"]);

      let stdout = "";

      process.stdout.on("data", (data) => {
        stdout += data.toString();
      });

      process.on("close", (code) => {
        resolve(code === 0 && stdout.includes("ok"));
      });

      process.on("error", () => {
        resolve(false);
      });

      // Timeout after 10 seconds
      setTimeout(() => {
        process.kill();
        resolve(false);
      }, 10000);
    });

    localWhisperChecked = true;
    localWhisperAvailable = result;
    return result;
  } catch {
    localWhisperChecked = true;
    localWhisperAvailable = false;
    return false;
  }
}

export function isWhisperAvailable(): boolean {
  return isApiKeyConfigured() || config.useLocalWhisper;
}

export function isUsingLocalWhisper(): boolean {
  return config.useLocalWhisper;
}
