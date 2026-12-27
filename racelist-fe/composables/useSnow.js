import { onBeforeUnmount, onMounted, watch } from 'vue';
import { createSnow, STEP } from '~/shared/snow';

// Runs the snow (shared/snow.js) on the page: finds the ledges, draws, and
// turns pointer input into pushes and throws.
//
// An element collects snow on its top edge when it has a `data-snow`
// attribute. An optional number limits the depth in px: data-snow="10".
// Elements with position: fixed work too.
//
// `layer` is an element covering the whole page. Drifts, balls and splats live
// in it, so they scroll natively with the content. `sky` is a canvas fixed to
// the viewport, for whatever is in the air. `active` turns it all on and off.

const PAD_TOP = 20; // room above a drift for heaps being pushed
const PAD_X = 8;
const SPLAT_MS = 7000;
const FLICK_MS = 90; // only the last moments of a drag decide the throw

// The snow lasts until the page is reloaded: it survives navigation, and
// turning the theme off and on.
let snow = null;
const ids = new WeakMap(); // element -> ledge id

// The same spot on the same page gets the same id every time it is rendered,
// so a page still has its snow when the visitor returns to it.
function ledgeId(el, taken) {
  if (!ids.has(el)) {
    const path = window.location.pathname.replace(/\/$/, '');
    const name = `${path} ${el.tagName} ${el.dataset.snow} ${el.className}`;
    let n = 0;
    while (taken.has(`${name} ${n}`)) n++;
    ids.set(el, `${name} ${n}`);
  }
  return ids.get(el);
}

export function useSnow({ layer, sky, active }) {
  let stop = null;

  onMounted(() => {
    watch(
      active,
      (on) => {
        stop?.();
        stop = on ? start(layer.value, sky.value) : null;
      },
      { immediate: true, flush: 'post' },
    );
  });
  onBeforeUnmount(() => {
    stop?.();
    stop = null;
  });
}

