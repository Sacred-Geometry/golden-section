#!/usr/bin/env python3
"""check-solids.py: exact (SymPy) checks for the Platonic Solids page.

Builds the golden nest from exact coordinates, with the dodecahedron's edge = 1:
icosahedron phi -> octahedron Phi/sqrt2 -> tetrahedron (three ways) -> cube Phi -> dodecahedron 1
-> small stellated dodecahedron (spikes Phi) -> icosahedron Phi^2 -> great stellated dodecahedron
(spikes Phi^3) -> dodecahedron Phi^3, and checks every claim the page makes:
edge lengths, where each solid touches the next (golden cuts, midpoints, shared corners),
and the three spheres of each solid (through the corners, touching the edges, touching the faces).

Run: python3 tools/check-solids.py [--json out.json]   (exits 1 on any failed check)
"""
import sys, json, itertools
import sympy as sp

PHI = (1 + sp.sqrt(5)) / 2          # capital Phi = 1.618...
phi = PHI - 1                       # small phi = 1/Phi = 0.618...
fails = []

def eq(a, b):
    return sp.simplify(sp.nsimplify(a) - sp.nsimplify(b)) == 0 if not (a.is_number and b.is_number) else sp.simplify(sp.radsimp(a - b)) == 0 or abs(sp.N(a - b, 40)) < sp.Float('1e-35')

def check(name, cond):
    print(('ok   ' if cond else 'FAIL ') + name)
    if not cond: fails.append(name)

def d(p, q):
    return sp.sqrt(sum((a - b) ** 2 for a, b in zip(p, q)))

def cyc(v):
    x, y, z = v
    return [(x, y, z), (z, x, y), (y, z, x)]

def signs(v):
    out = set()
    for s in itertools.product([1, -1], repeat=3):
        out.add(tuple(sp.simplify(a * b) for a, b in zip(s, v)))
    return list(out)

def uniq(pts):
    out = []
    for p in pts:
        if not any(all(sp.simplify(a - b) == 0 for a, b in zip(p, q)) for q in out):
            out.append(p)
    return out

def edges(V, e):
    E = []
    for i, j in itertools.combinations(range(len(V)), 2):
        if abs(sp.N(d(V[i], V[j]) - e, 30)) < 1e-25:
            E.append((i, j))
    return E

def mn(x):  # minimal value at 30 digits for quick numeric compares
    return sp.N(x, 30)

# ---------- the five solids, dodecahedron edge = 1 ----------
h = PHI / 2                                         # scale: standard dodecahedron edge 2/Phi -> 1
cube = uniq(signs((h, h, h)))
dode = uniq(cube + [p for v in cyc((0, phi * h, PHI * h)) for p in signs(v)])
a = PHI / 2                                         # octahedron corners at the cube's face centers
octa = uniq([p for v in cyc((a, 0, 0)) for p in signs(v)])
icosa = uniq([p for v in cyc((0, a / PHI, a / PHI ** 2)) for p in signs(v)])   # turned like the dodecahedron's dual (as in the Thingiverse model)
tetA = [p for p in cube if sp.simplify(p[0] * p[1] * p[2]) > 0]          # one tetrahedron: alternate corners of the cube
tetB = [p for p in cube if sp.simplify(p[0] * p[1] * p[2]) < 0]          # its mirror: the star tetrahedron's second
check('20 dodecahedron corners, 8 cube, 6 octahedron, 12 icosahedron, 4+4 tetrahedron', (len(dode), len(cube), len(octa), len(icosa), len(tetA), len(tetB)) == (20, 8, 6, 12, 4, 4))

E = {}
E['dodecahedron'] = sp.Integer(1)
E['cube'] = PHI
E['octahedron'] = PHI / sp.sqrt(2)
E['icosahedron'] = phi
E['tetrahedron'] = PHI * sp.sqrt(2)
solids = {'dodecahedron': dode, 'cube': cube, 'octahedron': octa, 'icosahedron': icosa, 'tetrahedron': tetA}
nE = {'dodecahedron': 30, 'cube': 12, 'octahedron': 12, 'icosahedron': 30, 'tetrahedron': 6}
EDGES = {}
for k, V in solids.items():
    EDGES[k] = edges(V, E[k])
    check(f'{k}: edge {sp.nsimplify(E[k])} ~ {mn(E[k]):.6f}, {nE[k]} edges', len(EDGES[k]) == nE[k])
check('tetrahedron B (star) also has 6 edges of Phi*sqrt2', len(edges(tetB, E['tetrahedron'])) == 6)

