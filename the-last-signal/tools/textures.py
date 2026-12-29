#!/usr/bin/env python3
"""Prépare les textures Poly Haven (CC0) du jeu : téléchargement, accord des couleurs, WebP, manifeste.
Lancer ensuite tools/bake.mjs, qui ajoute les matériaux calculés.
Usage : python3 tools/textures.py [dossier_cache]   (demande Pillow et numpy)
"""
import io, json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'textures')
CACHE = sys.argv[1] if len(sys.argv) > 1 else '/tmp/tls-textures'
# matériau : (texture Poly Haven, couleur moyenne visée, part de teinte conservée, répétition, quart de tour)
SETS = {
    'granite': ('castle_wall_slates', 0x77726A, .45, 1, 0),
    'rock': ('rock_face', 0x57534C, .15, 2, 0),
    'slate': ('roof_slates_02', 0x3C4147, .1, 1, 0),
    'concrete': ('concrete_wall_008', 0x74726A, .3, 1, 0),
    'concreteWet': ('concrete_floor_02', 0x4F4E49, .3, 1, 0),
    'asphalt': ('asphalt_02', 0x3C3C3B, .5, 1, 0),
    'ground': ('forrest_ground_01', 0x3A3520, .35, 1, 0),
    'gravel': ('gravel_floor', 0x625D54, .2, 1, 0),
    'bark': ('pine_bark', 0x3F362D, .35, 1, 0),
    'floorOak': ('wood_floor_worn', 0x6A543C, .1, 1, 0),
    'floorPine': ('weathered_brown_planks', 0x72604A, .2, 1, 0),
    'planksGrey': ('old_planks_02', 0x665F57, .4, 1, 1),
    'woodRaw': ('weathered_planks', 0x6A5944, .3, 1, 1),
    'woodDark': ('wood_table_worn', 0x4E3826, .15, 1, 0),
    'woodMid': ('oak_veneer_01', 0x865A33, .4, 1, 1),
    'plasterBlue': ('peeling_painted_wall', 0x7C8988, .12, 1, 0),
    'rust': ('rust_coarse_01', 0x5A3B28, .5, 1, 0),
}
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - .055)
LUM = np.array([.2126, .7152, .0722])


def fetch(asset, kind):
    path = os.path.join(CACHE, f'{asset}_{kind}_1k.jpg')
    if not os.path.exists(path):
        url = f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{asset}/{asset}_{kind}_1k.jpg'
        data = urllib.request.urlopen(url, timeout=60).read()
        Image.open(io.BytesIO(data)).verify()
        with open(path, 'wb') as f: f.write(data)
    return Image.open(path).convert('RGB')


def one(item):
    name, (asset, hexa, keep, rep, turn) = item
    diff, nor, arm = (fetch(asset, k) for k in ('diff', 'nor_gl', 'arm'))
    a = lin(np.asarray(diff, float) / 255)
    goal = lin(np.array([hexa >> 16, hexa >> 8 & 255, hexa & 255]) / 255)
    mean = a.mean((0, 1)); same = mean * (goal @ LUM) / (mean @ LUM)
    # la teinte d'origine est en partie neutralisée, puis recolorée vers la palette
    lum = (a @ LUM)[..., None] / (mean @ LUM)
    out = keep * a / mean * same + (1 - keep) * lum * goal
    diff = Image.fromarray((np.clip(srgb(np.clip(out, 0, 1)), 0, 1) * 255 + .5).astype('uint8'))
    if turn:
        diff, arm = diff.transpose(Image.ROTATE_90), arm.transpose(Image.ROTATE_90)
        n = np.asarray(nor.transpose(Image.ROTATE_90)).astype(int)
        nor = Image.fromarray(np.stack([255 - n[..., 1], n[..., 0], n[..., 2]], -1).astype('uint8'))
    w = diff.width; sheet = Image.new('RGB', (w, w * 3))
    for k, im in enumerate((diff, nor, arm)): sheet.paste(im, (0, k * w))
    sheet.save(os.path.join(OUT, f'{name}.webp'), quality=84, method=5)
    e = {'sheet': f'{name}.webp'}
    if rep != 1: e['repeat'] = rep
    return name, e


os.makedirs(CACHE, exist_ok=True); os.makedirs(OUT, exist_ok=True)
with ThreadPoolExecutor(4) as ex: man = dict(ex.map(one, SETS.items()))
with open(os.path.join(OUT, 'manifest.json'), 'w') as f: json.dump(man, f, indent=1); f.write('\n')
print(len(man), 'matériaux')
