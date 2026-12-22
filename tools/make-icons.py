#!/usr/bin/env python3
"""Draws the logo of every Sacred Geometry page: one family, so they are all drawn here.

    python3 tools/make-icons.py                   this repo's (the hub and its pages)
    python3 tools/make-icons.py nine-square ../nine-square
                                                  another repo's, into that repo's checkout (names: REPOS below)

Each page gets favicon.svg (the tab icon, also the logo beside the page's name), favicon.png (48 px, for browsers and
search engines that do not take an SVG icon) and apple-touch-icon.png (180 px, square: the phone rounds it).
The PNG files need Playwright for Python or Node with Chromium (tools/svg-to-png.mjs).

The family: a 32 x 32 tile with corners of 32 / PHI^3, one flat ground color per repo, the figure in gold, and cream for
the one part the page is about (the yin yang turns this round: its two halves need the dark and the light, so its ground is the gold). Every figure is worked out from its page's own geometry. When you add a page, add its
drawing to REPOS (a page that lives in another repo, such as platonic, may name its own ground); keep it to two or three shapes and look at it at 16 px."""
import json, math, os, subprocess, sys

P = (1 + 5 ** .5) / 2
p = 1 / P
GOLD, CREAM = '#edbf62', '#fff6e0'
WINE, NAVY, GREEN, CLAY, INDIGO, NIGHT, TEAL, BRONZE = '#6b1f38', '#17305f', '#1d4a37', '#7d3b20', '#3b2a86', '#151537', '#0e4a57', '#6f4a06'


def f(v): return f'{v:.2f}'.rstrip('0').rstrip('.').replace('-0', '0') if abs(v) < .005 else f'{v:.2f}'.rstrip('0').rstrip('.')
def pt(q): return f'{f(q[0])} {f(q[1])}'
def poly(pts, close=True): return 'M' + 'L'.join(pt(q) for q in pts) + ('Z' if close else '')
def at(r, deg):
    """The point at radius r, deg degrees clockwise from the top."""
    a = math.radians(deg)
    return (r * math.sin(a), -r * math.cos(a))
def line(d, color, w, cap='round', join='round'):
    return f"<path d='{d}' fill='none' stroke='{color}' stroke-width='{f(w)}' stroke-linecap='{cap}' stroke-linejoin='{join}'/>"
def fill(d, color): return f"<path d='{d}' fill='{color}'/>"
def ring(r, w, color): return f"<circle r='{f(r)}' fill='none' stroke='{color}' stroke-width='{f(w)}'/>"
def dot(q, r, color): return f"<circle cx='{f(q[0])}' cy='{f(q[1])}' r='{f(r)}' fill='{color}'/>"
def arc(r, a0, a1):
    """An arc about the center, clockwise from a0 to a1 (degrees from the top)."""
    return f"M{pt(at(r, a0))}A{f(r)} {f(r)} 0 {1 if a1 - a0 > 180 else 0} 1 {pt(at(r, a1))}"


def triangle_points(R, cy=0):
    return [(0, cy - R), (R * math.sqrt(3) / 2, cy + R / 2), (-R * math.sqrt(3) / 2, cy + R / 2)]


def golden_section():
    """The hub's figure: an equilateral triangle in its circle, and its midline carried on to the circle."""
    R = 12
    y, x = -R / 4, math.sqrt(R * R - (R / 4) ** 2)
    return ring(R, 2.4, GOLD) + line(poly(triangle_points(R)), GOLD, 1.8) + line(f'M{f(-x - .6)} {f(y)}H{f(x + .6)}', CREAM, 2.6, 'butt')


def midline():
    """The triangle page: the midline MN (cut out of the solid triangle) and NP, on to the circle. MN / NP = PHI."""
    R, dx, dy = 13, -2.1, 2.6
    y, m, x = -R / 4 + dy, R * math.sqrt(3) / 4, math.sqrt(R * R - (R / 4) ** 2)
    tri = [(a + dx, b) for a, b in triangle_points(R, dy)]
    a = math.degrees(math.atan2(x, R / 4))
    s, e = at(R, a - 36), at(R, a + 26)
    bow = f'M{f(s[0] + dx)} {f(s[1] + dy)}A{f(R)} {f(R)} 0 0 1 {f(e[0] + dx)} {f(e[1] + dy)}'
    return (fill(poly(tri), GOLD) + line(bow, GOLD, 2.2) + line(f'M{f(dx - m)} {f(y)}H{f(dx + m)}', WINE, 2.6, 'butt')
            + line(f'M{f(dx + m)} {f(y)}H{f(dx + x)}', CREAM, 2.6, 'butt'))


