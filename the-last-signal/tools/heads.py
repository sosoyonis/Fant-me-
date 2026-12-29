"""Fabrique public/heads/*.json et *.webp : têtes et mains réalistes des trois personnages.
Source : données MakeHuman, CC0 1.0 (paquet npm ara3d-data).
Usage : python3 -I tools/heads.py <dossier « assets » d'ara3d-data> <dossier public/heads> [noms à refaire]"""
import base64, gzip, json, os, struct, sys
import numpy as np
from PIL import Image, ImageFilter

A, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
def pack(f):
    d = gzip.open(f'{A}/{f}.pack').read(); n = struct.unpack('<I', d[4:8])[0]; j = json.loads(d[8:8 + n]); T = dict(Uint32Array='<u4', Uint16Array='<u2', Uint8Array='u1', Float32Array='<f4')
    return j['meta'], {a['name']: np.frombuffer(d, T[a['type']], a['length'], 8 + n + a['offset']) for a in j['arrays']}
BM, B = pack('base'); TM, TA = pack('targets'); BASE = B['positions'].reshape(-1, 3).astype(float); FV = B['faceVerts'].reshape(-1, 4); FU = B['faceUVs'].reshape(-1, 4); UV = B['uvs'].reshape(-1, 2).astype(float); BONES = [b if isinstance(b, str) else b.get('name') for b in BM['bones']]
def target(n):
    o, c, s = TM['targets'][n]; cum = lambda v: np.cumsum(v.astype(np.int64)) & 65535; f = lambda a: cum(TA[a + 'lo'][o:o + c].astype(np.int64) | (TA[a + 'hi'][o:o + c].astype(np.int64) << 8)).astype(np.uint16).astype(np.int16) * s  # valeurs différentielles
    d = np.zeros_like(BASE); d[cum(TA['idx'][o:o + c])] = np.stack([f('x'), f('y'), f('z')], 1); return d
def morph(l):
    d = np.zeros_like(BASE)
    for k, w in l.items():
        for n in ([k.replace('*', s) for s in ('l', 'r')] if '*' in k else [k.replace('@', s) for s in ('left', 'right')] if '@' in k else [k]): d += target(n) * w
    return d
def macro(g, old, muscle, weight):
    l = {}
    for a, k in (('old', old), ('young', 1 - old)):
        l[f'macrodetails/caucasian-{g}-{a}'] = k
        for m, km in muscle.items():
            for w, kw in weight.items(): l[f'macrodetails/universal-{g}-{a}-{m}muscle-{w}weight'] = k * km * kw
    return l
