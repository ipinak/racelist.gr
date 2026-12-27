// Snow physics: flakes that settle on ledges, drifts that can be pushed, and
// snowballs. No DOM here (composables/useSnow.js measures and draws), so the
// whole simulation can be driven from a script.
//
// Units are px and seconds. Coordinates are relative to the page, not the
// viewport, so scrolling never moves settled snow.

export const STEP = 4; // width of one drift column

const GRAVITY = 1400;
const REPOSE = 1.4; // steepest stable slope between neighbouring columns
const EDGE_REPOSE = 2; // height an edge column can hold, in multiples of STEP
const MAX_CLUMPS = 120;
const FILL_TIME = 1500; // s for the background build-up alone to fill a ledge
const FLAKE_RATE = 0.0008; // snow per landing flake, per px of drift depth; higher piles up faster
const ROLL_FRICTION = 520;
const HARD_LANDING = 1000; // a dropped ball faster than this breaks
const PUSH_MEMORY = 0.25; // s without contact before a push counts as over
const FORM_DISTANCE = 50; // px of continuous pushing before a ball forms
const FORM_AREA = 110; // px² of heaped snow needed for a ball
const FIRST_BALL_RADIUS = 11;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Snow builds up at a steady pace and only slows near the top of the drift.
const growth = (h, cap) => clamp(3 * (1 - h / cap), 0, 1);

// Smooth 1D noise, 0 to 1, that never visibly repeats.
const hash = (n) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};
const noise = (x) => {
  const i = Math.floor(x);
  const t = x - i;
  return hash(i) + (hash(i + 1) - hash(i)) * t * t * (3 - 2 * t);
};

// How deep the snow gets along a ledge, as a share of its depth: broad mounds,
// smaller lumps on top, thin spots between, and more on the side the wind
// blows towards. Deep snow evens out into a blanket with wider, softer mounds.
function driftShape(seed, x, along, depth) {
  const wide = Math.max(1, depth / 40);
  const lumps =
    0.55 * noise(seed + x / (150 * wide)) +
    0.3 * noise(seed * 2 + x / (52 * wide)) +
    0.15 * noise(seed * 3 + x / (17 * wide));
  const lean = (hash(seed) - 0.5) * 0.7;
  const uneven = clamp((lumps - 0.5) * 2 + 0.52 + lean * (along * 2 - 1), 0.07, 1.3);
  const blanket = clamp((depth - 24) / 60, 0, 0.55);
  return uneven + (0.75 - uneven) * blanket;
}

