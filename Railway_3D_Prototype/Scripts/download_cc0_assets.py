#!/usr/bin/env python3
"""
Download CC0 (Public Domain) HDRI and PBR textures from Poly Haven API into
Railway_3D_Prototype/Textures/ and write Documentation/asset_licenses.json.
"""
import json
import urllib.request
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
TEX_DIR = BASE / "Textures"
DOC_DIR = BASE / "Documentation"
TEX_DIR.mkdir(exist_ok=True)
DOC_DIR.mkdir(exist_ok=True)

HEADERS = {"User-Agent": "OCTOPUS-Railway-3D-Setup/1.0"}


def fetch_json(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def download_file(url, dest: Path):
    if dest.exists() and dest.stat().st_size > 1000:
        return True
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=60) as resp, open(dest, "wb") as f:
        while True:
            chunk = resp.read(65536)
            if not chunk:
                break
            f.write(chunk)
    return dest.stat().st_size > 1000


def main():
    ledger = []

    # 1. Night HDRI from Poly Haven
    hdri_candidates = ["moonlit_golf", "qwantani_night_puresky", "rogland_clear_night", "kloppenheim_02_puresky"]
    hdri_done = False
    for slug in hdri_candidates:
        try:
            meta = fetch_json(f"https://api.polyhaven.com/files/{slug}")
            hdr_url = meta.get("hdri", {}).get("2k", {}).get("hdr", {}).get("url")
            if hdr_url:
                out = TEX_DIR / f"{slug}_2k.hdr"
                download_file(hdr_url, out)
                ledger.append({"name": slug, "type": "HDRI (2K)", "license": "CC0", "source": f"https://polyhaven.com/a/{slug}", "file": out.name})
                print(f"HDRI OK: {out.name}")
                hdri_done = True
                break
        except Exception as exc:
            print(f"HDRI skip {slug}: {exc}")

    # 2. PBR Textures (Ballast gravel, Concrete sleepers/platform, Painted/Steel metal)
    tex_targets = [
        ("gravel_road", "ballast_gravel"),
        ("concrete_floor_worn_001", "concrete_slab"),
        ("metal_plate", "steel_metal"),
    ]
    for slug, prefix in tex_targets:
        try:
            meta = fetch_json(f"https://api.polyhaven.com/files/{slug}")
            for map_key, suffix in [("Diffuse", "diff"), ("Rough", "rough"), ("nor_gl", "nor")]:
                url = meta.get(map_key, {}).get("1k", {}).get("jpg", {}).get("url")
                if url:
                    out = TEX_DIR / f"{prefix}_{suffix}_1k.jpg"
                    download_file(url, out)
                    print(f"TEX OK: {out.name}")
            ledger.append({"name": slug, "type": "PBR Texture (1K)", "license": "CC0", "source": f"https://polyhaven.com/a/{slug}", "prefix": prefix})
        except Exception as exc:
            print(f"TEX skip {slug}: {exc}")

    # Also save a reusable CC0 license ledger
    ledger_path = DOC_DIR / "asset_licenses.json"
    ledger_path.write_text(json.dumps({"hdri_downloaded": hdri_done, "assets": ledger}, indent=2), encoding="utf-8")
    print(f"LEDGER SAVED: {ledger_path}")


if __name__ == "__main__":
    main()