E = 'expression/units/caucasian/'
WHO = {
    'yvon': dict(skin='old_caucasian_male', eye='grey', brow='eyebrow009', lash='eyelashes01', hair=None, beard=True, m={**macro('male', .72, {'average': .7, 'min': .3}, {'average': .6, 'min': .4}), 'head/head-rectangular': .35, 'cheek/*-cheek-volume-decr': .55, 'cheek/*-cheek-bones-incr': .5, 'nose/nose-hump-incr': .5, 'nose/nose-scale-vert-incr': .3, 'nose/nose-volume-incr': .25, 'eyes/*-eye-bag-incr': .6, 'eyes/*-eye-eyefold-angle-down': .5, 'mouth/mouth-angles-down': .5, 'mouth/mouth-laugh-lines-in': .5, 'forehead/forehead-temple-decr': .3, E + 'eyebrows-@-down': .25}),
    'herve': dict(skin='middleage_caucasian_male', eye='brown', brow='eyebrow010', lash='eyelashes01', hair=None, stubble=.55, m={**macro('male', .42, {'average': 1}, {'average': .45, 'max': .55}), 'head/head-square': .4, 'head/head-fat-incr': .3, 'chin/chin-width-incr': .4, 'neck/neck-double-incr': .35, 'nose/nose-width2-incr': .35, 'nose/nose-volume-incr': .3, 'eyes/*-eye-height2-decr': .25, 'eyes/*-eye-bag-incr': .35, 'mouth/mouth-lowerlip-volume-decr': .3, 'mouth/mouth-upperlip-volume-decr': .35, 'mouth/mouth-laugh-lines-in': .35, E + 'eyebrows-@-down': .35, E + 'mouth-corner-puller': .12}),
    'elise': dict(skin='young_caucasian_female', eye='bluegreen', brow='eyebrow001', lash='eyelashes02', hair='long01', tired=True, m={**macro('female', .12, {'average': .6, 'min': .4}, {'average': .5, 'min': .5}), 'head/head-oval': .4, 'eyes/*-eye-bag-incr': .35, 'cheek/*-cheek-volume-decr': .25, 'nose/nose-scale-horiz-decr': .15, E + 'eyebrows-@-inner-up': .3, E + 'mouth-corner-puller': -.1}),
    # Rencontres du premier chapitre
    'stop': dict(skin='young_caucasian_female', eye='brown', brow='eyebrow001', lash='eyelashes02', hair='bob02', m={**macro('female', .2, {'average': .8, 'max': .2}, {'average': .8, 'max': .2}), 'head/head-round': .4, 'nose/nose-volume-incr': .25, 'mouth/mouth-lowerlip-volume-incr': .2, 'chin/chin-width-incr': .2, E + 'eyebrows-@-down': .2}),
    'loic': dict(skin='middleage_caucasian_male', eye='bluegreen', brow='eyebrow009', lash='eyelashes01', hair=None, stubble=.35, smile={E + 'mouth-corner-puller': 1.25, E + 'mouth-elevation': .25, E + 'eye-@-opened-up': .3, E + 'eyebrows-@-up': .45}, m={**macro('male', .55, {'average': .8, 'min': .2}, {'average': .5, 'max': .5}), 'head/head-round': .6, 'cheek/*-cheek-volume-incr': .4, 'nose/nose-volume-incr': .4, 'mouth/mouth-laugh-lines-in': .3, E + 'eyebrows-@-inner-up': .35, E + 'mouth-corner-puller': .45}),
}
if len(sys.argv) > 3: WHO = {k: WHO[k] for k in sys.argv[3:]}
BLINK = morph({E + 'eye-@-closure': 1}); FEAR = morph({E + 'mouth-open': 1, E + 'eye-@-opened-up': 1, E + 'eyebrows-@-up': .5, E + 'mouth-depression': .5, E + 'nose-depression': .3}); TALK = morph({E + 'mouth-open': .42})

def proxy(f, P):
    m, a = pack('proxies/' + f); r = a['refs'].reshape(-1, 3); w = a['weights'].reshape(-1, 3); s = [abs(P[i][k] - P[j][k]) / d for k, (i, j, d) in enumerate(m['scale'])]
    s = [s[0], s[1], s[2]]; return (P[r] * w[..., None]).sum(1) + a['offsets'].reshape(-1, 3) * s, a
# Forme des « scale » : une paire de sommets par axe x, y, z
def normals(P, quads):
    n = np.zeros_like(P); a, b, c, d = (P[quads[:, i]] for i in range(4)); f = np.cross(c - a, d - b)
    for i in range(4): np.add.at(n, quads[:, i], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
def split(q, qu):
    """Sommets uniques (position, uv) et triangles."""
    key, inv = np.unique(np.stack([q.reshape(-1), qu.reshape(-1)], 1), axis=0, return_inverse=True); f = inv.reshape(-1, 4); t = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]); t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; return key[:, 0], key[:, 1], t