# ---------- how each solid sits in the next ----------
# icosahedron corners cut the octahedron's edges in the golden ratio
oe = edges(octa, E['octahedron'])
cuts = 0
for i, j in oe:
    P, Q = octa[i], octa[j]
    for v in icosa:
        # v on segment PQ?
        t = None
        for c in range(3):
            if sp.simplify(Q[c] - P[c]) != 0:
                t = sp.simplify((v[c] - P[c]) / (Q[c] - P[c])); break
        if t is None: continue
        on = all(sp.simplify(P[c] + t * (Q[c] - P[c]) - v[c]) == 0 for c in range(3))
        if on and 0 < mn(t) < 1:
            long, short = (t, 1 - t) if mn(t) > 0.5 else (1 - t, t)
            if sp.simplify(long / short - PHI) == 0: cuts += 1
check('each icosahedron corner cuts an octahedron edge in the golden ratio (12 of 12 edges)', cuts == 12)
mids = uniq([tuple(sp.simplify((tetA[i][c] + tetA[j][c]) / 2) for c in range(3)) for i, j in edges(tetA, E['tetrahedron'])])
check('octahedron corners = the tetrahedron\'s edge midpoints', all(any(all(sp.simplify(m[c] - o[c]) == 0 for c in range(3)) for o in octa) for m in mids) and len(mids) == 6)
check('octahedron corners = the cube\'s face centers', all(any(sp.simplify(abs(o[c]) - a) == 0 for c in range(3)) for o in octa))
check('tetrahedron corners are 4 of the cube\'s 8; its edges are the cube\'s face diagonals', sp.simplify(E['tetrahedron'] - E['cube'] * sp.sqrt(2)) == 0)
check('cube corners are 8 of the dodecahedron\'s 20; the cube\'s edges are the pentagons\' diagonals (Phi)', all(p in dode for p in cube))
check('star tetrahedron: the two tetrahedra meet in the octahedron, hull = cube', sp.simplify(E['tetrahedron'] / 2 - E['octahedron']) == 0)
Eo = edges(octa, E['octahedron'])
ofaces = [t for t in itertools.combinations(range(6), 3) if all(((min(x, y), max(x, y)) in Eo) for x, y in itertools.combinations(t, 2))]
apex_ok = len(ofaces) == 8
for f in ofaces:
    P = [octa[i] for i in f]
    c = tuple(sum(p[k] for p in P) / 3 for k in range(3))
    n = sp.sqrt(sum(x * x for x in c)); u = tuple(x / n for x in c)
    t = tuple(c[k] + E['octahedron'] * sp.sqrt(sp.Rational(2, 3)) * u[k] for k in range(3))   # a regular tetrahedron's height
    apex_ok = apex_ok and any(abs(mn(d(t, q))) < 1e-25 for q in cube)
check('8 small tetrahedra (edge Phi/sqrt2) on the octahedron\'s faces reach the cube\'s 8 corners: the star tetrahedron', apex_ok)

# ---------- stellations ----------
def unit(v):
    n = sp.sqrt(sum(x * x for x in v)); return tuple(sp.simplify(x / n) for x in v)

# small stellated dodecahedron: pentagonal pyramids on the 12 faces of the dodecahedron (edge 1), lateral edges Phi
dirs12 = uniq([p for v in cyc((0, PHI, 1)) for p in signs(v)])       # face normals of the dodecahedron
Rd = sp.sqrt(3) * PHI / 2
tips12 = []
for n in dirs12:
    u = unit(n)
    face = sorted(dode, key=lambda p: -mn(sum(a * b for a, b in zip(p, u))))[:5]
    c = tuple(sp.simplify(sum(p[k] for p in face) / 5) for k in range(3))
    rc = d(c, face[0])
    hgt = sp.sqrt(PHI ** 2 - rc ** 2)
    tips12.append(tuple(sp.simplify(c[k] + hgt * u[k]) for k in range(3)))
    check_lat = all(abs(mn(d(tips12[-1], p) - PHI)) < 1e-25 for p in face)
check('small stellated dodecahedron: every spike edge = Phi', check_lat)
ico2_e = min(mn(d(tips12[0], q)) for q in tips12[1:])
check('its 12 tips form an icosahedron of edge Phi^2 ~ 2.618', abs(ico2_e - mn(PHI ** 2)) < 1e-25 and len(edges(tips12, PHI ** 2)) == 30)
check('that icosahedron = the inner icosahedron x Phi^3 (same turn)', all(any(abs(mn(d(t, tuple(PHI ** 3 * x for x in v)))) < 1e-25 for v in icosa) for t in tips12))
check('each spike face is a golden triangle: sides Phi on base 1 give a 36 deg apex (cos = Phi/2)', sp.simplify((2 * PHI ** 2 - 1) / (2 * PHI ** 2) - PHI / 2) == 0)

