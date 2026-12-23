# Turns the Blender renders into the three WebP files the page embeds.
from PIL import Image
import os
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), "art")
for n, q in (("toy-stage", 93), ("toy-parts", 92), ("toy-ground", 90)):
    im = Image.open(f"{here}/{n}.png"); im.save(f"{here}/{n}.webp", quality=q, method=5); print(n, im.size, os.path.getsize(f"{here}/{n}.webp") // 1024, "KB")
