"""Ressources de la version Xbox : public/ -> public-xbox/. Images à la taille réellement affichée, sons à 24 kHz.

Usage : python3 tools/xbox.py   (demande Pillow et ffmpeg)
"""
import json, shutil, struct, subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent; SRC, OUT = ROOT / 'public', ROOT / 'public-xbox'
TMP = ROOT / 'node_modules' / '.xbox'  # fichiers réduits, avant regroupement

def sheet(f, o):
    """Planche de trois carrés empilés : chacun est réduit seul, sinon ils se mélangent au bord."""
    im = Image.open(f).convert('RGB'); w = im.width; n = im.height // w
    if w <= 512 or im.height != n * w: shutil.copy(f, o); return
    r = Image.new('RGB', (512, 512 * n))
    for k in range(n): r.paste(im.crop((0, k * w, w, (k + 1) * w)).resize((512, 512), Image.LANCZOS), (0, 512 * k))
    r.save(o, quality=88, method=5)

def head(f, o):
    im = Image.open(f)
    if im.width < 1024: shutil.copy(f, o); return
    im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(o, quality=90, method=5, exact=True)

def sound(f, o):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-ar', '24000', '-ac', '1', '-b:a', '48k', o], check=True)

def one(f):
    rel = f.relative_to(SRC); o = (TMP if rel.parts[0] in ('audio', 'textures') else OUT) / rel
    if rel.parts[0] == 'basis': return
    if o.exists() and o.stat().st_mtime >= f.stat().st_mtime: return
    o.parent.mkdir(parents=True, exist_ok=True)
    if rel.parts[0] == 'textures' and f.suffix == '.webp': sheet(f, o)
    elif rel.parts[0] == 'heads' and f.suffix == '.webp': head(f, o)
    elif f.suffix == '.mp3': sound(f, o)
    else: shutil.copy(f, o)

files = [f for f in SRC.rglob('*') if f.is_file()]
with ThreadPoolExecutor(4) as ex: list(ex.map(one, files))
for name, d in (('sounds', 'audio'), ('textures', 'textures')):
    at, body = {}, b''
    for f in sorted((SRC / d).rglob('*')):
        if f.is_file(): b = (TMP / f.relative_to(SRC)).read_bytes(); at[f.relative_to(SRC).as_posix()] = [len(body), len(b)]; body += b
    j = json.dumps(at, separators=(',', ':')).encode(); (OUT / (name + '.bin')).write_bytes(struct.pack('<I', len(j)) + j + body)
size = lambda d: sum(f.stat().st_size for f in d.rglob('*') if f.is_file()) / 1e6
print(f'{len(files)} fichiers : {size(SRC):.1f} Mo -> {size(OUT):.1f} Mo')