def pentagram():
    """The pentagon page: the pentagram, tip up, with the pentagon inside it. Its corners are at PHI^2 to 1."""
    R, cy = 14, 1.2
    tips = [at(R, 72 * k) for k in range(5)]
    inner = [at(R / P ** 2, 36 + 72 * k) for k in range(5)]
    up = lambda pts: [(a, b + cy) for a, b in pts]
    return fill(poly(up([q for k in range(5) for q in (tips[k], inner[k])])), GOLD) + line(poly(up(inner)), WINE, 1.3) + fill(poly(up(inner)), CREAM)


def spiral():
    """The spiral page: a golden rectangle cut into squares, each PHI smaller, and the quarter turn in each, clockwise inward."""
    s = 26 / P; g = .4
    squares = [(0, p, 1), (0, 0, p), (p, 0, p * p)]  # x, y, side; what is left, top right, stays open for the inner turns
    to = lambda x, y: ((x - .5) * s, (y - P / 2) * s)
    cells = ''
    for x, y, side in squares:
        (a, b), d = to(x, y), side * s - 2 * g
        cells += f'M{f(a + g)} {f(b + g)}h{f(d)}v{f(d)}h{f(-d)}Z'
    ends = [(1, P), (0, p), (p, 0), (1, p * p), (1 - p ** 3, p), (p, p - p ** 4)]
    turn = 'M' + pt(to(*ends[0])) + ''.join(f'A{f(s * p ** i)} {f(s * p ** i)} 0 0 1 {pt(to(*q))}' for i, q in enumerate(ends[1:]))
    return fill(cells, GOLD) + line(turn, WINE, 3.4, 'butt') + line(turn, CREAM, 1.8)


def nine_square():
    """Nine squares and the circle x^2 + y^2 = 10 on the grid from -3 to 3."""
    u = 11.8 / 3
    g = .55
    sq = ''.join(f'M{f(i * 2 * u - u + g)} {f(j * 2 * u - u + g)}h{f(2 * u - 2 * g)}v{f(2 * u - 2 * g)}h{f(2 * g - 2 * u)}Z' for j in (-1, 0, 1) for i in (-1, 0, 1))
    return fill(sq, GOLD) + ring(math.sqrt(10) * u, 3.2, NAVY) + ring(math.sqrt(10) * u, 1.6, CREAM)


def golden_angle():
    """The golden angle, 360 / PHI^2 degrees clockwise from the top, and the rest of the turn."""
    R, G, gap = 12, 360 / P ** 2, 15
    return line(arc(R, G + gap, 360 - gap), GOLD, 2.8, 'butt') + line(f'M0 0L{arc(R, 0, G)[1:]}Z', CREAM, 2.8, 'butt')


def yin_yang():
    """The generator's own mark and colors: in a square, R = phi x the half diagonal; lobes R / 2; eyes lobe x PHI^5 / 37."""
    R = 16 * math.sqrt(2) * p
    e = R / 2 * P ** 5 / 37
    half = lambda s: f'M0 {f(-R)}A{f(R)} {f(R)} 0 0 {s} 0 {f(R)}A{f(R / 2)} {f(R / 2)} 0 0 1 0 0A{f(R / 2)} {f(R / 2)} 0 0 0 0 {f(-R)}Z'
    return fill(half(1), NIGHT) + fill(half(0), CREAM) + dot((0, -R / 2), e, NIGHT) + dot((0, R / 2), e, CREAM)


def square_labyrinth():
    """The plan in short: square walls round the center, open at the southeast corner, tied to the center by the diagonal."""
    a, b, w = 12, 6.6, 2.4
    return (line(f'M{f(a)} {f(a - 7.4)}V{f(-a)}H{f(-a)}V{f(a)}H{f(a - 7.4)}', GOLD, w, 'butt', 'miter')
            + line(f'M{f(b)} {f(b - 5.4)}V{f(-b)}H{f(-b)}V{f(b)}H{f(b - 5.4)}', GOLD, w, 'butt', 'miter')
            + line(f'M0 0L{f(a)} {f(a)}', CREAM, w, 'butt') + fill('M-2.1 -2.1H2.1V2.1H-2.1Z', CREAM))


