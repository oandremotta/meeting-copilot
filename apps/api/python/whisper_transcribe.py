#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Local Whisper transcription script.
Receives audio file path as argument and outputs JSON transcription.

Usage:
    python whisper_transcribe.py <audio_file_path> [--language <language>] [--model <model>]

Requirements:
    pip install openai-whisper
"""

import sys
import io
import json
import argparse
import warnings

# Force UTF-8 output on Windows
if sys.platform == "win32":
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# Suppress FP16 warning on CPU
warnings.filterwarnings("ignore", message="FP16 is not supported on CPU")

def transcribe(audio_path: str, language: str = "pt", model_name: str = "base") -> dict:
    """Transcribe audio file using Whisper."""
    import os
    import subprocess

    # Add ffmpeg to PATH if installed via winget
    ffmpeg_paths = [
        os.path.expanduser("~/AppData/Local/Microsoft/WinGet/Links"),
        "C:/ffmpeg/bin",
        "C:/Program Files/ffmpeg/bin",
    ]
    for ffmpeg_path in ffmpeg_paths:
        if os.path.exists(ffmpeg_path):
            os.environ["PATH"] = ffmpeg_path + os.pathsep + os.environ.get("PATH", "")
            break

    # Check if ffmpeg is available
    try:
        subprocess.run(["ffmpeg", "-version"], capture_output=True, check=True)
    except (subprocess.CalledProcessError, FileNotFoundError):
        return {
            "error": "ffmpeg not installed. Please install ffmpeg to process audio files.",
            "text": "",
            "segments": [],
            "language": language
        }

    # Check if file exists
    if not os.path.exists(audio_path):
        return {
            "error": f"Audio file not found: {audio_path}",
            "text": "",
            "segments": [],
            "language": language
        }

    file_size = os.path.getsize(audio_path)
    print(f"Processing audio file: {audio_path}, size: {file_size} bytes", file=sys.stderr)

    try:
        import whisper
    except ImportError:
        return {
            "error": "Whisper not installed. Run: pip install openai-whisper",
            "text": "",
            "segments": [],
            "language": language
        }

    try:
        print(f"Loading Whisper model: {model_name}", file=sys.stderr)
        # Load model (cached after first load)
        model = whisper.load_model(model_name)
        print("Model loaded, starting transcription...", file=sys.stderr)

        # Transcribe
        result = model.transcribe(
            audio_path,
            language=language,
            task="transcribe",
            verbose=False
        )

        print(f"Transcription complete. Text: {result.get('text', '')[:100]}", file=sys.stderr)

        # Format output
        segments = []
        for seg in result.get("segments", []):
            segments.append({
                "text": seg["text"].strip(),
                "start": seg["start"],
                "end": seg["end"],
                "confidence": seg.get("no_speech_prob", 0)
            })

        return {
            "text": result["text"].strip(),
            "segments": segments,
            "language": result.get("language", language),
            "error": None
        }

    except Exception as e:
        return {
            "error": str(e),
            "text": "",
            "segments": [],
            "language": language
        }


def main():
    parser = argparse.ArgumentParser(description="Transcribe audio using Whisper")
    parser.add_argument("audio_path", help="Path to audio file")
    parser.add_argument("--language", "-l", default="pt", help="Language code (pt, en, etc.)")
    parser.add_argument("--model", "-m", default="base",
                       choices=["tiny", "base", "small", "medium", "large"],
                       help="Whisper model size")

    args = parser.parse_args()

    result = transcribe(args.audio_path, args.language, args.model)

    # Output as JSON to stdout
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