function start(layer, sky) {
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const small = window.innerWidth < 768;
  const maxDepth = small ? 70 : 110; // deep enough to bury the text above a ledge
  snow ??= createSnow({
    flakeCount: small ? 32 : 75,
    maxBallRadius: small ? 21 : 26,
    maxBalls: small ? 6 : 12,
  });

  const controller = new AbortController();
  const { signal } = controller;
  const skyCtx = sky.getContext('2d');
  const drifts = new Map(); // ledge id -> { canvas, ... }
  const ballEls = new Map(); // ball id -> { el, core, ... }
  const splats = new Set();
  const watched = new WeakSet();
  const resize = new ResizeObserver(measure);
  let origin = layer.getBoundingClientRect();
  let held = null;
  let last = null; // last pointer position, for pushing

  const toPage = (e) => ({ x: e.clientX - origin.left, y: e.clientY - origin.top });

  /* ---------- measuring ---------- */

  function measure() {
    origin = layer.getBoundingClientRect();
    const specs = [];
    const els = [...document.querySelectorAll('[data-snow]')];
    const taken = new Set(els.map((el) => ids.get(el)));
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (r.width < 40 || r.height < 8) continue; // hidden or tiny
      const style = getComputedStyle(el);
      const fixed = style.position === 'fixed';
      const id = ledgeId(el, taken);
      taken.add(id);
      if (fixed && !watched.has(el)) {
        watched.add(el);
        resize.observe(el); // resizes without the page noticing
      }
      specs.push({
        id,
        x: r.left - origin.left,
        y: r.top - origin.top,
        w: r.width,
        h: r.height,
        radius: parseFloat(style.borderTopLeftRadius) || 0,
        depth: Math.min(maxDepth, Number(el.dataset.snow) || maxDepth),
        fixed: fixed ? r.top : null,
      });
    }
    snow.setLedges(specs);
    const alive = new Set(specs.map((s) => s.id));
    for (const [id, drift] of drifts) {
      if (alive.has(id)) continue;
      drift.canvas.remove();
      drifts.delete(id);
    }
  }

  function sizeSky() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    sky.width = Math.round(window.innerWidth * dpr);
    sky.height = Math.round(window.innerHeight * dpr);
    skyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* ---------- drawing ---------- */

  function drawDrift(l) {
    let d = drifts.get(l.id);
    if (!d) {
      const canvas = document.createElement('canvas');
      canvas.className = 'snow-drift';
      canvas.addEventListener('click', clickThrough);
      layer.append(canvas);
      d = { canvas, ctx: canvas.getContext('2d'), w: 0, h: 0, place: '' };
      drifts.set(l.id, d);
      l.dirty = true;
    }
    // Only as tall as the snow (in steps, to avoid constant resizing), so on
    // touch screens the empty space above a drift stays free.
    let peak = 0;
    for (let i = 0; i < l.n; i++) peak = Math.max(peak, l.h[i] - l.base[i]);
    const above = Math.ceil(peak / 16) * 16 + PAD_TOP;
    const below = Math.ceil(Math.max(l.base[0], 0)) + 8;
    const w = Math.ceil(l.w + PAD_X * 2);
    const h = above + below;
    if (d.w !== w || d.h !== h) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      d.w = w;
      d.h = h;
      d.canvas.width = Math.round(w * dpr);
      d.canvas.height = Math.round(h * dpr);
      d.canvas.style.width = `${w}px`;
      d.canvas.style.height = `${h}px`;
      d.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      l.dirty = true;
    }
    const fixed = l.fixed !== null;
    const x0 = l.x - PAD_X + (fixed ? origin.left : 0);
    const place = `translate(${x0}px, ${(fixed ? l.fixed : l.y) - above}px)`;
    if (d.place !== place) {
      d.place = place;
      d.canvas.style.transform = place;
      d.canvas.style.position = fixed ? 'fixed' : '';
    }
    if (!l.dirty) return;
    l.dirty = false;

    const { ctx } = d;
    ctx.clearRect(0, 0, w, h);
    const x = (i) => PAD_X + (i + 0.5) * STEP;
    const top = (i) => above + l.base[i] - l.h[i];
    // One outline per patch of snow, so swept parts are really bare.
    let i = 0;
    while (i < l.n) {
      if (l.h[i] < 0.6) {
        i++;
        continue;
      }
      let end = i;
      while (end + 1 < l.n && l.h[end + 1] >= 0.6) end++;
      drawPatch(ctx, l, i, end, x, top, above);
      i = end + 1;
    }
  }

  function drawPatch(ctx, l, a, b, x, top, above) {
    const surface = () => {
      ctx.moveTo(x(a) - 3, above + l.base[a] + 1);
      ctx.quadraticCurveTo(x(a) - 3, top(a), x(a), top(a));
      for (let i = a; i < b; i++) {
        ctx.quadraticCurveTo(x(i), top(i), (x(i) + x(i + 1)) / 2, (top(i) + top(i + 1)) / 2);
      }
      ctx.lineTo(x(b), top(b));
      ctx.quadraticCurveTo(x(b) + 3, top(b), x(b) + 3, above + l.base[b] + 1);
    };
    const fill = ctx.createLinearGradient(0, above - Math.min(l.depth, 48), 0, above + 4);
    fill.addColorStop(0, '#ffffff');
    fill.addColorStop(0.55, '#f6fafe');
    fill.addColorStop(1, '#d5e2ee');
    ctx.beginPath();
    surface();
    for (let i = b; i >= a; i--) {
      // Deeper snow droops further over the edge.
      ctx.lineTo(x(i), above + l.base[i] + 1 + l.hang[i] * Math.min(1, l.h[i] / 9));
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.beginPath();
    surface();
    ctx.strokeStyle = 'rgba(92, 122, 150, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawSky(view) {
    skyCtx.clearRect(0, 0, view.w, view.h);
    skyCtx.fillStyle = '#fff';
    skyCtx.strokeStyle = 'rgba(92, 122, 150, 0.4)';
    skyCtx.lineWidth = 0.75;
    skyCtx.beginPath();
    for (const p of [...snow.flakes, ...snow.clumps]) {
      const y = p.y - view.y;
      if (y < -10 || y > view.h + 10) continue;
      skyCtx.moveTo(p.x + p.r, y);
      skyCtx.arc(p.x, y, p.r, 0, Math.PI * 2);
    }
    skyCtx.fill();
    skyCtx.stroke();
  }

  function drawBalls() {
    const alive = new Set();
    for (const b of snow.balls) {
      alive.add(b.id);
      let v = ballEls.get(b.id);
      if (!v) {
        const el = document.createElement('div');
        const core = document.createElement('i');
        el.className = 'snow-ball';
        el.append(core);
        el.addEventListener('pointerdown', (e) => grab(e, b, el));
        layer.append(el);
        v = { el, core, size: '', place: '', turn: '' };
        ballEls.set(b.id, v);
      }
      const size = `${(b.r * 2).toFixed(1)}px`;
      const place = `translate(${(b.x - b.r).toFixed(1)}px, ${(b.y - b.r).toFixed(1)}px)`;
      const turn = `rotate(${b.angle.toFixed(2)}rad)`;
      if (v.size !== size) v.el.style.width = v.el.style.height = v.size = size;
      if (v.place !== place) v.el.style.transform = v.place = place;
      if (v.turn !== turn) v.core.style.transform = v.turn = turn;
    }
    for (const [id, v] of ballEls) {
      if (alive.has(id)) continue;
      v.el.remove();
      ballEls.delete(id);
    }
  }

  // A splat is drawn once, then slides and fades with a CSS animation.
  function addSplat({ x, y, r, fixed }) {
    if (fixed) {
      x += origin.left;
      y += origin.top;
    }
    const size = Math.ceil(r * 5);
    const canvas = document.createElement('canvas');
    canvas.className = 'snow-splat';
    canvas.width = canvas.height = size * 2;
    canvas.style.cssText =
      `position:${fixed ? 'fixed' : 'absolute'};width:${size}px;height:${size}px;left:${x - size / 2}px;top:${y - size / 2}px;` +
      `animation-duration:${SPLAT_MS}ms`;
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    ctx.translate(size / 2, size / 2);
    ctx.fillStyle = '#fbfdff';
    ctx.shadowColor = 'rgba(70, 100, 130, 0.55)';
    ctx.shadowBlur = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
      const d = r * (0.8 + Math.random() * 1.3);
      const s = r * (0.1 + Math.random() * 0.26) * (d > r * 1.4 ? 0.6 : 1);
      ctx.moveTo(Math.cos(a) * d + s, Math.sin(a) * d);
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, s, 0, Math.PI * 2);
    }
    ctx.fill();
    layer.append(canvas);
    const timer = setTimeout(() => {
      canvas.remove();
      splats.delete(timer);
    }, SPLAT_MS);
    splats.add(timer);
  }

  /* ---------- pointer ---------- */

  function grab(e, ball, el) {
    if (held || e.button > 0) return;
    e.preventDefault();
    e.stopPropagation();
    el.setPointerCapture(e.pointerId);
    const p = toPage(e);
    held = {
      ball, el,
      pointer: e.pointerId,
      dx: ball.x - p.x,
      dy: ball.y - p.y,
      startX: e.clientX,
      startY: e.clientY,
      travelled: 0,
      trail: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }],
    };
    el.classList.add('is-held');
    snow.grab(ball);
  }

  function letGo(e) {
    const { ball, el, trail, travelled, dx } = held;
    held = null;
    last = null;
    el.classList.remove('is-held');
    if (e.type === 'pointercancel') {
      snow.release(ball, 0, 0);
      return;
    }
    if (travelled < 8) {
      // A plain click or tap: lob it away from the side that was hit, or
      // towards the open side when it was hit in the middle.
      const side = Math.abs(dx) > ball.r * 0.25 ? dx : window.innerWidth / 2 - e.clientX;
      snow.release(ball, (side < 0 ? -1 : 1) * 330, -640);
      return;
    }
    const from = trail.find((p) => e.timeStamp - p.t <= FLICK_MS);
    const dt = from ? (e.timeStamp - from.t) / 1000 : 0;
    if (dt < 0.004) snow.release(ball, 0, 0);
    else snow.release(ball, (e.clientX - from.x) / dt, (e.clientY - from.y) / dt);
  }

  function onMove(e) {
    if (held) {
      if (e.pointerId !== held.pointer) return;
      const p = toPage(e);
      held.travelled = Math.max(
        held.travelled,
        Math.hypot(e.clientX - held.startX, e.clientY - held.startY),
      );
      held.trail.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
      if (held.trail.length > 24) held.trail.shift();
      snow.moveHeld(held.ball, p.x + held.dx, p.y + held.dy);
      return;
    }
    if (!e.isPrimary) return;
    const p = toPage(e);
    // A long gap means the pointer jumped; do not sweep everything between.
    if (last && e.timeStamp - last.t < 120) {
      const dt = Math.max(0.004, (e.timeStamp - last.t) / 1000);
      snow.sweep(last.x, p.x, p.y, dt, e.pointerType === 'mouse' ? 10 : 20);
    }
    last = { ...p, t: e.timeStamp };
  }

  function onUp(e) {
    if (held?.pointer === e.pointerId) letGo(e);
    else last = null;
  }

  // On touch screens drifts take pointer events, to receive sideways swipes.
  // Pass plain taps on to whatever is underneath.
  function clickThrough(e) {
    e.stopPropagation();
    const canvas = e.currentTarget;
    canvas.style.pointerEvents = 'none';
    const under = document.elementFromPoint(e.clientX, e.clientY);
    canvas.style.pointerEvents = '';
    const control = under?.closest('a, button, input, select, textarea, label');
    control?.focus();
    control?.click();
  }

  /* ---------- running ---------- */

  let frame = 0;
  let before = performance.now();
  function tick(now) {
    frame = requestAnimationFrame(tick); // paused by the browser in hidden tabs
    const dt = Math.min(0.05, Math.max(0, now - before) / 1000);
    before = now;
    origin = layer.getBoundingClientRect();
    const view = { y: -origin.top, w: origin.width, h: window.innerHeight };
    // The page moved under a held ball: keep it at the pointer.
    if (held) {
      const p = held.trail[held.trail.length - 1];
      held.ball.x = p.x - origin.left + held.dx;
      held.ball.y = p.y - origin.top + held.dy;
    }
    snow.step(dt, view);
    for (const event of snow.takeEvents()) addSplat(event);
    for (const l of snow.ledges) {
      if (l.y > view.y - 200 && l.y < view.y + view.h + 200) drawDrift(l);
    }
    drawBalls();
    drawSky(view);
  }

  sizeSky();
  measure();
  layer.classList.toggle('is-touch', coarse);
  resize.observe(layer);
  // Catches moves that leave the page height unchanged (filters, images).
  const poll = setInterval(measure, 1000);
  window.addEventListener('resize', () => { sizeSky(); measure(); }, { signal });
  window.addEventListener('pointermove', onMove, { signal, passive: true });
  window.addEventListener('pointerup', onUp, { signal });
  window.addEventListener('pointercancel', onUp, { signal });
  frame = requestAnimationFrame(tick);

  return () => {
    if (held) snow.release(held.ball, 0, 0);
    cancelAnimationFrame(frame);
    clearInterval(poll);
    resize.disconnect();
    controller.abort();
    splats.forEach(clearTimeout);
    layer.replaceChildren();
    skyCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  };
}