export function createSnow({
  random = Math.random,
  flakeCount = 70,
  maxBallRadius = 26,
  maxBalls = 12,
} = {}) {
  let ledges = [];
  const parked = new Map(); // ledges not on the page now; they keep their snow
  const flakes = [];
  const clumps = [];
  const balls = [];
  const events = [];
  let view = { y: 0, w: 0, h: 0 };
  let time = 0;
  let nextId = 1;
  let ambientTimer = 0;
  let push = null; // the push in progress: { ledge, dir, dist, last }

  /* ---------- ledges ---------- */

  // Shape of the surface under the snow: 0 on the flat top, dropping away at
  // rounded corners. Snow starts a little inside a rounded corner.
  function shapeLedge(ledge, spec, heights) {
    const radius = Math.min(spec.radius || 0, spec.h / 2, spec.w / 2);
    const inset = radius * 0.4;
    const x = spec.x + inset;
    const w = spec.w - inset * 2;
    const n = Math.max(1, Math.floor(w / STEP));
    const base = new Float32Array(n);
    const cap = new Float32Array(n);
    const h = new Float32Array(n);
    const hang = new Float32Array(n); // how far snow droops over the edge
    // Each end is rounded off, one more gently than the other.
    const taper = [1, 2].map((k) =>
      Math.min(w / 2, spec.depth * (1.3 + hash(ledge.seed + k) * 0.8)));
    for (let i = 0; i < n; i++) {
      const edge = Math.min(i + 0.5, n - i - 0.5) * STEP;
      const d = radius - (edge + inset);
      base[i] = d > 0 ? radius - Math.sqrt(radius * radius - d * d) : 0;
      const px = i * STEP;
      const end = Math.min(1, edge / taper[i < n / 2 ? 0 : 1]);
      cap[i] = spec.depth * driftShape(ledge.seed, px, i / n, spec.depth) * (0.06 + 0.94 * Math.sin((end * Math.PI) / 2));
      hang[i] = 6 * Math.max(0, noise(ledge.seed * 5 + px / 26) * 1.7 - 0.7);
    }
    // A narrow ledge can fall entirely in a thin spot: give each one at least
    // one proper mound.
    const lift = Math.max(1, (spec.depth * 0.9) / Math.max(...cap));
    const dusting = Math.min(1, 40 / spec.depth); // start thin on deep ledges too
    for (let i = 0; i < n; i++) {
      cap[i] *= lift;
      h[i] = heights
        ? heights[Math.floor((i / n) * heights.length)]
        : cap[i] * dusting * (0.03 + 0.27 * noise(ledge.seed * 4 + (i * STEP) / 38));
    }
    Object.assign(ledge, {
      x, w, n, base, cap, h, hang,
      y: spec.y,
      depth: spec.depth,
      rect: { x: spec.x, y: spec.y, w: spec.w, h: spec.h },
      key: `${spec.w}|${spec.h}|${spec.radius}|${spec.depth}`,
      dirty: true,
      settling: true,
    });
  }

  // specs: [{ id, x, y, w, h, radius, depth, fixed }]. Known ids keep their
  // snow. `fixed` is the distance from the top of the viewport for a ledge that
  // stays put while the page scrolls, otherwise null.
  function setLedges(specs) {
    const known = new Map(ledges.map((l) => [l.id, l]));
    ledges = specs.map((spec) => {
      const old = known.get(spec.id) || parked.get(spec.id);
      known.delete(spec.id);
      parked.delete(spec.id);
      if (!old) {
        const ledge = { id: spec.id, seed: random() * 1000, fixed: spec.fixed ?? null };
        shapeLedge(ledge, spec);
        return ledge;
      }
      old.fixed = spec.fixed ?? null;
      const dx = spec.x - old.rect.x;
      const key = `${spec.w}|${spec.h}|${spec.radius}|${spec.depth}`;
      if (key !== old.key) {
        shapeLedge(old, spec, old.h);
      } else {
        old.x += dx;
        old.y = spec.y;
        old.rect.x = spec.x;
        old.rect.y = spec.y;
      }
      for (const b of balls) {
        if (b.ledge === old) b.x = clamp(b.x + dx, old.x, old.x + old.w);
      }
      return old;
    });
    for (const gone of known.values()) {
      parked.set(gone.id, gone);
      for (const b of balls) if (b.ledge === gone) drop(b, 0);
      if (push?.ledge === gone) push = null;
    }
  }

  const column = (l, x) => clamp(Math.floor((x - l.x) / STEP), 0, l.n - 1);
  const over = (l, x) => x >= l.x && x <= l.x + l.w;
  const surface = (l, x) => {
    const i = column(l, x);
    return l.y + l.base[i] - l.h[i];
  };
  const inside = (l, x, y) =>
    x > l.rect.x && x < l.rect.x + l.rect.w && y > l.rect.y && y < l.rect.y + l.rect.h;

  // Add `area` px² of snow as a small mound. Natural snowfall slows down as
  // the drift reaches its cap; moved snow always lands somewhere.
  function deposit(l, x, area, spread, natural = false) {
    const c = column(l, x);
    const reach = Math.ceil((spread * 2) / STEP);
    let total = 0;
    const weights = [];
    for (let i = Math.max(0, c - reach); i <= Math.min(l.n - 1, c + reach); i++) {
      const d = ((i - c) * STEP) / spread;
      const weight = Math.exp(-d * d);
      weights.push([i, weight]);
      total += weight;
    }
    for (const [i, weight] of weights) {
      const room = natural ? growth(l.h[i], l.cap[i]) : 1;
      l.h[i] += ((area / STEP) * weight * room) / total;
    }
    l.dirty = true;
    l.settling = true;
  }

  // Let steep snow slide sideways, and spill over the ends of the ledge.
  function settle(l) {
    const { h, base, n } = l;
    const limit = REPOSE * STEP;
    let moved = false;
    for (let pass = 0; pass < 3; pass++) {
      for (let k = 0; k < n - 1; k++) {
        const i = pass % 2 ? n - 2 - k : k;
        const slope = h[i] - base[i] - (h[i + 1] - base[i + 1]);
        const extra = Math.abs(slope) - limit;
        if (extra <= 0.05) continue;
        const from = slope > 0 ? i : i + 1;
        const to = slope > 0 ? i + 1 : i;
        const amount = Math.min(extra * 0.4, h[from]);
        if (amount < 0.02) continue;
        h[from] -= amount;
        h[to] += amount;
        moved = true;
      }
    }
    for (const [i, dir] of [[0, -1], [n - 1, 1]]) {
      const extra = h[i] - EDGE_REPOSE * STEP;
      if (extra > 0.5) {
        h[i] -= extra;
        addClump(dir < 0 ? l.x - 3 : l.x + l.w + 3, l.y - 2, dir * 30, 0, extra * STEP);
        moved = true;
      }
    }
    if (moved) l.dirty = true;
    l.settling = moved;
  }

  /* ---------- falling snow ---------- */

  function spawnFlake(f, y) {
    f.r = 1.2 + random() * 2.4;
    f.x = random() * view.w;
    f.y = y;
    f.vy = 34 + f.r * 16 + random() * 14;
    f.phase = random() * Math.PI * 2;
    return f;
  }

  function stepFlakes(dt, near) {
    while (flakes.length < flakeCount) {
      flakes.push(spawnFlake({}, view.y + random() * view.h));
    }
    const top = view.y - 12;
    const span = view.h + 24;
    for (const f of flakes) {
      const before = f.y;
      f.y += f.vy * dt;
      f.x += Math.sin(time * 0.9 + f.phase) * 14 * dt;
      if (f.y > top + span || f.y < top) {
        // Left the screen, by falling or because the page scrolled.
        const y = top + ((((f.y - top) % span) + span) % span);
        if (f.y > top + span && f.y - before < span) f.x = random() * view.w;
        f.y = y;
        continue;
      }
      for (const l of near) {
        if (!over(l, f.x)) continue;
        const s = surface(l, f.x);
        // Some flakes drift past in front, so lower ledges get snow too.
        if (before < s && f.y >= s && random() < 0.65) {
          deposit(l, f.x, (26 + f.r * 22) * FLAKE_RATE * l.depth, 14, true);
          spawnFlake(f, top);
          break;
        }
      }
    }
  }

  // Slow build-up everywhere, so ledges off screen (or too narrow to catch
  // many flakes) are not bare when the visitor reaches them.
  function ambientSnow(dt) {
    ambientTimer += dt;
    if (ambientTimer < 0.5) return;
    const share = ambientTimer / FILL_TIME;
    ambientTimer = 0;
    for (const l of [...ledges, ...parked.values()]) {
      let gained = 0;
      for (let i = 0; i < l.n; i++) {
        const more = l.cap[i] * share * growth(l.h[i], l.cap[i]);
        l.h[i] += more;
        gained += more;
      }
      if (gained / l.n > 0.01) l.dirty = true;
    }
  }

  function addClump(x, y, vx, vy, area) {
    if (clumps.length >= MAX_CLUMPS) {
      clumps[clumps.length - 1].area += area;
      return;
    }
    clumps.push({ x, y, vx, vy, area, r: clamp(Math.sqrt(area / Math.PI), 1.2, 6) });
  }

  function stepClumps(dt, near) {
    for (let k = clumps.length - 1; k >= 0; k--) {
      const c = clumps[k];
      const before = c.y;
      c.vy += GRAVITY * 0.6 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      let done = c.y > view.y + view.h + 200;
      for (const l of near) {
        if (done) break;
        if (c.vy <= 0 || !over(l, c.x)) continue;
        const s = surface(l, c.x);
        if (before < s && c.y >= s) {
          deposit(l, c.x, c.area, 10);
          done = true;
        }
      }
      if (done) clumps.splice(k, 1);
    }
  }

  /* ---------- snowballs ---------- */

  const area = (b) => Math.PI * b.r * b.r;

  function addBall(x, y, r, ledge = null) {
    const b = {
      id: nextId++,
      x, y, r,
      vx: 0, vy: 0, angle: 0,
      state: ledge ? 'roll' : 'fall', // roll | fall | thrown | held
      ledge,
      air: 0,
      within: null,
    };
    balls.push(b);
    return b;
  }

  function drop(b, vx) {
    b.state = 'fall';
    b.ledge = null;
    b.vx = vx;
    b.vy = 0;
  }

  // Roll from one x to another, picking up the snow in between.
  function rollTo(b, x) {
    const l = b.ledge;
    const from = b.x;
    b.x = x;
    b.angle += (x - from) / b.r;
    if (b.r >= maxBallRadius || Math.abs(x - from) < 0.1) return;
    const half = b.r * 0.6;
    const a = column(l, Math.min(from, x) - half);
    const z = column(l, Math.max(from, x) + half);
    let picked = 0;
    for (let i = a; i <= z; i++) {
      const amount = l.h[i] * 0.6;
      l.h[i] -= amount;
      picked += amount * STEP;
    }
    if (!picked) return;
    // Packed snow is denser than a drift, so only part of it adds to the size.
    b.r = Math.min(maxBallRadius, Math.sqrt((area(b) + picked * 0.18) / Math.PI));
    l.dirty = true;
    l.settling = true;
  }

  const rest = (b) => surface(b.ledge, b.x) - b.r * 0.85;

  function splat(b, ledge) {
    b.state = 'gone';
    events.push({ type: 'splat', x: b.x, y: b.y, r: b.r, fixed: ledge.fixed !== null });
    let left = area(b);
    if (ledge && Math.abs(b.y - ledge.y) < b.r * 2) {
      deposit(ledge, b.x, left * 0.6, b.r);
      left *= 0.4;
    }
    const pieces = 8 + Math.round(b.r / 3);
    for (let i = 0; i < pieces; i++) {
      const a = Math.PI * (1 + random());
      const speed = 90 + random() * 220;
      addClump(
        b.x, b.y,
        Math.cos(a) * speed + b.vx * 0.12,
        Math.sin(a) * speed,
        (left * (0.4 + random() * 0.6)) / pieces,
      );
    }
  }

  function flyBall(b, dt, near) {
    const steps = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 10));
    const d = dt / steps;
    for (let s = 0; s < steps; s++) {
      const before = b.y + b.r * 0.85;
      b.vy += GRAVITY * d;
      b.x += b.vx * d;
      b.y += b.vy * d;
      b.angle += (b.vx / b.r) * d * 0.5;
      b.air += d;

      if (b.state === 'thrown') {
        // Break on the first card entered. Cards the ball started in front of
        // only count once it has had a moment to fly.
        for (const l of near) {
          if (!inside(l, b.x, b.y)) {
            b.within.delete(l.id);
          } else if (!b.within.has(l.id) || (b.air > 0.35 && b.vy > 0)) {
            splat(b, l);
            return;
          }
        }
        continue;
      }
      const after = b.y + b.r * 0.85;
      for (const l of near) {
        if (b.vy <= 0 || !over(l, b.x)) continue;
        const top = surface(l, b.x);
        if (before > top || after < top) continue;
        if (b.vy > HARD_LANDING) {
          splat(b, l);
        } else {
          b.state = 'roll';
          b.ledge = l;
          b.vy = 0;
          b.y = rest(b);
        }
        return;
      }
    }
    if (b.y > view.y + view.h + 400 || b.x < -120 || b.x > view.w + 120) {
      b.state = 'gone';
    }
  }

  function stepBalls(dt, near) {
    for (const b of balls) {
      if (b.state === 'fall' || b.state === 'thrown') {
        flyBall(b, dt, near);
      } else if (b.state === 'roll') {
        if (b.vx) {
          const slow = Math.min(Math.abs(b.vx), ROLL_FRICTION * dt);
          b.vx -= Math.sign(b.vx) * slow;
          rollTo(b, b.x + b.vx * dt);
        }
        if (over(b.ledge, b.x)) b.y = rest(b);
        else drop(b, b.vx || (b.x < b.ledge.x ? -40 : 40));
      }
    }
    // Rolling balls shove each other along instead of overlapping.
    for (const a of balls) {
      for (const b of balls) {
        if (a.x >= b.x || a.state !== 'roll' || b.state !== 'roll') continue;
        if (a.ledge !== b.ledge) continue;
        const overlap = a.r + b.r - (b.x - a.x);
        if (overlap <= 0) continue;
        if (Math.abs(a.vx) >= Math.abs(b.vx)) b.x += overlap;
        else a.x -= overlap;
        const shared = (a.vx + b.vx) / 2;
        a.vx = shared;
        b.vx = shared;
      }
    }
    for (let k = balls.length - 1; k >= 0; k--) {
      if (balls[k].state === 'gone') balls.splice(k, 1);
    }
  }

  function grab(b) {
    b.state = 'held';
    b.ledge = null;
    b.vx = 0;
    b.vy = 0;
    push = null;
  }

  function moveHeld(b, x, y) {
    b.angle += (x - b.x) / (b.r * 3);
    b.x = x;
    b.y = y;
  }

  // Let go. Without a real flick the ball just drops to the next ledge.
  function release(b, vx, vy) {
    if (Math.hypot(vx, vy) < 120) {
      drop(b, vx);
      return;
    }
    const slow = Math.min(1, 2600 / Math.hypot(vx, vy));
    b.state = 'thrown';
    b.vx = vx * slow;
    b.vy = vy * slow;
    b.air = 0;
    b.within = new Set(ledges.filter((l) => inside(l, b.x, b.y)).map((l) => l.id));
  }

  /* ---------- pushing ---------- */

  // The pointer moved from x0 to x1 at height y. `radius` is how wide the
  // pointer is (a finger is wider than a cursor).
  function sweep(x0, x1, y, dt, radius) {
    const dx = x1 - x0;
    if (Math.abs(dx) < 0.5) return;
    const dir = Math.sign(dx);
    for (const l of ledges) {
      if (Math.max(x0, x1) < l.x - radius || Math.min(x0, x1) > l.x + l.w + radius) continue;
      if (y > l.y + radius || y < l.y - l.depth * 2 - maxBallRadius - radius) continue;

      const going = push && push.ledge === l && push.dir === dir && time - push.last < PUSH_MEMORY;
      const dist = (going ? push.dist : 0) + Math.abs(dx);

      const pushed = dist > 24 && pushBall(l, x0, x1, dir, y, dt, radius);
      const moved = plough(l, x0, x1, dir, y, radius);
      if (!pushed && moved < 1) continue;
      push = { ledge: l, dir, dist, last: time };
      if (!pushed && dist > FORM_DISTANCE) formBall(l, x1, dir, radius);
      return;
    }
  }

  // Scoop the snow the pointer passed through and heap it up in front.
  function plough(l, x0, x1, dir, y, radius) {
    const lo = Math.min(x0, x1) - radius * 0.5;
    const hi = Math.max(x0, x1) + radius * 0.5;
    if (hi < l.x || lo > l.x + l.w) return 0;
    let moved = 0;
    for (let i = column(l, lo); i <= column(l, hi); i++) {
      const top = l.y + l.base[i] - l.h[i];
      const amount = clamp(y + radius - top, 0, l.h[i]) * 0.9;
      l.h[i] -= amount;
      moved += amount * STEP;
    }
    if (moved < 0.5) return 0;
    const ahead = x1 + dir * (radius * 0.5 + 10);
    if (over(l, ahead)) {
      deposit(l, ahead, moved, 8);
    } else {
      const edge = dir < 0 ? l.x - 4 : l.x + l.w + 4;
      const pieces = clamp(Math.round(moved / 40), 1, 6);
      for (let i = 0; i < pieces; i++) {
        addClump(edge, l.y - 2 - random() * 8, dir * (40 + random() * 90), -random() * 60, moved / pieces);
      }
    }
    l.dirty = true;
    l.settling = true;
    return moved;
  }

  function formBall(l, x, dir, radius) {
    if (balls.length >= maxBalls) return;
    if (balls.some((b) => b.ledge === l && Math.abs(b.x - x) < 70)) return;
    const near = x + dir * radius * 0.5;
    const far = near + dir * 40;
    if (!over(l, near) || !over(l, far)) return;
    const a = column(l, Math.min(near, far));
    const z = column(l, Math.max(near, far));
    let heap = 0;
    for (let i = a; i <= z; i++) heap += l.h[i] * STEP;
    if (heap < FORM_AREA) return;
    const used = Math.min(heap * 0.9, Math.PI * FIRST_BALL_RADIUS ** 2);
    for (let i = a; i <= z; i++) l.h[i] *= 1 - used / heap;
    const r = Math.sqrt(used / Math.PI);
    const b = addBall(x + dir * (radius * 0.5 + r), l.y, r, l);
    b.y = rest(b);
    l.dirty = true;
    l.settling = true;
  }

  function pushBall(l, x0, x1, dir, y, dt, radius) {
    let pushed = false;
    for (const b of balls) {
      if (b.ledge !== l || b.state !== 'roll') continue;
      if (y < b.y - b.r - radius) continue;
      const behind = (b.x - x0) * dir > -b.r * 0.5;
      const target = x1 + dir * (radius * 0.5 + b.r);
      if (!behind || (target - b.x) * dir < 0) {
        // Rolling on just ahead of the pointer still counts as being pushed.
        if (behind && (b.x - x1) * dir < radius + b.r * 2.5) pushed = true;
        continue;
      }
      rollTo(b, target);
      b.vx = clamp((x1 - x0) / dt, -520, 520);
      pushed = true;
    }
    return pushed;
  }

  /* ---------- main loop ---------- */

  function step(dt, nextView) {
    time += dt;
    view = nextView;
    for (const l of ledges) {
      if (l.fixed !== null) l.y = l.rect.y = view.y + l.fixed;
    }
    const near = ledges.filter(
      (l) => l.y > view.y - 600 && l.y < view.y + view.h + 200
        || (l.rect.y < view.y + view.h && l.rect.y + l.rect.h > view.y),
    );
    stepFlakes(dt, near);
    ambientSnow(dt);
    stepClumps(dt, near);
    stepBalls(dt, near);
    for (const l of ledges) if (l.settling) settle(l);
  }

  return {
    step, setLedges, sweep, grab, moveHeld, release,
    flakes, clumps, balls,
    get ledges() { return ledges; },
    takeEvents: () => events.splice(0),
  };
}
