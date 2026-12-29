# OCTOPUS — Railway 3D Prototype Video Environment

Structured Blender + Python + FFmpeg pipeline for rendering realistic nighttime 25 kV AC railway electrification and dynamic zone-control videos for the **OCTOPUS** project.

## Directory Structure
- `Software/` — Tool version audit & verification notes
- `Plugins/` — Compatible Blender extension notes & setup helpers
- `Assets/` — Downloaded CC0 3D asset packs & source references
- `Textures/` — CC0 PBR textures (ballast, concrete, brushed metal) & night HDRI
- `Models/` — Procedural & imported `.glb`/`.obj`/`.blend` railway models
- `Scripts/` — Blender Python automation, dependency verification & asset download scripts
- `Simulation/` — Zone energization logic & `.blend` starter project (`octopus_railway_starter.blend`)
- `Animation/` — Train path-following curve & wheel/pantograph animation outputs
- `Camera/` — Camera rig presets (corridor wide, train-following, substation)
- `Lighting/` — Night sky HDRI & localized OHE lighting templates
- `Rendering/` — Individual preview PNG frames & render settings
- `Video_Output/` — FFmpeg-encoded MP4 preview videos
- `Documentation/` — Setup report, asset license ledger & README

## Quick Verification
Run:
```powershell
python Scripts/verify_environment.py
```

## Build & Render Starter Scene
```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python Scripts/build_octopus_scene.py
```
