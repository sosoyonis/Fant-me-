"""Sous-titres ASS mot à mot : gros, contour noir, zoom d'apparition, mots importants colorés, hors zones d'interface."""
import json, re, unicodedata
PLAT = lambda w: re.sub(r"[^\w]", "", w.lower())
ENTETE = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: M,Montserrat Black,128,&H00FFFFFF,&H00FFFFFF,&H00000000,&H90000000,0,0,0,0,100,100,-1,0,1,9,4,5,60,60,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
h = lambda t: "%d:%02d:%05.2f" % (t // 3600, t % 3600 // 60, t % 60)


def groupes(mots):
    """regroupe les petits mots avec le suivant (1 à 3 mots, 11 lettres), jamais par-dessus une ponctuation"""
    G, c = [], []
    for i, m in enumerate(mots):
        if not c or (len(" ".join(x[0] for x in c + [m])) <= 11 and not re.search(r"[.,:!?]$", c[-1][0]) and len(PLAT(c[-1][0])) <= 3 and len(c) < 3):
            c.append(m)
        else:
            G.append(c)
            c = [m]
    return G + [c]


def ass(mots, importants, fin, y=1350, special=None):
    L, G = [], groupes(mots)
    for i, g in enumerate(G):
        a, b = g[0][1], min(G[i + 1][0][1] if i + 1 < len(G) else fin, g[-1][2] + .35)
        cle = any(PLAT(w[0]) in importants for w in g)
        txt = re.sub(r"[.,:]+$", "", " ".join(w[0] for w in g)).strip()
        if special and special[0] <= a < special[1]:                            # réplique signature : plus gros, incliné, or puis blanc
            s = 122 if len(txt) > 7 else 142
            L.append("Dialogue: 1,%s,%s,M,,0,0,0,,{\\an5\\pos(540,%d)\\bord13\\c&H2EC4FF&\\fscx40\\fscy40\\frz%d\\t(0,90,\\fscx%d\\fscy%d)\\t(90,170,\\fscx%d\\fscy%d)\\t(170,420,\\frz%d)}%s" % (h(a), h(max(b, a + .1)), y - 20, -9 if i % 2 else 9, s + 22, s + 22, s, s, -4 if i % 2 else 4, txt.upper()))
            continue
        L.append("Dialogue: 0,%s,%s,M,,0,0,0,,{\\an5\\pos(540,%d)%s\\fscx72\\fscy72\\t(0,70,\\fscx%d\\fscy%d)\\t(70,140,\\fscx%d\\fscy%d)}%s" % (
            h(a), h(max(b, a + .1)), y, "\\c&H2EC4FF&" if cle else "", *((122, 122, 112, 112) if cle else (107, 107, 100, 100)), txt))
    return ENTETE + "\n".join(L) + "\n"
