#!/usr/bin/env python3
"""Symbolic check of a page's spirals (SymPy), beside the 1e-12 recomputation in tools/validate.mjs.

    pip install sympy
    python3 tools/check-spirals.py pentagon

For every entry of `spirals` in <page>/figure.json it works in exact arithmetic (square roots, no decimals):
  - each arc's center is equally far from the arc's two ends, and the arc turns clockwise from `from` to
    `to` by exactly `turn` degrees (its cosine and sine are compared exactly),
  - the next arc starts where this one ends, and the two centers and the joint lie on one line, on the
    same side of the joint (the arcs meet without a corner),
  - each arc's radius is `growth` times the last one's (φ going in, Φ going out), and `radius`, where the
    data writes it, is that radius,
  - the eye: the points the spiral passes through turn about it by `turn` degrees clockwise at each step,
    and their distances from it change by the factor `growth`,
  - every mark with `on` lies on each of the lines it names.
It also checks the `points` the spirals use against their exact text, and prints one line per spiral.
"""
import json
import re
import sys
from pathlib import Path

import sympy as sp

SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'


def exact(text):
    """Exact text of the data ("φ²√(10 − 2√5)/2", "−(4 + √5)√(10 − 2√5)/44") as a SymPy number."""
    t = str(text).replace('−', '-').replace('×', '*').replace('·', '*').replace('÷', '/')
    t = t.replace('Φ', '((1+sqrt(5))/2)').replace('φ', '((sqrt(5)-1)/2)')
    t = re.sub('[⁰¹²³⁴⁵⁶⁷⁸⁹]+', lambda m: '**' + ''.join(str(SUP.index(c)) for c in m.group()), t)
    t = re.sub(r'√(\d+)', r'sqrt(\1)', t).replace('√(', 'sqrt(')
    t = re.sub(r'(\d|\))\s*(sqrt|\()', r'\1*\2', t)  # 2√5, 2(…), (…)(…), (…)√…
    return sp.sympify(t, rational=True)


def zero(e):
    """True only when e is exactly 0: by simplifying, or else because its minimal polynomial is x."""
    e = sp.radsimp(sp.expand(e))
    if e == 0 or sp.simplify(e) == 0:
        return True
    return sp.minimal_polynomial(e, sp.Symbol('x')) == sp.Symbol('x')


def main(page):
    root = Path(__file__).resolve().parent.parent
    data = json.loads((root / page / 'figure.json').read_text())
    pts = {'O': (sp.Integer(0), sp.Integer(0))}
    for p in data.get('points', []):
        pts[p['id']] = (exact(p['exact'][0]), exact(p['exact'][1]))

    def P(ref):
        return pts[ref] if isinstance(ref, str) else (exact(ref[0]), exact(ref[1]))

    problems = []
    for s in data.get('spirals', []):
        name = f"spiral \"{s['id']}\""
        turn = sp.rad(sp.Integer(s['turn']))
        g = exact(s['growth'])
        arcs = s['arcs']
        radii = []
        for k, a in enumerate(arcs):
            c, f, t = P(a['center']), P(a['from']), P(a['to'])
            r2f = (f[0] - c[0]) ** 2 + (f[1] - c[1]) ** 2
            r2t = (t[0] - c[0]) ** 2 + (t[1] - c[1]) ** 2
            if not zero(r2f - r2t):
                problems.append(f'{name}, arc {k + 1}: the center is not equally far from both ends.')
            # clockwise by `turn`: (t − c) is (f − c) turned by −turn
            rx = (f[0] - c[0]) * sp.cos(turn) + (f[1] - c[1]) * sp.sin(turn)
            ry = -(f[0] - c[0]) * sp.sin(turn) + (f[1] - c[1]) * sp.cos(turn)
            if not (zero(rx - (t[0] - c[0])) and zero(ry - (t[1] - c[1]))):
                problems.append(f'{name}, arc {k + 1}: it does not turn clockwise by {s["turn"]}° from {a["from"]} to {a["to"]}.')
            r = sp.sqrt(r2f)
            radii.append(r)
            if 'radius' in a and not zero(exact(a['radius']) ** 2 - r2f):
                problems.append(f'{name}, arc {k + 1}: "radius" {a["radius"]} is not the arc\'s radius.')
            if k:
                b = arcs[k - 1]
                j, c0 = P(b['to']), P(b['center'])
                if not (zero(j[0] - f[0]) and zero(j[1] - f[1])):
                    problems.append(f'{name}, arc {k + 1}: it does not start where arc {k} ends.')
                cross = (c0[0] - j[0]) * (c[1] - j[1]) - (c0[1] - j[1]) * (c[0] - j[0])
                dot = (c0[0] - j[0]) * (c[0] - j[0]) + (c0[1] - j[1]) * (c[1] - j[1])
                if not zero(cross) or sp.N(dot) <= 0:
                    problems.append(f'{name}, arcs {k} and {k + 1} meet at a corner (the centers and the joint are not in line).')
                if not zero(radii[k] ** 2 - (g * radii[k - 1]) ** 2):
                    problems.append(f'{name}, arc {k + 1}: its radius is not {s["growth"]} times the last.')
        e = P(s['eye'])
        through = [P(arcs[0]['from'])] + [P(a['to']) for a in arcs]
        for k in range(len(through) - 1):
            p, q = through[k], through[k + 1]
            vx = g * ((p[0] - e[0]) * sp.cos(turn) + (p[1] - e[1]) * sp.sin(turn))
            vy = g * (-(p[0] - e[0]) * sp.sin(turn) + (p[1] - e[1]) * sp.cos(turn))
            if not (zero(vx - (q[0] - e[0])) and zero(vy - (q[1] - e[1]))):
                problems.append(f'{name}: point {k + 2} is not point {k + 1} turned {s["turn"]}° clockwise about the eye and scaled by {s["growth"]}.')
        for m in s.get('marks', []):
            x = P(m['at'])
            for a, b in m.get('on', []):
                A, B = P(a), P(b)
                if not zero((B[0] - A[0]) * (x[1] - A[1]) - (B[1] - A[1]) * (x[0] - A[0])):
                    problems.append(f'{name}: mark {m["at"]} is not on the line {a}{b}.')
        print(f"{s['id']}: {len(arcs)} arcs, {s['turn']}° each, radii × {s['growth']}, eye {s['eye']}")
    if problems:
        print(f'\n{len(problems)} problem(s):')
        for p in problems:
            print('  -', p)
        sys.exit(1)
    print('\nAll spiral checks hold exactly.')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'pentagon')