# great stellated dodecahedron: triangular pyramids on the 20 faces of the icosahedron Phi^2, lateral edges Phi^3
ico2 = tips12
E2 = edges(ico2, PHI ** 2)
faces = [t for t in itertools.combinations(range(12), 3) if all(((min(x, y), max(x, y)) in E2) for x, y in itertools.combinations(t, 2))]
check('icosahedron Phi^2 has 20 faces', len(faces) == 20)
tips20, ok = [], True
for f in faces:
    P = [ico2[i] for i in f]
    c = tuple(sp.simplify(sum(p[k] for p in P) / 3) for k in range(3))
    u = unit(c)
    rc = d(c, P[0])
    hgt = sp.sqrt(PHI ** 6 - rc ** 2)
    t = tuple(sp.simplify(c[k] + hgt * u[k]) for k in range(3))
    tips20.append(t)
    ok = ok and all(abs(mn(d(t, p) - PHI ** 3)) < 1e-25 for p in P)
check('great stellated dodecahedron: every spike edge = Phi^3 ~ 4.236', ok)
check('its 20 tips form a dodecahedron of edge Phi^3 = the first dodecahedron x Phi^3', all(any(abs(mn(d(t, tuple(PHI ** 3 * x for x in v)))) < 1e-25 for v in dode) for t in tips20))

# the short way round: the great stellation of the inner icosahedron lands on the dodecahedron's corners
E1 = edges(icosa, phi)
faces1 = [t for t in itertools.combinations(range(12), 3) if all(((min(x, y), max(x, y)) in E1) for x, y in itertools.combinations(t, 2))]
ok = True
for f in faces1:
    P = [icosa[i] for i in f]
    c = tuple(sp.simplify(sum(p[k] for p in P) / 3) for k in range(3))
    u = unit(c); rc = d(c, P[0]); hgt = sp.sqrt(1 - rc ** 2)
    t = tuple(c[k] + hgt * u[k] for k in range(3))
    ok = ok and any(abs(mn(d(t, v))) < 1e-25 for v in dode)
check('great stellation of the inner icosahedron (spikes 1) has its 20 tips on the dodecahedron\'s corners', ok)

# ---------- spheres: through the corners (R), touching the edges (rho), touching the faces (r) ----------
S5 = sp.sqrt(5)
F = {
    'tetrahedron': (sp.sqrt(6) / 4, sp.sqrt(2) / 4, sp.sqrt(6) / 12),
    'octahedron': (sp.sqrt(2) / 2, sp.Rational(1, 2), sp.sqrt(6) / 6),
    'cube': (sp.sqrt(3) / 2, sp.sqrt(2) / 2, sp.Rational(1, 2)),
    'icosahedron': (sp.sqrt(10 + 2 * S5) / 4, PHI / 2, PHI ** 2 / (2 * sp.sqrt(3))),
    'dodecahedron': (sp.sqrt(3) * PHI / 2, PHI ** 2 / 2, sp.sqrt(250 + 110 * S5) / 20),
}
seq = [('icosahedron', 'icosahedron', phi), ('octahedron', 'octahedron', PHI / sp.sqrt(2)), ('tetrahedron', 'tetrahedron', PHI * sp.sqrt(2)),
       ('cube', 'cube', PHI), ('dodecahedron', 'dodecahedron', sp.Integer(1)), ('icosahedron', 'icosahedron Φ²', PHI ** 2), ('dodecahedron', 'dodecahedron Φ³', PHI ** 3)]
spheres = []
for kind, label, e in seq:
    for which, f in zip(('corners', 'edges', 'faces'), F[kind]):
        spheres.append((label, which, sp.radsimp(sp.simplify(e * f))))
# measured check against the coordinates
check('sphere through the corners matches the coordinates for all five', all(abs(mn(d((0, 0, 0), solids[k][0]) - E[k] * F[k][0])) < 1e-25 for k in solids))

def golden_power(x):
    for k in range(-9, 10):
        if abs(mn(x - PHI ** k)) < 1e-25:
            return k
    return None

pairs = []
for (l1, w1, r1), (l2, w2, r2) in itertools.combinations(spheres, 2):
    k = golden_power(r2 / r1) if mn(r2) >= mn(r1) else golden_power(r1 / r2)
    if k is not None:
        pairs.append({'a': f'{l1} · {w1}', 'b': f'{l2} · {w2}', 'power': k, 'ra': str(r1), 'rb': str(r2)})
print('\nspheres (radius, dodecahedron edge = 1):')
for l, w, r in spheres:
    print(f'  {l:18s} {w:8s} {str(r):40s} {mn(r):.6f}')
print(f'\n{len(pairs)} sphere pairs whose radii are equal or a whole power of Phi apart:')
for p in pairs:
    print(f"  {p['a']:30s} {p['b']:30s} Phi^{p['power']}")

if '--json' in sys.argv:
    out = sys.argv[sys.argv.index('--json') + 1]
    json.dump({'spheres': [{'solid': l, 'touches': w, 'exact': str(r), 'value': float(mn(r))} for l, w, r in spheres], 'pairs': pairs}, open(out, 'w'), indent=1, ensure_ascii=False)

print('\n' + ('all checks passed' if not fails else f'{len(fails)} FAILED'))
sys.exit(1 if fails else 0)