def circular_labyrinth():
    """The plan in short: round walls about the center, each opened on the other side of the way in from the south."""
    w = 2.4
    return (line(arc(12.6, 193, 527), GOLD, w, 'butt') + line(arc(8, 143, 450), GOLD, w, 'butt') + dot((0, 0), 3, CREAM)
            + line(f'M{pt(at(12.6 + w / 2, 193))}L{pt(at(8, 193))}', GOLD, w, 'butt'))


def forms():
    """The hub of the 3D pages: a solid (an octahedron, seen from a little above) in a ring."""
    h, w = 13, 8.6
    top, bot, l, r, c = (0, -h), (0, h), (-w, -.6), (w, .6), (-2.2, 3)
    back = "<path d='M-14 0A14 5.2 0 0 1 14 0' transform='rotate(-18)' fill='none' stroke='%s' stroke-width='2.2'/>" % CREAM
    ends = [f'{f(14 * math.cos(math.radians(a)))} {f(5.2 * math.sin(math.radians(a)))}' for a in (166, 14)]
    front = "<path d='M%s' transform='rotate(-18)' fill='none' stroke='%s' stroke-width='%s'/>"
    return back + fill(poly([top, l, c]), GOLD) + fill(poly([top, c, r]), '#cf9a3c') + fill(poly([bot, l, c]), '#b27f2a') + fill(poly([bot, c, r]), '#8f621c') + front % (f'{ends[0]}A14 5.2 0 0 0 {ends[1]}', TEAL, '4.4') + front % ('-13.8 -.87A14 5.2 0 1 0 13.8 -.87', CREAM, '2.2')


def platonic():
    """The Platonic Solids page: an icosahedron seen along the axis through two opposite faces, worked out from its corners."""
    V = [(0, a, b * P) for a in (1, -1) for b in (1, -1)]
    V += [(y, z, x) for x, y, z in V] + [(z, x, y) for x, y, z in V]
    d = lambda a, b: math.dist(a, b)
    F = [(i, j, k) for i in range(12) for j in range(i) for k in range(j) if all(abs(d(V[m], V[n]) - 2) < 1e-9 for m, n in ((i, j), (j, k), (i, k)))]
    assert len(F) == 20
    n = max((tuple(sum(V[m][c] for m in t) for c in range(3)) for t in F), key=lambda v: (sum(v), v))
    L = math.hypot(*n); n = tuple(c / L for c in n)
    dot3 = lambda a, b: sum(x * y for x, y in zip(a, b))
    front = max(F, key=lambda t: sum(dot3(V[m], n) for m in t))
    g = V[front[0]]; up = tuple(a - dot3(g, n) * b for a, b in zip(g, n)); L = math.hypot(*up); up = tuple(c / L for c in up)
    right = (up[1] * n[2] - up[2] * n[1], up[2] * n[0] - up[0] * n[2], up[0] * n[1] - up[1] * n[0])
    R = max(math.hypot(dot3(v, right), dot3(v, up)) for v in V)
    q = [(dot3(v, right) * 14 / R, -dot3(v, up) * 14 / R) for v in V]
    out = ''
    for t in F:
        c = tuple(sum(V[m][i] for m in t) for i in range(3)); L = math.hypot(*c)
        if dot3(c, n) / L < .05: continue
        s = (dot3(c, up) / L) * .8 + (-dot3(c, right) / L) * .5
        color = CREAM if t == front else ('#f3cd7c' if s > .45 else GOLD if s > .1 else '#cf9a3c' if s > -.35 else '#a87527')
        out += f"<path d='{poly([q[m] for m in t])}' fill='{color}' stroke='{TEAL}' stroke-width='.9' stroke-linejoin='round'/>"
    return out


def torus():
    """The Torus page: the golden torus, R / r = PHI, seen from 60 degrees above its plane (its outline is the tube's width along
    the center line), lit from above, with the circle along the top of the tube in cream."""
    r = 14 / (P + 1); R = P * r; e = math.radians(60)
    band = lambda up, w, color: f"<ellipse cy='{f(-up * r * math.cos(e))}' rx='{f(R)}' ry='{f(R * math.sin(e))}' fill='none' stroke='{color}' stroke-width='{f(w * r)}'/>"
    return band(0, 2, '#a87527') + band(.5, 1.5, GOLD) + band(1, .42, CREAM)


