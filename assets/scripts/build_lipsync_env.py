#!/usr/bin/env python3
"""
Portable Audio-Driven Adaptive Lip-Sync & Multi-Viseme Generator.
Uses per-phrase 88th-percentile local AGC + gamma 0.72 + 2-frame hangover so
soft or whispered lines articulate just as naturally as loud speech.

Usage:
  python build_lipsync_env.py --wav work/voice_48k.wav --phrases work/phrases.json --out public/story/audio_env.json --fps 30
"""
import argparse
import json
import os
import re
import wave
import numpy as np

BILABIALS = set("bpm")


def word_to_viseme_sequence(word: str):
    clean = re.sub(r"[^a-z]", "", word.lower())
    if not clean:
        return ["closed"]
    seq = []
    for ch in clean:
        if ch in BILABIALS:
            if len(clean) >= 4:
                seq.append("closed")
        elif ch == "a":
            seq.append("A")
        elif ch == "e":
            seq.append("E")
        elif ch == "i":
            seq.append("I")
        elif ch == "o":
            seq.append("O")
        elif ch == "u":
            seq.append("U")
        elif ch in ("s", "c", "z", "y", "j"):
            if not seq or seq[-1] != "I":
                seq.append("I")
    if not any(v in ("A", "E", "I", "O", "U") for v in seq):
        seq = ["E"]
    return seq


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--wav", required=True, help="48kHz or 16kHz mono PCM16 WAV file")
    ap.add_argument("--phrases", required=True, help="phrases.json containing totalFrames, duration, and phrases[].words[]")
    ap.add_argument("--out", required=True, help="Output audio_env.json path")
    ap.add_argument("--fps", type=int, default=30)
    args = ap.parse_args()

    meta = json.load(open(args.phrases, "r", encoding="utf-8"))
    total_frames = int(meta["totalFrames"])
    vo_duration = float(meta.get("voDuration", meta["duration"]))
    film_duration = float(meta["duration"])

    with wave.open(args.wav, "rb") as wf:
        sr = wf.getframerate()
        ch = wf.getnchannels()
        raw = wf.readframes(wf.getnframes())
    audio = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if ch > 1:
        audio = audio.reshape(-1, ch).mean(axis=1)
    spf = sr / float(args.fps)

    raw_rms = np.zeros(total_frames, dtype=np.float32)
    centroids = np.full(total_frames, 0.5, dtype=np.float32)
    for f in range(total_frames):
        s0 = int(round(f * spf))
        s1 = int(round((f + 1) * spf))
        if s0 >= len(audio):
            continue
        chunk = audio[s0 : min(s1, len(audio))]
        if len(chunk) < 4:
            continue
        raw_rms[f] = float(np.sqrt(np.mean(chunk * chunk)))
        zcr = float(np.mean(np.abs(np.diff(np.signbit(chunk).astype(np.float32)))))
        centroids[f] = min(0.95, max(0.12, zcr * 4.2))

    envelope = np.clip((raw_rms - 0.0025) / 0.06, 0.0, 1.0)
    for p in meta.get("phrases", []):
        f0 = max(0, int(p["startFrame"]) - 5)
        f1 = min(total_frames - 1, int(p["endFrame"]) + 5)
        seg = raw_rms[f0 : f1 + 1]
        active_seg = seg[seg > 0.0022]
        local_ref = float(np.percentile(active_seg, 88)) if len(active_seg) >= 3 else 0.015
        local_ref = max(0.0075, local_ref)
        noise_floor = min(0.0022, local_ref * 0.14)
        for f in range(f0, f1 + 1):
            norm_v = max(0.0, min(1.0, (float(raw_rms[f]) - noise_floor) / max(0.006, local_ref * 0.78)))
            envelope[f] = round(norm_v ** 0.72, 3)

    smoothed_env = envelope.copy()
    for f in range(1, total_frames - 1):
        if envelope[f] < 0.16 and envelope[f - 1] > 0.24 and envelope[f + 1] > 0.24:
            smoothed_env[f] = round(0.5 * (envelope[f - 1] + envelope[f + 1]), 3)
    envelope = smoothed_env

    visemes = ["closed"] * total_frames
    for p in meta.get("phrases", []):
        for w in p.get("words", []):
            f0 = max(0, int(w["startFrame"]))
            f1 = min(total_frames - 1, int(w["endFrame"]))
            span = max(1, f1 - f0 + 1)
            seq = word_to_viseme_sequence(w["word"])
            for f in range(f0, f1 + 1):
                silent_run = (
                    envelope[f] < 0.08
                    and (f == 0 or envelope[f - 1] < 0.08)
                    and (f + 1 >= total_frames or envelope[f + 1] < 0.08)
                )
                if silent_run:
                    visemes[f] = "closed"
                    continue
                rel = (f - f0) / float(span)
                visemes[f] = seq[min(len(seq) - 1, int(rel * len(seq)))]

    for f in range(total_frames):
        if visemes[f] == "closed" and envelope[f] >= 0.22:
            for off in (1, -1, 2, -2, 3, -3, 4, -4, 5, -5):
                nf = f + off
                if 0 <= nf < total_frames and visemes[nf] != "closed":
                    visemes[f] = visemes[nf]
                    break

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    with open(args.out, "w", encoding="utf-8") as fh:
        json.dump(
            {
                "fps": args.fps,
                "voDuration": round(vo_duration, 4),
                "duration": round(film_duration, 4),
                "totalFrames": total_frames,
                "envelope": [round(float(x), 3) for x in envelope],
                "centroids": [round(float(x), 3) for x in centroids],
                "visemes": visemes,
            },
            fh,
        )
    print(f"Saved adaptive lip-sync envelope ({total_frames} frames) -> {args.out}")


if __name__ == "__main__":
    main()
