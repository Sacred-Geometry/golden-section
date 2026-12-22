#!/usr/bin/env python3
"""Symbolic check of a page's points, lengths, golden cuts and comparison rows (SymPy), beside the 1e-12
recomputation in tools/validate.mjs.

    pip install sympy
    python3 tools/check-cuts.py triangle

For <page>/figure.json it works in exact arithmetic (square roots, no decimals):
  - every point drawn where two lines or circles cross (`on`) lies exactly on both, by its exact coordinates,
  - every exact length in `lengths` is exactly the distance between its two points,
  - every cut's point lies on its segment, between the ends (or, for "chords", on the circle about O with
    them), and long ÷ short is exactly the power of Φ it claims,
  - every `compare` row's value − target is exactly its gap, and the "corners" rows are the distances between
    the corners the Fibonacci squares and the golden squares Φⁿ/√5 reach from O.
It prints a summary line per part. The exact-text reader is the one in tools/check-spirals.py.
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
POWER = {'Φ': 1, 'Φ²': 2, 'Φ³': 3, 'Φ⁴': 4}


def d2(p, q):
    return sp.expand((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2)


def cross(a, b, c):
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])


def steps_of(construction):
    """Each way of a staged page as one list of draw items; a page without stages has one."""
    if 'steps' in construction:
        return [[it for st in construction['steps'] for it in st['draw']]]
    stages = construction['stages']
    ways = next((s['ways'] for s in stages if 'ways' in s), [None])
    return [[it for s in stages for st in (w if 'ways' in s else s)['steps'] for it in st['draw']] for w in ways]


def main(page):
    data = json.loads((HERE.parent / page / 'figure.json').read_text())
    pts = {'O': (sp.Integer(0), sp.Integer(0))}
    for p in data['points']:
        pts[p['id']] = (exact(p['exact'][0]), exact(p['exact'][1]))
    problems = []

    # Points on lines and circles.
    seen = set()
    for items in steps_of(data['construction']):
        shapes = {it[k]: it for it in items for k in ('segment', 'line', 'circle') if k in it}
        for it in items:
            if 'point' not in it or 'on' not in it:
                continue
            p = pts[it['point']]
            for name in it['on']:
                if (it['point'], name, json.dumps(shapes[name], sort_keys=True)) in seen:
                    continue
                seen.add((it['point'], name, json.dumps(shapes[name], sort_keys=True)))
                s = shapes[name]
                if 'circle' in s:
                    c = pts[s['center']]
                    if 'radius' in s:
                        r2 = exact(s['radius']) ** 2
                    elif 'through' in s:
                        r2 = d2(c, pts[s['through']])
                    else:
                        r2 = d2(*(pts[q] for q in s['compass']))
                    ok = zero(d2(p, c) - r2)
                elif 'x' in s:
                    ok = zero(p[0] - exact(s['x']))
                elif 'y' in s:
                    ok = zero(p[1] - exact(s['y']))
                else:
                    a, b = (s['from'], s['to']) if 'segment' in s else s['through']
                    ok = zero(cross(pts[a], pts[b], p))
                if not ok:
                    problems.append(f'point {it["point"]} is not on {name}.')
    print(f'{page}: {len(seen)} incidences (a point on a line or circle that defines it)')

    # Lengths.
    for seg, text in data.get('lengths', {}).items():
        v = exact(text)
        if not (sp.N(v, 30) > 0 and zero(v ** 2 - d2(pts[seg[0]], pts[seg[1]]))):
            problems.append(f'length {seg} is not exactly {text}.')
    print(f'{page}: {len(data.get("lengths", {}))} lengths')

    # Cuts.
    for c in data.get('cuts', []):
        a, m, b = pts[c['from']], pts[c['at']], pts[c['to']]
        if c.get('kind') == 'chords':
            if not (zero(d2(a, pts['O']) - d2(m, pts['O'])) and zero(d2(b, pts['O']) - d2(m, pts['O']))):
                problems.append(f'cut "{c["id"]}": the three points are not on one circle about O.')
        else:
            between = (m[0] - a[0]) * (b[0] - m[0]) + (m[1] - a[1]) * (b[1] - m[1])
            if not (zero(cross(a, b, m)) and sp.N(between, 30) > 0):
                problems.append(f'cut "{c["id"]}": the point is not on the segment, between its ends.')
        n = POWER[c.get('ratio', 'Φ')]
        if not zero(d2(a, m) - PHI ** (2 * n) * d2(m, b)):
            problems.append(f'cut "{c["id"]}": long ÷ short is not exactly {c.get("ratio", "Φ")}.')
    print(f'{page}: {len(data.get("cuts", []))} cuts')

    # Comparison rows.
    rows = 0
    for block in data.get('compare', []):
        for r in block['rows']:
            rows += 1
            value = exact(r['value'])
            if not zero(value - exact(r.get('target', block.get('target'))) - exact(r['gap'])):
                problems.append(f'{block["id"]}, row {r["n"]}: value − target is not exactly {r["gap"]}.')
            if block['id'] == 'corners':  # each turn steps (radius) × (∓1, ±1), a quarter turn on each time
                x = y = sp.Integer(0)
                for k in range(1, r['n'] + 1):
                    sx, sy = ((-1, 1), (1, 1), (1, -1), (-1, -1))[(k - 1) % 4]
                    g = PHI ** k / sp.sqrt(5) - sp.fibonacci(k)
                    x, y = x + sx * g, y + sy * g
                if not zero(value ** 2 - x ** 2 - y ** 2):
                    problems.append(f'corners, row {r["n"]}: {r["value"]} is not the distance between the corners.')
    print(f'{page}: {rows} comparison rows')

    if problems:
        print('\n'.join(['', *problems]))
        sys.exit(1)
    print(f'{page}: all exact.')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'triangle')