def quads(a): return a['faceVerts'].reshape(-1, 4), a['faceUVs'].reshape(-1, 4), a['uvs'].reshape(-1, 2).astype(float)
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
def part(pos, nrm, uv, tri, q=20000, **morphs):
    assert np.abs(pos).max() * q < 32767 and len(pos) < 65536; o = dict(n=len(pos), q=q, p=b64(np.round(pos * q).astype('<i2')), nr=b64(np.round(np.clip(nrm, -1, 1) * 127).astype('i1')), uv=b64(np.round(np.clip(uv, 0, 1) * 65535).astype('<u2')), i=b64(tri.astype('<u2')))
    for k, v in morphs.items():
        if np.abs(v).max() > 2e-4: o['m_' + k] = b64(np.round(v * q).astype('<i2'))
    return o
W = np.zeros((len(BASE), len(BONES))); off = B['wOff'].astype(int)
for v in range(len(BASE)): W[v, B['wBone'][off[v]:off[v + 1]]] = B['wVal'][off[v]:off[v + 1]]
hand = {s: W[:, [i for i, b in enumerate(BONES) if b.endswith('.' + s) and b.startswith(('wrist', 'finger', 'metacarpal'))]].sum(1) for s in 'LR'}
# Îlots de texture
par = np.arange(len(UV))
def find(x):
    while par[x] != x: par[x] = par[par[x]]; x = par[x]
    return x
for f in FU:
    r = find(f[0])
    for k in f[1:]: par[find(k)] = r
ISL = np.array([find(f[0]) for f in FU])

