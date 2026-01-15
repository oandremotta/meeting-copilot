#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Fast local Whisper transcription using faster-whisper.
~4x faster than original Whisper on CPU.

Usage:
    python faster_whisper_transcribe.py <audio_file_path> [--language <language>] [--model <model>]

Requirements:
    pip install faster-whisper
"""

import sys
import io
import os
import json
import argparse
import warnings

# Force UTF-8 output on Windows
if sys.platform == "win32":
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# Suppress warnings
warnings.filterwarnings("ignore")

# Global model cache
_model = None
_model_name = None


def get_model(model_name: str):
    """Get or create cached model instance."""
    global _model, _model_name

    if _model is None or _model_name != model_name:
        from faster_whisper import WhisperModel

        print(f"Loading faster-whisper model: {model_name}", file=sys.stderr)
        # Use CPU with int8 quantization for speed
        _model = WhisperModel(model_name, device="cpu", compute_type="int8")
        _model_name = model_name
        print("Model loaded!", file=sys.stderr)

    return _model


def transcribe(audio_path: str, language: str = "pt", model_name: str = "tiny") -> dict:
    """Transcribe audio file using faster-whisper."""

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

    # Check if file exists
    if not os.path.exists(audio_path):
        return {
            "error": f"Audio file not found: {audio_path}",
            "text": "",
            "segments": [],
            "language": language
        }

    file_size = os.path.getsize(audio_path)
    print(f"Processing: {audio_path} ({file_size} bytes)", file=sys.stderr)

    try:
        model = get_model(model_name)

        # Transcribe with faster-whisper
        segments, info = model.transcribe(
            audio_path,
            language=language,
            beam_size=1,  # Faster with beam_size=1
            best_of=1,
            vad_filter=True,  # Voice activity detection for speed
            vad_parameters=dict(min_silence_duration_ms=500),
        )

        # Collect segments - filter out hallucinations
        result_segments = []
        full_text = ""

        # Minimum confidence threshold (1 - no_speech_prob)
        # If no_speech_prob > 0.6, we skip the segment (likely hallucination)
        MIN_CONFIDENCE = 0.4

        for seg in segments:
            confidence = 1 - seg.no_speech_prob

            # Skip segments that are likely hallucinations
            if confidence < MIN_CONFIDENCE:
                print(f"Skipping low confidence segment: '{seg.text.strip()}' (confidence: {confidence:.2f})", file=sys.stderr)
                continue

            # Skip very short segments (often noise)
            text = seg.text.strip()
            if len(text) < 2:
                print(f"Skipping short segment: '{text}'", file=sys.stderr)
                continue

            result_segments.append({
                "text": text,
                "start": seg.start,
                "end": seg.end,
                "confidence": confidence
            })
            full_text += " " + text

        full_text = full_text.strip()
        print(f"Transcribed: {full_text[:50]}..." if full_text else "No speech detected", file=sys.stderr)

        return {
            "text": full_text,
            "segments": result_segments,
            "language": info.language,
            "error": None
        }

    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
        return {
            "error": str(e),
            "text": "",
            "segments": [],
            "language": language
        }


def main():
    parser = argparse.ArgumentParser(description="Fast transcription using faster-whisper")
    parser.add_argument("audio_path", help="Path to audio file")
    parser.add_argument("--language", "-l", default="pt", help="Language code (pt, en, etc.)")
    parser.add_argument("--model", "-m", default="tiny",
                       choices=["tiny", "base", "small", "medium", "large-v2", "large-v3"],
                       help="Whisper model size")

    args = parser.parse_args()
    result = transcribe(args.audio_path, args.language, args.model)

    # Output as JSON to stdout
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