def phi_checker():
    """The instrument: a golden rectangle, and across it, at the golden section of its long edge, the mark, drawn as the letter PHI."""
    w = 26; h = w * p; x = w / 2 - w * p * p; y = h / 2
    mark = lambda color, k: line(f'M{f(x)} {f(-y - 4)}V{f(y + 4)}', color, 2.4 + k, 'butt') + f"<circle cx='{f(x)}' r='4.2' fill='none' stroke='{color}' stroke-width='{f(2.4 + k)}'/>"
    return (f"<path d='M{f(-w / 2)} {f(-y)}H{f(w / 2)}V{f(y)}H{f(-w / 2)}Z' fill='none' stroke='{GOLD}' stroke-width='2.6' stroke-linejoin='round'/>"
            + mark(BRONZE, 2) + mark(CREAM, 0))


REPOS = {
    'golden-section': (WINE, {'': ('Golden Section', golden_section), 'triangle': ('The golden midline', midline), 'spiral': ('The golden spiral', spiral), 'pentagon': ('The pentagram', pentagram),
                              'platonic': ('Platonic Solids', platonic, TEAL)}),
    'nine-square': (NAVY, {'': ('Nine Square', nine_square)}),
    'golden-angle': (GREEN, {'': ('Golden Angle', golden_angle)}),
    'square-labyrinth': (CLAY, {'': ('Square Labyrinth', square_labyrinth)}),
    'circular-labyrinth': (INDIGO, {'': ('Circular Labyrinth', circular_labyrinth)}),
    'YinYangGenerator': (GOLD, {'': ('Yin Yang Generator', yin_yang)}),
    'forms': (TEAL, {'': ('Forms', forms), 'platonic-solids': ('Platonic Solids', platonic), 'torus': ('Torus', torus)}),
    'phi-checker': (BRONZE, {'': ('Phi Checker', phi_checker)}),
}


def svg(title, ground, body, rounded=True, scale=1):
    """rounded=False fills the whole square, for the phones that cut their own corners."""
    rx = f" rx='{f(32 / P ** 3)}'" if rounded else ''
    if scale != 1: body = f"<g transform='scale({scale})'>{body}</g>"
    return f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='-16 -16 32 32'><title>{title}</title><rect x='-16' y='-16' width='32' height='32'{rx} fill='{ground}'/>{body}</svg>\n"


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    repo = sys.argv[1] if len(sys.argv) > 1 else 'golden-section'
    root = sys.argv[2] if len(sys.argv) > 2 else os.path.join(here, '..')
    pages = REPOS[repo][1]
    jobs = []
    for folder, (title, draw, *own) in pages.items():
        to = lambda name: os.path.abspath(os.path.join(root, folder, name))
        body, ground = draw(), own[0] if own else REPOS[repo][0]
        with open(to('favicon.svg'), 'w') as out: out.write(svg(title, ground, body))
        jobs.append({'svg': svg(title, ground, body), 'size': 48, 'to': to('favicon.png')})
        jobs.append({'svg': svg(title, ground, body, False, .88), 'size': 180, 'to': to('apple-touch-icon.png')})
    if repo == 'phi-checker':
        # the installed web app, the browser extension and the desktop app carry the same mark (icon.ico and icon.icns: see below)
        tile, full = svg('Phi Checker', ground, body), svg('Phi Checker', ground, body, False, .72)
        with open(to('extension/icons/icon.svg'), 'w') as out: out.write(tile)
        for name, size in [('icons/icon-192.png', 192), ('icons/icon-512.png', 512), *[(f'extension/icons/icon-{n}.png', n) for n in (16, 32, 48, 128)],
                           ('desktop/src-tauri/icons/32x32.png', 32), ('desktop/src-tauri/icons/128x128.png', 128), ('desktop/src-tauri/icons/128x128@2x.png', 256), ('desktop/src-tauri/icons/icon.png', 512)]:
            jobs.append({'svg': tile, 'size': size, 'to': to(name)})
        jobs.append({'svg': full, 'size': 512, 'to': to('icons/icon-maskable-512.png')})
    subprocess.run(['node', os.path.join(here, 'svg-to-png.mjs')], input=json.dumps(jobs), text=True, check=True)
    if repo == 'phi-checker':
        from PIL import Image  # Pillow, for the two desktop containers only
        big = Image.open(to('desktop/src-tauri/icons/icon.png'))
        big.save(to('desktop/src-tauri/icons/icon.ico'), sizes=[(n, n) for n in (16, 24, 32, 48, 64, 256)])
        big.save(to('desktop/src-tauri/icons/icon.icns'))
    print(f'{repo}: {len(pages)} logo(s), {len(jobs)} PNG files')


if __name__ == '__main__':
    main()
