#!/usr/bin/env python3
"""Symbolic check of a page's circles about O (SymPy), beside the 1e-12 recomputation in tools/validate.mjs.

    pip install sympy
    python3 tools/check-circles.py pentagon

For every entry of `circles` in <page>/figure.json it works in exact arithmetic (square roots, no decimals):
  - every point the circle passes through (`through`) is exactly `radius` from O,
  - every segment it touches (`touches`) lies on a line exactly `radius` from O, and the nearest point of that
    line to O lies inside the segment (so the circle touches the drawn side or diagonal, not only its line),
and for every entry of `circlePairs`:
  - `ratio` is exactly the outer circle's radius ÷ the inner one's,
  - the pair is golden (an exact power Φ, Φ², Φ³ or Φ⁴) when it says so, and otherwise not a power of Φ at all.
It prints one line per pair. The exact-text reader is the one in tools/check-spirals.py.
"""
import importlib.util
import json
import sys
from pathlib import Path

import sympy as sp

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location('check_spirals', HERE / 'check-spirals.py')
_cs = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_cs)
exact, zero = _cs.exact, _cs.zero

PHI = (1 + sp.sqrt(5)) / 2
GOLDEN = {'Φ': 1, 'Φ²': 2, 'Φ³': 3, 'Φ⁴': 4}


def power_of_phi(v):
    """n when v is exactly Φⁿ for a whole n (−8 to 8), else None."""
    for n in range(-8, 9):
        if zero(v - PHI ** n):
            return n
    return None


def main(page):
    data = json.loads((HERE.parent / page / 'figure.json').read_text())
    pts = {'O': (sp.Integer(0), sp.Integer(0))}
    for p in data.get('points', []):
        pts[p['id']] = (exact(p['exact'][0]), exact(p['exact'][1]))

    problems = []
    radius = {}
    for c in data.get('circles', []):
        name = f"circle \"{c['id']}\""
        r = exact(c['radius'])
        radius[c['id']] = r
        for q in c.get('through', []):
            x, y = pts[q]
            if not zero(x ** 2 + y ** 2 - r ** 2):
                problems.append(f'{name}: {q} is not {c["radius"]} from O.')
        for seg in c.get('touches', []):
            (ax, ay), (bx, by) = pts[seg[0]], pts[seg[1:]]
            dx, dy = bx - ax, by - ay
            L2 = dx ** 2 + dy ** 2
            cross = ax * by - ay * bx  # twice the area of OAB: the distance from O to the line is |cross| / |AB|
            if not zero(cross ** 2 - r ** 2 * L2):
                problems.append(f'{name}: the line {seg} is not {c["radius"]} from O.')
            t = sp.radsimp(sp.expand(-(ax * dx + ay * dy) / L2))  # where the foot falls along AB, 0 to 1
            if not (sp.N(t, 30) >= 0 and sp.N(t, 30) <= 1):
                problems.append(f'{name}: it touches the line {seg} outside the segment.')
        print(f'{c["id"]:>14}  radius {c["radius"]:<5} through {len(c.get("through", []))} points, touches {len(c.get("touches", []))} lines')

    for pr in data.get('circlePairs', []):
        name = f"circle pair \"{pr['id']}\""
        v = radius[pr['outer']] / radius[pr['inner']]
        if not zero(v - exact(pr['ratio'])):
            problems.append(f'{name}: the radii give {sp.nsimplify(v)}, not {pr["ratio"]}.')
        n = power_of_phi(v)
        golden = pr['ratio'] in GOLDEN
        if golden and n != GOLDEN[pr['ratio']]:
            problems.append(f'{name}: {pr["ratio"]} is said to be golden but the ratio is not that power of Φ.')
        if not golden and n is not None:
            problems.append(f'{name}: listed as not golden, but the ratio is Φ^{n}.')
        print(f'  {pr["id"]}: {pr["ratio"]} = {float(v):.12f}{"  golden" if golden else "  not a power of Φ"}')

    if problems:
        print('\n'.join(problems), file=sys.stderr)
        sys.exit(1)
    print(f'{len(radius)} circles and {len(data.get("circlePairs", []))} pairs checked in exact arithmetic.')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'pentagon')
