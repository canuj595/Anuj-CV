"""Turn an AI-generated couple clip into a transparent WebM for the invitation.

Usage:  python scripts/matte_video.py <clip.mp4> public/couple/couple.webm
Needs:  pip install "rembg[cpu]" pillow numpy   and ffmpeg on PATH.

Then set "media.coupleVideo": "couple/couple.webm" in your config. The clip
plays in the couple's position (layout.*) starting at media.coupleVideoStartSeconds.
Generate the clip at 9:16 or 3:4, full-length couple, plain background, 6-14 s.
"""
import os, subprocess, sys, tempfile, glob
from PIL import Image
from rembg import remove, new_session

src, out = sys.argv[1], sys.argv[2]
fps = subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                               'stream=r_frame_rate', '-of', 'csv=p=0', src]).decode().strip() or '30'
session = new_session('isnet-general-use')
with tempfile.TemporaryDirectory() as tmp:
    subprocess.check_call(['ffmpeg', '-v', 'error', '-i', src, os.path.join(tmp, 'f%05d.png')])
    frames = sorted(glob.glob(os.path.join(tmp, 'f*.png')))
    for i, f in enumerate(frames):
        remove(Image.open(f).convert('RGB'), session=session).save(f)
        print(f'\rmatting {i + 1}/{len(frames)}', end='', flush=True)
    print()
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-framerate', fps, '-i', os.path.join(tmp, 'f%05d.png'),
                           '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '24', '-auto-alt-ref', '0', out])
print('saved', out)
