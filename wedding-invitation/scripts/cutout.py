"""Cut a couple out of a photo for the invitation.

Usage:  python scripts/cutout.py <photo.jpg> public/couple/couple.png
Needs:  pip install "rembg[cpu]" pillow numpy   (downloads a ~180 MB model once)

Removes the background, removes coloured spill (e.g. a green wall) from the
edges, trims empty space and saves a transparent PNG.
"""
import sys
import numpy as np
from PIL import Image, ImageFilter
from rembg import remove, new_session

src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
cut = remove(im, session=new_session("isnet-general-use"), alpha_matting=True,
             alpha_matting_foreground_threshold=240,
             alpha_matting_background_threshold=15, alpha_matting_erode_size=8)
a = np.asarray(cut).astype(np.float32)
rgb, alpha = a[..., :3], a[..., 3]
# Despill: no channel may exceed the mean of the other two by much on soft edges.
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
edge = (alpha < 250)[..., None]
lim_g = np.minimum(g, (r + b) / 2 + 6)
rgb[..., 1] = np.where(edge[..., 0], lim_g, g)
# Slightly harden the alpha so faint halos disappear.
alpha = np.clip((alpha - 18) * 255.0 / (255 - 18), 0, 255)
# Soften blocky matting artefacts on the edge only (interior stays crisp).
soft = np.asarray(Image.fromarray(alpha.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6))).astype(np.float32)
alpha = np.where((alpha > 0) & (alpha < 255) | (soft < 250) & (soft > 5), soft, alpha)
res = Image.fromarray(np.dstack([rgb, alpha]).astype(np.uint8), "RGBA")
bbox = res.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
res = res.crop(bbox)
if res.height > 1800:
    res = res.resize((round(res.width * 1800 / res.height), 1800), Image.LANCZOS)
res.save(out, optimize=True)
print("saved", out, res.size)
