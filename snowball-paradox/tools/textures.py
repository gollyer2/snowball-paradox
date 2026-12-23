"""Encode original environment textures, preserving resolution and composition."""
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[1]
for image in (root/'paintings').glob('winter*.png'):
    with Image.open(image) as painting:
        painting.save(root/'public'/image.with_suffix('.webp').name,quality=94,method=5)
