// Procedural "military map" terrain for the homepage background.
// Each region is a stylised likeness: a few real peaks (name + height) and the
// rough direction of the coast, plus seeded noise. Not real elevation data.
// Every sheet is drawn in a 1200×900 SVG coordinate space.

export const SHEET_W = 1200;
export const SHEET_H = 900;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function valueNoise(seed) {
  const h = (x, y) => {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 144665);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    n ^= n >>> 16;
    return (n >>> 0) / 4294967296;
  };
  return (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const a = h(xi, yi);
    const b = h(xi + 1, yi);
    const c = h(xi, yi + 1);
    const d = h(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));
// s > 0 means "towards the sea": land at ~140 m falls to −620 m offshore.
const sea = (s) => 140 - 760 * clamp01((s + 30) / 220);

const REGIONS = [
  {
    key: 'crete',
    name: 'ΚΡΗΤΗ',
    area: 'ΟΡΟΣ ΙΔΗ',
    water: 0,
    peaks: [
      { x: 560, y: 430, h: 2456, s: 210, n: 'ΨΗΛΟΡΕΙΤΗΣ' },
      { x: 250, y: 560, h: 1777, s: 120, n: 'ΚΕΔΡΟΣ' },
    ],
    base: (x, y) => Math.min(sea(150 - y), sea(y - 760)),
  },
  {
    key: 'athens',
    name: 'ΑΘΗΝΑ',
    area: 'ΠΑΡΝΗΘΑ · ΥΜΗΤΤΟΣ',
    water: 0,
    peaks: [
      { x: 380, y: 170, h: 1413, s: 170, n: 'ΠΑΡΝΗΘΑ' },
      { x: 790, y: 250, h: 1109, s: 115, n: 'ΠΕΝΤΕΛΗ' },
      { x: 860, y: 560, h: 1026, s: 85, sy: 160, n: 'ΥΜΗΤΤΟΣ' },
      { x: 230, y: 470, h: 468, s: 80, n: 'ΑΙΓΑΛΕΩ' },
    ],
    base: (x, y) => sea(y + 0.55 * (620 - x) - 820),
  },
  {
    key: 'thessaloniki',
    name: 'ΘΕΣΣΑΛΟΝΙΚΗ',
    area: 'ΧΟΡΤΙΑΤΗΣ',
    water: 0,
    peaks: [{ x: 790, y: 360, h: 1201, s: 190, n: 'ΧΟΡΤΙΑΤΗΣ' }],
    base: (x, y) => sea(y - 520 + (520 - x) * 0.7),
  },
  {
    key: 'ioannina',
    name: 'ΙΩΑΝΝΙΝΑ',
    area: 'ΜΙΤΣΙΚΕΛΙ · ΠΑΜΒΩΤΙΔΑ',
    water: 470, // lake surface
    lake: true,
    peaks: [
      { x: 700, y: 260, h: 1810, s: 90, sx: 210, n: 'ΜΙΤΣΙΚΕΛΙ' },
      { x: 1040, y: 90, h: 2497, s: 150, n: 'ΓΚΑΜΗΛΑ' },
    ],
    base: (x, y) => 530 - 140 * Math.exp(-(((x - 520) / 190) ** 2 + ((y - 540) / 70) ** 2)),
  },
  {
    key: 'patra',
    name: 'ΠΑΤΡΑ',
    area: 'ΠΑΝΑΧΑΪΚΟ',
    water: 0,
    peaks: [{ x: 780, y: 580, h: 1926, s: 200, n: 'ΠΑΝΑΧΑΪΚΟ' }],
    base: (x, y) => sea(380 - y + (560 - x) * 0.5),
  },
];

const r1 = (v) => Math.round(v * 10) / 10;

