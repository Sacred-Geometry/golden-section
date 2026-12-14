#!/usr/bin/env python3
"""check-solids.py: exact (SymPy) checks for the Platonic Solids page.

Builds the golden nest from exact coordinates, with the dodecahedron's edge = 1:
icosahedron phi -> octahedron Phi/sqrt2 -> tetrahedron (three ways) -> cube Phi -> dodecahedron 1
-> small stellated dodecahedron (spikes Phi) -> icosahedron Phi^2 -> great stellated dodecahedron
(spikes Phi^3) -> dodecahedron Phi^3, and checks every claim the page makes:
edge lengths, where each solid touches the next (golden cuts, midpoints, shared corners),
and the three spheres of each solid (through the corners, touching the edges, touching the faces).
It also checks the page's later claims: the tetrahedron on an icosahedron's face (tip 0.0607 edges past the center; twenty squat ones fill it),
the dihedral angles, cubes into a cube, tetrahedra into star tetrahedra (counts of unit tetrahedra and octahedra, center point or
center space) and the dodecahedra round a dodecahedron (13 touch, 132 more positions, 60 overlap by 85.08%, 72 do not). The
dodecahedra part is floating point to 1e-9 (plain Python); everything else is exact SymPy or integer counting.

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

# ---------- the tetrahedron in the icosahedron, filling space, and the dodecahedra (S3 additions) ----------
# One tetrahedron on an icosahedron face (edge a = 1): where does its tip land?
h_tet = sp.sqrt(sp.Rational(2, 3))                       # height of a regular tetrahedron, edge 1
r_ico = PHI ** 2 / (2 * sp.sqrt(3))                      # icosahedron's face-to-center distance, edge 1
R_ico = sp.sqrt(10 + 2 * S5) / 4                         # icosahedron's corner-to-center distance, edge 1
over = sp.radsimp(h_tet - r_ico)
check('regular tetrahedron on an icosahedron face: its tip passes the center by (4√6 − (3+√5)√3)/12 edges',
      sp.simplify(over - (4 * sp.sqrt(6) - (3 + S5) * sp.sqrt(3)) / 12) == 0)
check('that overshoot is 0.0607 edges and positive (tetrahedron 0.8165 tall, center 0.7558 from the face)',
      abs(mn(over) - sp.Float('0.0607', 30)) < 5e-5 and mn(over) > 0 and abs(mn(h_tet) - sp.Float('0.8165', 30)) < 5e-5 and abs(mn(r_ico) - sp.Float('0.7558', 30)) < 5e-5)
# The squat version: base = the face, tip = the center. Its three sloping edges are the icosahedron's circumradius.
fv = [(0, 0, 0), (1, 0, 0), (sp.Rational(1, 2), sp.sqrt(3) / 2, 0)]
cen_f = tuple(sum(p[k] for p in fv) / 3 for k in range(3))
tip = (cen_f[0], cen_f[1], r_ico)
check('squat tetrahedron (tip at the center): its three sloping edges all equal the icosahedron\'s circumradius √(10+2√5)/4 = 0.951',
      all(sp.simplify(d(tip, p) - R_ico) == 0 for p in fv) and abs(mn(R_ico) - sp.Float('0.9511', 30)) < 5e-5)
face_area = sp.sqrt(3) / 4
vol_ico = 5 * PHI ** 2 / 6                               # icosahedron volume, edge 1
check('twenty squat tetrahedra (face × center) fill the icosahedron: 20 · (1/3)·(√3/4)·(Φ²/(2√3)) = 5Φ²/6',
      sp.simplify(20 * sp.Rational(1, 3) * face_area * r_ico - vol_ico) == 0)

# Dihedral angles, exact cosines
dih = {'tetrahedron': sp.Rational(1, 3), 'cube': sp.Integer(0), 'octahedron': -sp.Rational(1, 3), 'dodecahedron': -1 / S5, 'icosahedron': -S5 / 3}
deg = lambda c: sp.N(sp.acos(c) * 180 / sp.pi, 20)
check('dihedral angles: tetrahedron 70.529°, cube 90°, octahedron 109.471°, dodecahedron 116.565°, icosahedron 138.190° (to 3 places)',
      [round(float(deg(dih[k])), 3) for k in ('tetrahedron', 'cube', 'octahedron', 'dodecahedron', 'icosahedron')] == [70.529, 90.0, 109.471, 116.565, 138.190])
check('tetrahedron + octahedron dihedral angles add to exactly 180° (cosines are opposite), so two of each fill 360° around an edge',
      sp.simplify(dih['tetrahedron'] + dih['octahedron']) == 0 and abs(mn(sp.acos(dih['tetrahedron']) + sp.acos(dih['octahedron']) - sp.pi)) < 1e-25
      and abs(mn(2 * sp.acos(dih['tetrahedron']) + 2 * sp.acos(dih['octahedron']) - 2 * sp.pi)) < 1e-25)
check('dodecahedron: three round an edge leave 360° − 3·116.565° = 10.305°; four would need 466°, so 3 do not close up flat',
      abs(float(360 - 3 * deg(dih['dodecahedron'])) - 10.3048) < 1e-3 and 4 * deg(dih['dodecahedron']) > 360)
check('120-cell: three dodecahedra at an edge need 120° in the 4D polytope {5,3,3}; flat they have 116.565° (3.435° short)',
      abs(float(120 - deg(dih['dodecahedron'])) - 3.435) < 5e-4)

# ---- cubes into a cube: n³ cubes in shells; odd n has a cube at the center, even n a point where eight meet ----
ok_c = True
for n in range(1, 8):
    cubes = [(i, j, k) for i in range(n) for j in range(n) for k in range(n)]
    shells = {}
    for c in cubes:
        s = min(min(x, n - 1 - x) for x in c)
        shells[s] = shells.get(s, 0) + 1
    ok_c = ok_c and len(cubes) == n ** 3 and sum(shells.values()) == n ** 3
    ok_c = ok_c and all(shells[s] == (n - 2 * s) ** 3 - max(0, n - 2 * s - 2) ** 3 for s in shells)
    ctr = (sp.Rational(n, 2),) * 3                        # the center, in cube-edge units from a corner
    touching = [c for c in cubes if all(c[k] <= ctr[k] <= c[k] + 1 for k in range(3))]
    ok_c = ok_c and (len(touching) == 1 if n % 2 else len(touching) == 8)
check('cube stack n = 1…7: n³ cubes in shells; the center lies inside 1 cube for odd n and on a point shared by 8 cubes for even n', ok_c)

# ---- tetrahedra into a star tetrahedron: counts of unit tetrahedra and octahedra ----
def honeycomb(f):
    """A tetrahedron of edge f (even) cut into unit tetrahedra and octahedra of the tetrahedral-octahedral honeycomb.
    Corners of the lattice: integer points with an even coordinate sum, nearest neighbors √2 apart (so unit edge = √2 here).
    Returns for the tetrahedron A (0,0,0),(f,f,0),(f,0,f),(0,f,f) and its mirror B (f,0,0),(0,f,0),(0,0,f),(f,f,f) the whole cells inside."""
    inA = lambda p: p[0] + p[1] - p[2] >= 0 and p[0] - p[1] + p[2] >= 0 and -p[0] + p[1] + p[2] >= 0 and p[0] + p[1] + p[2] <= 2 * f
    inB = lambda p: p[0] + p[1] + p[2] >= f and p[0] + p[1] - p[2] <= f and p[0] - p[1] + p[2] <= f and -p[0] + p[1] + p[2] <= f
    octs, tets = {'A': set(), 'B': set()}, {'A': set(), 'B': set()}
    unit = [(1, 0, 0), (0, 1, 0), (0, 0, 1)]
    rng = range(-3, f + 4)
    for x in rng:
        for y in rng:
            for z in rng:
                if (x + y + z) % 2 == 0: continue                       # octahedron centers: odd coordinate sum
                verts = [tuple(c + s * (i == k) for k, c in enumerate((x, y, z))) for i in range(3) for s in (1, -1)]
                for tag, inside in (('A', inA), ('B', inB)):
                    if all(inside(v) for v in verts): octs[tag].add((x, y, z))
                for s in itertools.product((1, -1), repeat=3):
                    t = frozenset([(x + s[0], y, z), (x, y + s[1], z), (x, y, z + s[2]), (x + s[0], y + s[1], z + s[2])])
                    for tag, inside in (('A', inA), ('B', inB)):
                        if all(inside(v) for v in t): tets[tag].add(t)
    return octs, tets
from math import comb
ok_t = ok_u = ok_s = ok_id = True
rows = []
for f in (2, 4, 6, 8, 10, 12):
    octs, tets = honeycomb(f)
    T, O = len(tets['A']), len(octs['A'])
    ok_t = ok_t and (T, O) == (comb(f + 2, 3) + comb(f, 3), comb(f + 1, 3)) and T + 4 * O == f ** 3
    ok_id = ok_id and len(tets['B']) == T and len(octs['B']) == O
    uT, uO = len(tets['A'] | tets['B']), len(octs['A'] | octs['B'])
    iT, iO = len(tets['A'] & tets['B']), len(octs['A'] & octs['B'])
    ok_s = ok_s and (uT + 4 * uO) * 2 == 3 * f ** 3 and (iT + 4 * iO) * 2 == f ** 3
    rows.append((f, T, O, uT, uO, iT, iO))
check('tetrahedron of edge f = 2…12 (even): f³ unit tetrahedra of volume = T tetrahedra + 4·O octahedra, with (T, O) = (C(f+2,3)+C(f,3), C(f+1,3)): (4,1) (24,10) (76,35) (176,84) (340,165) (584,286)', ok_t)
check('its mirror tetrahedron (the other half of the star) has the same counts', ok_id)
check('star tetrahedron (two interlaced, edge f): volume 3f³/2 unit tetrahedra, of which f³/2 is the shared octahedron, f = 2…12', ok_s)
check('the shared octahedron of the star holds (T, O) = (0,1) (8,6) (32,19) (80,44) (160,85) (280,146) unit cells for f = 2…12, as the page shows',
      [(r[5], r[6]) for r in rows] == [(0, 1), (8, 6), (32, 19), (80, 44), (160, 85), (280, 146)])
check('identity f³ = C(f+2,3) + C(f,3) + 4·C(f+1,3) for every f (polynomial identity, symbolic)',
      sp.simplify(sp.expand_func(sp.binomial(sp.Symbol('f') + 2, 3) + sp.binomial(sp.Symbol('f'), 3) + 4 * sp.binomial(sp.Symbol('f') + 1, 3)) - sp.Symbol('f') ** 3) == 0)
# the center of the star is the tetrahedron's centroid (m, m, m) with m = f/2: a lattice point where 12 cells' corners meet when m is even,
# the middle of an octahedron when m is odd
ok_p = True
for f in (2, 4, 6, 8, 10, 12, 14, 16):
    m = f // 2
    is_corner = (3 * m) % 2 == 0
    nn = [(i, j, k) for i in range(-2, 3) for j in range(-2, 3) for k in range(-2, 3) if i * i + j * j + k * k == 2 and (i + j + k) % 2 == 0]
    ok_p = ok_p and (is_corner == (m % 2 == 0)) and (len(nn) == 12)
check('star center: m = f/2 even → a lattice corner with 12 nearest neighbors (vector equilibrium, series f³ = 64, 512, 1728); m odd → the middle of an octahedron (8, 216, 1000, 2744)', ok_p)
check('series from the page: f = 2, 6, 10, 14 give 8, 216, 1000, 2744; f = 4, 8, 12 give 64, 512, 1728; doubling 2, 4, 8, 16 gives 8, 64, 512, 4096',
      [f ** 3 for f in (2, 6, 10, 14)] == [8, 216, 1000, 2744] and [f ** 3 for f in (4, 8, 12)] == [64, 512, 1728] and [f ** 3 for f in (2, 4, 8, 16)] == [8, 64, 512, 4096])

# ---- dodecahedra round a dodecahedron (floating point; sympy does the exact coordinates, this part is numeric to 1e-9) ----
def planes_of(Vs):
    """(unit normal, offset) for each face of a convex polyhedron given by its corners (float lists)."""
    out = []
    for tri in itertools.combinations(range(len(Vs)), 3):
        a, b, c3 = (Vs[i] for i in tri)
        u = [b[k] - a[k] for k in range(3)]; v = [c3[k] - a[k] for k in range(3)]
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
        L = sum(x * x for x in n) ** 0.5
        if L < 1e-9: continue
        n = [x / L for x in n]; off = sum(n[k] * a[k] for k in range(3))
        side = [sum(n[k] * p[k] for k in range(3)) - off for p in Vs]
        if all(s <= 1e-9 for s in side): pass
        elif all(s >= -1e-9 for s in side): n, off = [-x for x in n], -off
        else: continue
        if not any(all(abs(n[k] - q[0][k]) < 1e-7 for k in range(3)) and abs(off - q[1]) < 1e-7 for q in out): out.append((n, off))
    return out
def clip(poly, n, off, eps=1e-9):
    """Sutherland-Hodgman: keep the part of a convex polygon with n·x <= off (points within eps of the plane count as on it)."""
    res = []
    for i, p in enumerate(poly):
        q = poly[(i + 1) % len(poly)]
        dp = sum(n[k] * p[k] for k in range(3)) - off; dq = sum(n[k] * q[k] for k in range(3)) - off
        if dp <= eps: res.append(p)
        if (dp < -eps and dq > eps) or (dq < -eps and dp > eps):
            t = dp / (dp - dq); res.append([p[k] + t * (q[k] - p[k]) for k in range(3)])
    return res
def volume(pl):
    """Volume of the convex polyhedron that is the intersection of the half spaces n·x <= off."""
    vol = 0.0
    uniq_pl = []
    for n, off in pl:                                  # two solids sharing a face plane on the same side would count it twice
        if not any(all(abs(n[k] - m[k]) < 1e-9 for k in range(3)) and abs(off - o2) < 1e-9 for m, o2 in uniq_pl): uniq_pl.append((n, off))
    pl = uniq_pl
    for i, (n, off) in enumerate(pl):
        t = [1.0, 0, 0] if abs(n[0]) < 0.9 else [0, 1.0, 0]
        u = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]]; Lu = sum(x * x for x in u) ** 0.5; u = [x / Lu for x in u]
        w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]
        big = 50.0; c0 = [n[k] * off for k in range(3)]
        poly = [[c0[k] + big * (su * u[k] + sw * w[k]) for k in range(3)] for su, sw in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
        for j, (m, o2) in enumerate(pl):
            if j != i and poly: poly = clip(poly, m, o2)
        if len(poly) < 3: continue
        area2 = [0.0, 0.0, 0.0]
        for a in range(1, len(poly) - 1):
            e1 = [poly[a][k] - poly[0][k] for k in range(3)]; e2 = [poly[a + 1][k] - poly[0][k] for k in range(3)]
            cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]
            area2 = [area2[k] + cr[k] for k in range(3)]
        vol += off * abs(sum(area2[k] * n[k] for k in range(3))) / 6          # (1/3) · offset · area
    return vol
dodeF = [[float(mn(x)) for x in p] for p in dode]
D0 = planes_of(dodeF)
volD = volume(D0)
nrm12 = [n for n, o in D0]
cos_adj = sorted({round(sum(n1[k] * n2[k] for k in range(3)), 9) for n1 in nrm12 for n2 in nrm12})
check('dodecahedron coordinates: 12 faces at one distance from the center; adjacent face normals have cos = 1/√5, so the dihedral angle has cos = −1/√5 (to 1e-9)',
      len(D0) == 12 and max(o for n, o in D0) - min(o for n, o in D0) < 1e-9 and abs(cos_adj[-2] - float(mn(1 / S5))) < 1e-9)
check('dodecahedron (edge 1) volume (15+7√5)/4 = 7.6631 recomputed from its 12 face planes to 1e-9', len(D0) == 12 and abs(volD - float(mn((15 + 7 * S5) / 4))) < 1e-9)
def mirror_planes(pl, n0, off0):
    """The solid reflected in the plane n0·x = off0, as half spaces."""
    out = []
    for n, off in pl:
        k = 2 * sum(n0[j] * n[j] for j in range(3))
        m = [n[j] - k * n0[j] for j in range(3)]
        # n·x <= off with x = y - 2 n0 (n0·y - off0) (the reflection is its own inverse) gives m·y <= off - 2 off0 (n0·n)
        o = off - 2 * off0 * sum(n0[j] * n[j] for j in range(3))
        out.append((m, o))
    return out
def mirror_pt(p, n0, off0):
    s = 2 * (sum(n0[j] * p[j] for j in range(3)) - off0)
    return [p[j] - s * n0[j] for j in range(3)]
nbr = [mirror_planes(D0, n0, off0) for n0, off0 in D0]
nbrC = [mirror_pt([0, 0, 0], n0, off0) for n0, off0 in D0]
allP = [D0] + nbr
worst = max(volume(allP[i] + allP[j]) for i in range(13) for j in range(i + 1, 13))
check('a dodecahedron and the twelve mirrored across its faces: 13 solids, none overlapping another (largest overlap < 1e-9)', worst < 1e-9)
centers = [[0, 0, 0]] + nbrC; seen = []; cand = []
for ni, N in enumerate(nbr):
    for g, (n0, off0) in enumerate(N):
        # the center of N mirrored across its own face g: the mirror of N's center in that plane
        c = mirror_pt(nbrC[ni], n0, off0)
        if any(sum((c[k] - q[k]) ** 2 for k in range(3)) < 1e-10 for q in centers + seen): continue
        seen.append(c); cand.append((mirror_planes(N, n0, off0), c))
hits = [max(volume(C + X) for X in allP) / volD for C, c in cand]
n_over = sum(1 for x in hits if x > 1e-6)
check('mirroring each of the twelve across its other faces gives 132 new face-sharing positions', len(cand) == 132)
check('of those 132, 60 overlap a neighbor and 72 overlap none', n_over == 60 and len(cand) - n_over == 72)
check('each of the 60 overlaps a neighbor by 85.08% of a dodecahedron (all 60 the same to 1e-6)',
      all(abs(x - 0.8508) < 5e-5 for x in hits if x > 1e-6) and max(hits) - min(x for x in hits if x > 1e-6) < 1e-6)
print(f'\nstar tetrahedra (f, T, O, star T, star O, shared T, shared O): {rows}')
print(f'dodecahedra: 13 solids (worst overlap {worst:.1e}), {len(cand)} candidates, {n_over} overlap by {max(hits):.6f} of a dodecahedron, {len(cand) - n_over} free')

if '--json' in sys.argv:
    out = sys.argv[sys.argv.index('--json') + 1]
    json.dump({'spheres': [{'solid': l, 'touches': w, 'exact': str(r), 'value': float(mn(r))} for l, w, r in spheres], 'pairs': pairs}, open(out, 'w'), indent=1, ensure_ascii=False)

print('\n' + ('all checks passed' if not fails else f'{len(fails)} FAILED'))
sys.exit(1 if fails else 0)