for who, c in WHO.items():
    P = BASE + morph(c['m']); J = lambda n: P[BM['joints'][n]].mean(0); N = normals(P, FV)
    eL, eR = J('eye.L____head'), J('eye.R____head'); eye = (eL + eR) / 2; S = 0.032 / ((eL[0] - eR[0]) / 2); S = 0.1 * (0.5 + 0.5 * S / 0.1); T = lambda p: (p - eye) * S  # repère : milieu des yeux
    head = np.where((P[FV][..., 1].min(1) > eye[1] - 0.215 / S) & (np.abs(P[FV][..., 0]).max(1) < 0.115 / S))[0]
    hf = {s: np.where((hand[s][FV] > .35).all(1))[0] for s in 'LR'}
    # Planche : visage en pleine définition, mains dessous, reste réduit
    use = np.concatenate([head, hf['L'], hf['R']]); im = Image.open(f"{A}/textures/skin_{c['skin']}.jpg").convert('RGB'); R = im.width; box = {}
    for i in np.unique(ISL[use]): u = UV[FU[use][ISL[use] == i]].reshape(-1, 2); box[i] = [u[:, 0].min() * R, (1 - u[:, 1].max()) * R, u[:, 0].max() * R, (1 - u[:, 1].min()) * R]
    order = sorted(box, key=lambda i: -(box[i][2] - box[i][0]) * (box[i][3] - box[i][1])); Wd = 1024; atlas = Image.new('RGB', (Wd, 2048), tuple(int(v) for v in np.array(im)[int(R * .55), int(R * .9)])); x = y = row = 0; place = {}
    for n, i in enumerate(order):
        b = box[i]; pad = 6; k = 1.25 if n == 0 else .8 if (b[1] > .8 * R and b[0] < .77 * R) else .35; q = [max(0, b[0] - pad), max(0, b[1] - pad), min(R, b[2] + pad), min(R, b[3] + pad)]; w, h = int((q[2] - q[0]) * k), int((q[3] - q[1]) * k)
        if x + w > Wd: x = 0; y += row; row = 0
        atlas.paste(im.resize((w, h), Image.LANCZOS, box=q), (x, y)); place[i] = (q, k, x, y); x += w; row = max(row, h)
    H = y + row; H += -H % 4; atlas = atlas.crop((0, 0, Wd, H))
    def uvmap(uvi, isl): u = UV[uvi]; px = np.stack([u[:, 0] * R, (1 - u[:, 1]) * R], 1); q, k, X, Y = (np.array([place[i][j] if j else place[i][0][:2] for i in isl]) for j in range(4)); p = (px - q) * k[:, None] + np.stack([X, Y], 1); return np.stack([p[:, 0] / Wd, 1 - p[:, 1] / H], 1)
    vi, ui, tr = split(FV[head], FU[head]); isl = np.array([find(k) for k in ui]); huv = uvmap(ui, isl); hp = T(P[vi])
    # Zone de barbe : sous les pommettes et le nez, hors lèvres, devant l'oreille
    mouth = T(J('oris05____tail')); chin = T(J('jaw____tail')); lipY = T((J('oris05____tail') + J('oris01____tail')) / 2)[1]
    st = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1))
    def beard(p):
        ax = np.abs(p[:, 0]); top = lipY + .0185 + np.maximum(0, ax - .02) * .62; lips = np.exp(-((ax / .027) ** 4 + ((p[:, 1] - lipY) / .0085) ** 4)); return st(0, .01, top - p[:, 1]) * (1 - lips) * st(-.13, -.105, p[:, 1]) * st(-.052, -.03, p[:, 2])
    big = isl == order[0]; col = np.asarray(atlas).astype(float); px = (huv * [Wd, H]).astype(int); mask = np.zeros((H, Wd)); wrinkle = None
    def raster(val):
        """Interpole une valeur de sommet dans la planche."""
        o = np.zeros((H, Wd)); g = np.stack([huv[:, 0] * Wd, (1 - huv[:, 1]) * H], 1)
        for t in tr:
            if not big[t].all(): continue
            a, b, d = g[t]; lo = np.floor(np.minimum(np.minimum(a, b), d)).astype(int); hi = np.ceil(np.maximum(np.maximum(a, b), d)).astype(int) + 1; lo = np.maximum(lo, 0); hi = np.minimum(hi, [Wd, H]); D = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1])
            if abs(D) < 1e-6 or (hi <= lo).any(): continue
            X, Y = np.meshgrid(np.arange(lo[0], hi[0]) + .5, np.arange(lo[1], hi[1]) + .5); u = ((X - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (Y - a[1])) / D; v = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / D; ok = (u >= -.02) & (v >= -.02) & (u + v <= 1.02); o[lo[1]:hi[1], lo[0]:hi[0]][ok] = (val[t[0]] * (1 - u - v) + val[t[1]] * u + val[t[2]] * v)[ok]
        return o
    rng = np.random.default_rng(3); grain = np.asarray(Image.fromarray((rng.random((H, Wd)) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(.7))) / 255.; grain = (grain - grain.mean()) / grain.std(); soft = np.asarray(Image.fromarray((rng.random((H // 24 + 2, Wd // 24 + 2)) * 255).astype('u1')).resize((Wd, H), Image.BICUBIC)) / 255.
    if c.get('stubble'): m = raster(beard(hp)) * c['stubble'] * (.65 + .5 * soft); dots = np.clip(.45 + .55 * grain, 0, 1.4); col *= 1 - (m * dots)[..., None] * [.52, .47, .42]
    if c.get('beard'): m = raster(beard(hp)); col *= 1 - m[..., None] * .35
    if c.get('tired'):
        ex = np.abs(hp[:, 0]) - .032; k = raster(np.exp(-((ex / .02) ** 2 + ((hp[:, 1] + .012) / .009) ** 2))); col *= 1 - k[..., None] * [.16, .24, .2]; s = np.clip(raster(st(.62, .8, np.sin(hp[:, 0] * 90 + 1) * .5 + .5) * (hp[:, 1] < -.01)) * soft * 1.3 - .45, 0, 1); col = col * (1 - s[..., None] * .3) + np.array([70, 55, 44]) * s[..., None] * .3
    if 'female' not in c['skin']: col *= [1.0, .955, .93]
    im2 = Image.fromarray(np.clip(col, 0, 255).astype('u1')); im2.save(f'{OUT}/{who}.webp', quality=88, method=6)
    # Relief : rides et pores tirés de la photo
    L = np.asarray(im2.convert('L')).astype(float); bl = lambda r: np.asarray(im2.convert('L').filter(ImageFilter.GaussianBlur(r))).astype(float); h = np.clip(bl(1) - bl(7), -18, 18) * (.085 if 'female' not in c['skin'] else .05) + np.clip(L - bl(2), -9, 9) * .05 + grain * .07; gy, gx = np.gradient(h); n = np.stack([-gx, gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); Image.fromarray(((n * .5 + .5) * 255).round().astype('u1')).save(f'{OUT}/{who}_n.webp', quality=82, method=6)
    TERROR = morph(c['smile']) if 'smile' in c else FEAR  # promeneur : un sourire figé à la place de l'effroi
    Q = {'head': part(hp, N[vi], huv, tr, blink=BLINK[vi] * S, terror=TERROR[vi] * S, talk=TALK[vi] * S)}
    if c.get('beard'):
        bm = beard(hp); keep = tr[(bm[tr] > .02).any(1) & big[tr].all(1)]; un, inv = np.unique(keep, return_inverse=True); kt = inv.reshape(-1, 3); LAY = 14; p0, n0, m0 = hp[un], N[vi][un], bm[un]; ps, ns, us, ts, ms, ts2 = [], [], [], [], [], []; ang = np.arctan2(p0[:, 0], p0[:, 2] + .03); u0 = np.stack([ang * 1.1 / np.pi + .5, (p0[:, 1] + .16) * 5.2], 1); lng = .008 + .03 * st(-.045, -.1, p0[:, 1]) * st(.075, .03, np.abs(p0[:, 0]))
        for k in range(LAY): f = (k + .5) / LAY; ps.append(p0 + n0 * (lng * f * .62)[:, None] * [1, .4, 1] + np.array([0, -1, .1]) * (lng * f ** 1.6)[:, None]); ns.append(n0); us.append(np.stack([u0[:, 0], u0[:, 1]], 1)); ts.append(kt + k * len(un)); ms.append(m0 * 1.0 - f * .92); ts2.append(TERROR[vi][un] * S)
        Q['beard'] = part(np.concatenate(ps), np.concatenate(ns), np.concatenate(us), np.concatenate(ts), terror=np.concatenate(ts2), talk=np.concatenate([TALK[vi][un] * S] * LAY)); Q['beard']['a'] = b64(np.round(np.clip(np.concatenate(ms), 0, 1) * 255).astype('u1'))
    for key, f, tex in (('brow', 'eyebrows_' + c['brow'], 'eyebrows_' + c['brow']), ('lash', 'eyelashes_' + c['lash'], 'eyelashes_' + c['lash']), ('teeth', 'teeth_teeth_base', 'teeth_teeth_base'), ('hair', 'hair_' + str(c['hair']), 'hair_' + str(c['hair']))):
        if key == 'hair' and not c['hair']: continue
        p, a = proxy(f, P); q, qu, uv = quads(a); a1, a2, t = split(q, qu); nn = normals(p, q); mo = {k: ((proxy(f, P + d)[0] - p) * S)[a1] for k, d in (('blink', BLINK), ('terror', TERROR), ('talk', TALK))}; Q[key] = part(T(p[a1]), nn[a1], uv[a2], t, q=10000, **({} if key == 'hair' else mo))
        i = Image.open(f'{A}/textures/{tex}.png').convert('RGBA')
        if key == 'brow': t = np.asarray(i).astype(float); g = t[..., :3].mean(-1, keepdims=True); t[..., :3] = np.clip(np.array(dict(yvon=(150, 143, 132), herve=(74, 56, 44), elise=(66, 44, 33), stop=(58, 40, 32), loic=(110, 92, 74))[who]) * (.7 + g / 90), 0, 255); i = Image.fromarray(t.astype('u1'), 'RGBA')
        i.resize((1024, 1024) if key == 'hair' else (256, 256) if key == 'teeth' else (512, 512), Image.LANCZOS).save(f'{OUT}/{who}_{key}.webp' if key != 'teeth' else f'{OUT}/teeth.webp', quality=84, method=6, exact=True)
    p, a = proxy('eyes_high-poly', P); q, qu, uv = quads(a); nn = normals(p, q)
    for s, cen in (('L', eL), ('R', eR)):
        k = ((p[q][..., 0].mean(1) > 0) == (s == 'L')) & ~((uv[qu][..., 0].mean(1) > .87) & (uv[qu][..., 1].mean(1) < .13));  # sans la cornée transparente
        a1, a2, t = split(q[k], qu[k]); ce = (p[a1].min(0) + p[a1].max(0)) / 2; o = part((p[a1] - ce) * S, nn[a1], uv[a2], t, q=100000); o['at'] = [round(float(v), 5) for v in T(ce)]; Q['eye' + s] = o
    Image.open(f"{A}/textures/eyes_{c['eye']}.png").convert('RGBA').resize((512, 512), Image.LANCZOS).save(f'{OUT}/{who}_eye.webp', quality=88, method=6)
    # Mains : ramenées au poignet, doigts vers le bas, pouce devant, légèrement repliées
    for s in 'LR':
        wr = J(f'wrist.{s}____head'); d = J(f'finger3-1.{s}____head') - wr; d /= np.linalg.norm(d); th = J(f'finger2-1.{s}____head') - J(f'finger5-1.{s}____head'); th -= d * th.dot(d); th /= np.linalg.norm(th); pn = np.cross(d, th); sg = 1 if s == 'L' else -1; D = np.array([.015 * sg, -.13, .02]); D /= np.linalg.norm(D); Z = np.array([0, 0, 1.]) - D * D[2]; Z /= np.linalg.norm(Z); X = np.cross(D, Z)
        a1, a2, t = split(FV[hf[s]], FU[hf[s]]); r = P[a1] - wr; nr = N[a1]; l, w, e = r @ d, r @ th, r @ pn; nl, nw, ne = nr @ d, nr @ th, nr @ pn; kn = np.linalg.norm(J(f'finger3-1.{s}____head') - wr) * .95; g = np.maximum(0, l - kn); inn = -1 if s == 'L' else 1
        inn *= 1 if np.dot(X, [1, 0, 0]) > 0 else -1; rad = .95; an = g / rad * (.8 + .25 * st(.2, -.4, w)); co, si = np.cos(an), np.sin(an); l2 = np.where(g > 0, kn + rad * si, l); e2 = np.where(g > 0, inn * rad * (1 - co) + e * co, e); l2 = l2 - np.where(g > 0, inn * e * si, 0); n1, n2 = nl * co - ne * inn * si, nl * inn * si + ne * co
        Q['hand' + s] = part((l2[:, None] * D + w[:, None] * Z + e2[:, None] * X) * S, n1[:, None] * D + nw[:, None] * Z + n2[:, None] * X, uvmap(a2, np.array([find(k) for k in a2])), t)
    json.dump(Q, open(f'{OUT}/{who}.json', 'w'), separators=(',', ':')); print(who, 'échelle', round(S, 4), 'planche', atlas.size, 'sommets', {k: v['n'] for k, v in Q.items()}, 'bouche', mouth.round(3), 'menton', chin.round(3), 'haut', hp[:, 1].max().round(3), 'arrière', hp[:, 2].min().round(3))
# Mèches de barbe : hauteur de poil dans l'alpha
rng = np.random.default_rng(5); n = 512; al = np.zeros((n, n)); val = np.zeros((n, n))
for _ in range(34000): x, y = rng.integers(0, n, 2); h = .45 + .55 * rng.random(); v = .55 + .45 * rng.random(); ys = np.arange(y, y + rng.integers(3, 7)) % n; al[ys, x] = np.maximum(al[ys, x], h); val[ys, x] = v
val = np.where(val > 0, val, .6); o = np.stack([val * 205, val * 198, val * 186, al * 255], -1).astype('u1'); Image.fromarray(o, 'RGBA').save(f'{OUT}/beard.png')
