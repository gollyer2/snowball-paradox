"""Encode original environment textures, preserving resolution and composition."""
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[1]
for image in (root/'paintings').glob('*.png'):
    target=root/'public'/image.with_suffix('.webp').name
    if target.exists() and target.stat().st_mtime >= image.stat().st_mtime:continue
    with Image.open(image) as painting:
        painting.save(target,quality=94,method=5)
