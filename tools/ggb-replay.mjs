// A tiny reader for the GeoGebra commands that js/export.js writes. It draws them again
// (points, circles, arcs, lines, segments, rays, Intersect, Angle) so the validator can
// check that the commands reproduce the page's own angle. It knows only these commands.

const num = (s) => Number(s);

function split(args) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const ch of args) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function asLine(o) {
  if (o.t === 'line') return { x: o.p.x, y: o.p.y, dx: o.d.x, dy: o.d.y, ...o };
  throw new Error(`Not a line: ${JSON.stringify(o)}`);
}

function meetings(a, b) {
  if (a.t === 'circle' && b.t === 'circle') {
    const dx = b.cx - a.cx; const dy = b.cy - a.cy; const d = Math.hypot(dx, dy);
    const k = (a.r * a.r - b.r * b.r + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(a.r * a.r - k * k, 0));
    const mx = a.cx + (k * dx) / d; const my = a.cy + (k * dy) / d;
    return [{ x: mx + (h * dy) / d, y: my - (h * dx) / d }, { x: mx - (h * dy) / d, y: my + (h * dx) / d }];
  }
  if (a.t === 'circle' || b.t === 'circle') {
    const c = a.t === 'circle' ? a : b;
    const l = a.t === 'circle' ? b : a;
    const len = Math.hypot(l.d.x, l.d.y);
    const dx = l.d.x / len; const dy = l.d.y / len;
    const px = l.p.x - c.cx; const py = l.p.y - c.cy;
    const bb = px * dx + py * dy;
    const disc = bb * bb - (px * px + py * py - c.r * c.r);
    const s = Math.sqrt(Math.max(disc, 0));
    return [-bb - s, -bb + s].map((t) => ({ x: l.p.x + t * dx, y: l.p.y + t * dy }));
  }
  const cross = a.d.x * b.d.y - a.d.y * b.d.x;
  const t = ((b.p.x - a.p.x) * b.d.y - (b.p.y - a.p.y) * b.d.x) / cross;
  return [{ x: a.p.x + t * a.d.x, y: a.p.y + t * a.d.y }];
}

/** The commands inside one Execute({"…", "…"}) line, in order. */
export function unpackExecute(script) {
  const m = /^Execute\(\{(.*)\}\)$/.exec(script);
  if (!m) throw new Error(`Not an Execute command: ${script.slice(0, 40)}…`);
  const out = [];
  const re = /\s*"([^"]*)"\s*(,|$)/y;
  let hit;
  while (re.lastIndex < m[1].length && (hit = re.exec(m[1]))) out.push(hit[1]);
  if (re.lastIndex !== m[1].length) throw new Error('Execute list is not a list of quoted texts.');
  return out;
}

export function replay(input) {
  const lines = typeof input === 'string' ? unpackExecute(input) : input;
  const env = new Map();
  env.set('pi', Math.PI);
  const ev = (src) => {
    const s = src.trim();
    let m;
    if (/^-?\d+(\.\d+)?$/.test(s)) return num(s);
    if ((m = /^\(\s*([^,()]+),\s*([^,()]+)\)$/.exec(s))) return { t: 'pt', x: num(m[1]), y: num(m[2]) };
    if ((m = /^Intersect\((.*)\)$/.exec(s))) {
      const [a, b, hint] = split(m[1]).map(ev);
      const pts = meetings(a, b);
      if (hint) pts.sort((p, q) => dist(p, hint) - dist(q, hint));
      else if (pts.length > 1) throw new Error(`Intersect(${m[1]}) meets twice with no hint.`);
      return { t: 'pt', x: pts[0].x, y: pts[0].y };
    }
    if ((m = /^CircularArc\((.*)\)$/.exec(s))) {
      const [c, p, q] = split(m[1]).map(ev);
      return { t: 'circle', cx: c.x, cy: c.y, r: dist(c, p), arc: [p, q] };
    }
    if ((m = /^Circle\((.*)\)$/.exec(s))) {
      const [c, r] = split(m[1]).map(ev);
      return { t: 'circle', cx: c.x, cy: c.y, r: r.t === 'pt' ? dist(c, r) : r };
    }
    if ((m = /^Distance\((.*)\)$/.exec(s))) { const [p, q] = split(m[1]).map(ev); return dist(p, q); }
    if ((m = /^Vector\((.*)\)$/.exec(s))) { const p = ev(m[1]); return { t: 'vec', x: p.x, y: p.y }; }
    if ((m = /^(Line|Segment|Ray)\((.*)\)$/.exec(s))) {
      const [p, q] = split(m[2]).map(ev);
      const d = q.t === 'vec' ? { x: q.x, y: q.y } : { x: q.x - p.x, y: q.y - p.y };
      return { t: 'line', kind: m[1], p, d };
    }
    if ((m = /^Angle\((.*)\)$/.exec(s))) {
      const [a, v, b] = split(m[1]).map(ev); // counterclockwise from va to vb
      let ang = (Math.atan2(b.y - v.y, b.x - v.x) - Math.atan2(a.y - v.y, a.x - v.x)) * (180 / Math.PI);
      if (ang < 0) ang += 360;
      return ang;
    }
    if (s === '360° / ((1 + sqrt(5)) / 2)^2') return 360 / (((1 + Math.sqrt(5)) / 2) ** 2);
    if ((m = /^(\w+) - (\w+)$/.exec(s)) && env.has(m[1]) && env.has(m[2])) return env.get(m[1]) - env.get(m[2]);
    if (env.has(s)) return env.get(s);
    throw new Error(`Cannot read "${s}".`);
  };
  for (const line of lines) {
    if (line.startsWith('SetVisibleInView(')) continue;
    const m = /^([^=\s]+) = (.*)$/.exec(line);
    if (!m) throw new Error(`Not a command: ${line}`);
    if (env.has(m[1])) throw new Error(`Name used twice: ${m[1]}`);
    env.set(m[1], ev(m[2]));
  }
  return env;
}
