import { base64ToArrayBuffer } from "@meeting-copilot/shared";

// Simply decode base64 and return as Buffer
// The audio will be in WebM format from the frontend
export function processAudioChunk(base64Data: string): Buffer {
  const arrayBuffer = base64ToArrayBuffer(base64Data);
  return Buffer.from(arrayBuffer);
}

export function createWavHeader(dataLength: number, sampleRate: number): Buffer {
  const header = Buffer.alloc(44);

  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataLength, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataLength, 40);

  return header;
}

export function createWavBuffer(pcmData: Buffer, sampleRate: number): Buffer {
  const header = createWavHeader(pcmData.length, sampleRate);
  return Buffer.concat([header, pcmData]);
}
