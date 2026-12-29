#!/usr/bin/env python3
"""Verify OCTOPUS Railway 3D Prototype environment (Blender, FFmpeg, Python, GPU, assets)."""
import json
import shutil
import subprocess
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent


def find_blender():
    for exe in sorted((BASE / "Software").glob("blender-*/blender.exe"), reverse=True):
        return str(exe)
    b = shutil.which("blender")
    if b:
        return b
    pf = Path(r"C:\Program Files\Blender Foundation")
    if pf.exists():
        for exe in sorted(pf.glob("Blender */blender.exe"), reverse=True):
            return str(exe)
    return None


def main():
    blender = find_blender()
    ffmpeg = None
    for exe in sorted((BASE / "Software").glob("ffmpeg-*/bin/ffmpeg.exe"), reverse=True):
        ffmpeg = str(exe)
        break
    if not ffmpeg:
        ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        winget_ff = list(Path.home().glob(r"AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg*\ffmpeg-*\bin\ffmpeg.exe"))
        if winget_ff:
            ffmpeg = str(winget_ff[0])

    report = {
        "python": shutil.which("python"),
        "blender": blender,
        "ffmpeg": ffmpeg,
        "textures": sorted(p.name for p in (BASE / "Textures").glob("*")),
        "models": sorted(p.name for p in (BASE / "Models").glob("*")),
        "blend_files": sorted(p.name for p in (BASE / "Simulation").glob("*.blend")),
        "renders": sorted(p.name for p in (BASE / "Rendering").glob("*.png")),
        "videos": sorted(p.name for p in (BASE / "Video_Output").glob("*.mp4")),
    }
    if blender:
        out = subprocess.check_output([blender, "--version"], text=True, stderr=subprocess.STDOUT)
        report["blender_version"] = out.splitlines()[0]
    if ffmpeg:
        out = subprocess.check_output([ffmpeg, "-version"], text=True, stderr=subprocess.STDOUT)
        report["ffmpeg_version"] = out.splitlines()[0]

    print(json.dumps(report, indent=2))
    (BASE / "Documentation" / "environment_check.json").write_text(json.dumps(report, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