export function buildSheet(reg, seed) {
  const R = rng(seed);
  const n1 = valueNoise(seed);
  const n2 = valueNoise(seed + 7);
  const n3 = valueNoise(seed + 13);
  const pk = reg.peaks.map((p) => ({ ...p, x: p.x + (R() - 0.5) * 70, y: p.y + (R() - 0.5) * 50 }));

  const f = (x, y) => {
    let z = reg.base(x, y);
    for (const p of pk) {
      const sx = p.sx || p.s;
      const sy = p.sy || p.s;
      z += (p.h - 300) * Math.exp(-(((x - p.x) / sx) ** 2 + ((y - p.y) / sy) ** 2) / 2);
    }
    const land = z > reg.water ? 1 : 0.35;
    return (
      z +
      land *
        ((n1(x / 190, y / 190) - 0.5) * 380 +
          (n2(x / 70, y / 70) - 0.5) * 120 +
          (n3(x / 28, y / 28) - 0.5) * 30)
    );
  };

  // Sample the field on a grid, then trace contours with marching squares.
  const st = 12;
  const cols = SHEET_W / st;
  const rows = SHEET_H / st;
  const F = [];
  let max = -Infinity;
  for (let j = 0; j <= rows; j++) {
    const row = [];
    for (let i = 0; i <= cols; i++) {
      const v = f(i * st, j * st);
      row.push(v);
      if (v > max) max = v;
    }
    F.push(row);
  }

  const iso = (L) => {
    let d = '';
    const seg = (p, q) => {
      d += `M${r1(p[0])} ${r1(p[1])}L${r1(q[0])} ${r1(q[1])}`;
    };
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const a = F[j][i];
        const b = F[j][i + 1];
        const c = F[j + 1][i + 1];
        const e = F[j + 1][i];
        const x = i * st;
        const y = j * st;
        // Crossings on the top, right, bottom and left edges, in that order.
        const pts = [];
        const cross = (v1, v2, x1, y1, x2, y2) => {
          if (v1 < L !== v2 < L) {
            const t = (L - v1) / (v2 - v1);
            pts.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]);
          } else pts.push(null);
        };
        cross(a, b, x, y, x + st, y);
        cross(b, c, x + st, y, x + st, y + st);
        cross(e, c, x, y + st, x + st, y + st);
        cross(a, e, x, y, x, y + st);
        const q = pts.filter(Boolean);
        if (q.length === 2) seg(q[0], q[1]);
        else if (q.length === 4) {
          // Saddle: decide by the cell's centre value.
          if ((a + b + c + e) / 4 < L === a < L) {
            seg(pts[0], pts[1]);
            seg(pts[2], pts[3]);
          } else {
            seg(pts[0], pts[3]);
            seg(pts[1], pts[2]);
          }
        }
      }
    }
    return d;
  };

  const w = reg.water;
  let minor = '';
  let index = '';
  for (let L = Math.ceil((w + 1) / 100) * 100; L < max; L += 100) {
    if (L % 500 === 0) index += iso(L);
    else minor += iso(L);
  }
  const depth = (reg.lake ? [w - 25, w - 60] : [-50, -150, -300]).map(iso).join('');
  const coast = iso(w);

  // Horizontal hatching over water.
  let hatch = '';
  for (let y = 4; y < SHEET_H; y += 7) {
    let s = -1;
    for (let x = 0; x <= SHEET_W; x += 6) {
      const wet = x < SHEET_W && f(x, y) < w;
      if (wet && s < 0) s = x;
      if (!wet && s >= 0) {
        hatch += `M${s} ${y}H${x}`;
        s = -1;
      }
    }
  }

  let grid = '';
  for (let g = 150; g < SHEET_W; g += 150) grid += `M${g} 0V${SHEET_H}`;
  for (let g = 150; g < SHEET_H; g += 150) grid += `M0 ${g}H${SHEET_W}`;

  const peaks = pk
    .filter((p) => p.x > 20 && p.x < 1100 && p.y > 20 && p.y < 880)
    .map((p) => ({
      x: r1(p.x),
      y: r1(p.y),
      name: p.n || '',
      height: p.n ? `${p.h.toLocaleString('el-GR')} m` : '',
    }));

  const spots = [];
  for (let tries = 0; spots.length < 6 && tries < 300; tries++) {
    const x = 80 + R() * 1040;
    const y = 60 + R() * 780;
    const z = f(x, y);
    if (z < w + 60) continue;
    if (pk.some((p) => Math.hypot(p.x - x, p.y - y) < 150)) continue;
    if (spots.some((s) => Math.hypot(s.x - x, s.y - y) < 170)) continue;
    spots.push({ x: r1(x), y: r1(y), height: String(Math.round(z)) });
  }

  let trails = '';
  for (let k = 0; k < 3; k++) {
    const p = pk[k % pk.length];
    const sx = R() < 0.5 ? R() * SHEET_W : R() < 0.5 ? 0 : SHEET_W;
    const sy = R() * SHEET_H;
    trails += `M${r1(sx)} ${r1(sy)}Q${r1(R() * SHEET_W)} ${r1(R() * SHEET_H)} ${r1(p.x)} ${r1(p.y)}`;
  }

  return { name: reg.name, area: reg.area, minor, index, depth, coast, hatch, grid, peaks, spots, trails, elevation: f };
}

