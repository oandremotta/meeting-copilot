import { useState, useRef, useCallback, useEffect } from "react";

const CHUNK_INTERVAL = 2000; // 2 seconds per chunk for more real-time feel

interface AudioCaptureOptions {
  onAudioChunk: (base64Data: string, sampleRate: number, channels: number) => void;
}

export function useAudioCapture({ onAudioChunk }: AudioCaptureOptions) {
  const [isCapturing, setIsCapturing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const onAudioChunkRef = useRef(onAudioChunk);
  const chunksRef = useRef<Blob[]>([]);
  const isCapturingRef = useRef(false);
  const mimeTypeRef = useRef<string>("");

  useEffect(() => {
    onAudioChunkRef.current = onAudioChunk;
  }, [onAudioChunk]);

  const sendChunks = useCallback(async () => {
    if (chunksRef.current.length === 0) return;

    const blob = new Blob(chunksRef.current, { type: mimeTypeRef.current });
    chunksRef.current = [];

    if (blob.size < 1000) {
      console.log("Blob too small, skipping:", blob.size);
      return;
    }

    try {
      const arrayBuffer = await blob.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      console.log("Sending complete WebM blob, size:", uint8Array.length);

      // Convert to base64 in chunks to avoid stack overflow
      let base64 = "";
      const chunkSize = 8192;
      for (let i = 0; i < uint8Array.length; i += chunkSize) {
        const chunk = uint8Array.subarray(i, i + chunkSize);
        base64 += String.fromCharCode(...chunk);
      }
      base64 = btoa(base64);

      onAudioChunkRef.current(base64, 48000, 1);
    } catch (e) {
      console.error("Error processing audio data:", e);
    }
  }, []);

  const startNewRecording = useCallback(() => {
    const stream = streamRef.current;
    if (!stream || !isCapturingRef.current) return;

    // Stop current recorder if exists
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }

    // Create new recorder
    const mediaRecorder = new MediaRecorder(stream, { mimeType: mimeTypeRef.current });
    mediaRecorderRef.current = mediaRecorder;

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    mediaRecorder.onstop = async () => {
      await sendChunks();
      // Start a new recording if still capturing
      if (isCapturingRef.current) {
        startNewRecording();
      }
    };

    mediaRecorder.onerror = (event) => {
      console.error("MediaRecorder error:", event);
    };

    mediaRecorder.start();
    console.log("MediaRecorder started (new segment)");

    // Schedule stop after CHUNK_INTERVAL
    if (intervalRef.current) {
      clearTimeout(intervalRef.current);
    }
    intervalRef.current = setTimeout(() => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
        mediaRecorderRef.current.stop();
      }
    }, CHUNK_INTERVAL);
  }, [sendChunks]);

  const startCapture = useCallback(async () => {
    try {
      setError(null);
      console.log("Requesting microphone access...");

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
          sampleRate: 16000,
        },
      });

      console.log("Microphone access granted");
      streamRef.current = stream;

      // Use MediaRecorder with a simple format
      mimeTypeRef.current = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";

      console.log("Using MIME type:", mimeTypeRef.current);

      isCapturingRef.current = true;
      setIsCapturing(true);

      // Start first recording
      startNewRecording();

      console.log("Audio capture started");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to capture audio";
      setError(message);
      console.error("Audio capture error:", err);
    }
  }, [startNewRecording]);

  const stopCapture = useCallback(() => {
    console.log("Stopping audio capture...");
    isCapturingRef.current = false;

    if (intervalRef.current) {
      clearTimeout(intervalRef.current);
      intervalRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.stop();
        console.log("Track stopped:", track.label);
      });
      streamRef.current = null;
    }

    chunksRef.current = [];
    setIsCapturing(false);
    console.log("Audio capture stopped");
  }, []);

  useEffect(() => {
    return () => {
      if (isCapturingRef.current) {
        stopCapture();
      }
    };
  }, [stopCapture]);

  return {
    isCapturing,
    error,
    startCapture,
    stopCapture,
  };
}