// Five sheets, one per region, in a seeded random order.
export function buildSheets(seed) {
  const R = rng(seed);
  const regs = [...REGIONS];
  for (let i = regs.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    [regs[i], regs[j]] = [regs[j], regs[i]];
  }
  return regs.map((r, i) => buildSheet(r, seed * 31 + i * 101 + 1));
}

// ---- Race pages: pick a sheet for a race ----

const REGION_KEYWORDS = {
  crete: ['κρήτη', 'κρητη', 'ηράκλειο', 'ηρακλειο', 'χανιά', 'χανια', 'ρέθυμνο', 'ρεθυμνο', 'λασίθι', 'λασιθι', 'ιεράπετρα', 'ιεραπετρα', 'σητεία', 'crete', 'cretan'],
  athens: ['αθήνα', 'αθηνα', 'αττική', 'αττικη', 'αττικής', 'πειραιά', 'πειραια', 'μαραθών', 'καλλιθέα', 'γλυφάδα', 'μέγαρα', 'athens'],
  thessaloniki: ['θεσσαλονίκη', 'θεσσαλονικη', 'thessaloniki'],
  ioannina: ['ιωάννινα', 'ιωαννινα', 'ζαγόρι', 'ζαγορι', 'μέτσοβο', 'zagori', 'ioannina'],
  patra: ['πάτρα', 'πατρα', 'αχαΐα', 'αχαια', 'patras'],
};

export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

// Unnamed terrain for places without a hand-made region: a massif for trail
// races, low hills (often by the sea) for road races. No peak names or
// heights are shown for these, since they are not real places.
function genericRegion(seed, trail, label) {
  const R = rng(seed);
  const peaks = [];
  const n = trail ? 2 + Math.floor(R() * 2) : 2;
  for (let i = 0; i < n; i++) {
    peaks.push({
      x: 150 + R() * 900,
      y: 330 + R() * 240,
      h: trail ? 1300 + R() * 1000 : 450 + R() * 350,
      s: trail ? 110 + R() * 90 : 140 + R() * 80,
      n: '',
    });
  }
  const coastal = !trail || R() < 0.3;
  const ang = R() * Math.PI * 2;
  const ux = Math.cos(ang);
  const uy = Math.sin(ang);
  return {
    key: 'generic',
    name: label,
    area: trail ? 'ΟΡΕΙΝΟΣ ΑΓΩΝΑΣ' : 'ΟΔΙΚΟΣ ΑΓΩΝΑΣ',
    water: 0,
    peaks,
    // Sea beyond a line ~380 units from the centre, in a random direction.
    base: coastal ? (x, y) => sea((x - 600) * ux + (y - 450) * uy - 380) : () => 160,
  };
}

// One deterministic sheet per race (same race → same map on every visit).
export function buildRaceSheet({ slug = '', title = '', location = '', trail = false }) {
  const seed = hashString(slug || title) % 1e6;
  const hay = `${title} ${location}`.toLowerCase();
  const key = Object.keys(REGION_KEYWORDS).find((k) => REGION_KEYWORDS[k].some((w) => hay.includes(w)));
  const reg = key
    ? REGIONS.find((r) => r.key === key)
    : genericRegion(seed, trail, (location.split(',')[0] || 'ΕΛΛΑΔΑ').trim().toLocaleUpperCase('el-GR'));
  return buildSheet(reg, seed);
}
