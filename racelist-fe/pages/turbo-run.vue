<template>
  <div class="turbo">
    <header class="t-head">
      <NuxtLink to="/" class="t-logo">RACELIST<span>»</span>GR</NuxtLink>
      <span class="t-chip">TURBO RUN · ARCADE</span>    </header>

    <div ref="stageEl" class="t-stage">
      <canvas ref="canvasEl" class="t-canvas" :width="canvasW" :height="H" />

      <!-- HUD -->
      <div v-if="screen === 'race' || screen === 'countdown'" class="t-hud">
        <div class="t-hud-row">
          <span class="t-pill">POS {{ hud.pos }}/{{ hud.total }}</span>
          <span class="t-pill">{{ fmtTime(hud.time) }}</span>
          <span class="t-pill">{{ hud.km }} km</span>
        </div>
        <div class="t-bar">
          <span>ΑΝΤΟΧΗ</span>
          <i><b :style="{ width: hud.stamina + '%', background: hud.stamina < 25 ? '#E8202A' : '#FFD23F' }" /></i>
        </div>
        <div v-if="hud.boost" class="t-boost">GEL BOOST!</div>
      </div>

      <div v-if="screen === 'countdown'" class="t-count">{{ countdown > 0 ? countdown : 'GO!' }}</div>

      <!-- Menu -->
      <div v-if="screen === 'menu'" class="t-overlay">
        <div class="t-chip">PRESS START · 2026</div>
        <h1>Select stage</h1>
        <div class="t-tracks">
          <button
            v-for="(t, i) in TRACKS"
            :key="t.id"
            class="t-tile"
            :style="{ background: `linear-gradient(120deg, ${t.c1}, ${t.c2})` }"
            @click="startRace(i)"
          >
            <div class="t-tile-top"><span>STAGE 0{{ i + 1 }}</span><span>{{ t.kind }}</span></div>
            <div class="t-tile-name">{{ t.name }}</div>
            <div class="t-tile-meta">
              <span>{{ t.km }} km</span><span>↗ {{ t.elev }} m</span>
              <span>PB {{ best[t.id] ? fmtTime(best[t.id]) : '--:--' }}</span>
            </div>
          </button>
        </div>
        <p class="t-help">
          <b>Desktop:</b> WASD / βελάκια — πάνω για σπριντ, κάτω για φρένο.<br/>
          <b>Κινητό:</b> joystick κάτω αριστερά.<br/>
          💧 νερό = αντοχή · ⚡ gel = boost · απόφυγε πέτρες, κώνους και λακκούβες!
        </p>
        <div class="t-share">
          <button class="t-share-btn" @click="share('native', 'menu')">📣 Μοιράσου το παιχνίδι</button>
          <span v-if="copied" class="t-copied">Το link αντιγράφηκε!</span>
        </div>
      </div>

      <!-- Finish -->
      <div v-if="screen === 'finish'" class="t-overlay">
        <div class="t-chip">FINISH!</div>
        <h1>{{ result.pos === 1 ? 'Νίκη!' : `${result.pos}η θέση` }}</h1>
        <p class="t-big">{{ fmtTime(result.time) }}</p>
        <p v-if="result.pb" class="t-pb">NEW HI-SCORE!</p>
        <div class="t-btns">
          <button class="t-go" @click="startRace(trackIdx)">ΞΑΝΑ »</button>
          <button class="t-go t-go-alt" @click="screen = 'menu'">STAGES</button>
        </div>
        <div class="t-share">
          <span>Προκάλεσε τους φίλους σου:</span>
          <button class="t-share-btn" @click="share('native', 'finish')">📣 Share</button>
          <a class="t-share-btn" :href="waLink" target="_blank" rel="noopener" @click="share('whatsapp', 'finish', true)">WhatsApp</a>
          <a class="t-share-btn" :href="fbLink" target="_blank" rel="noopener" @click="share('facebook', 'finish', true)">Facebook</a>
          <a class="t-share-btn" :href="xLink" target="_blank" rel="noopener" @click="share('x', 'finish', true)">X</a>
          <span v-if="copied" class="t-copied">Το link αντιγράφηκε!</span>
        </div>
      </div>

      <!-- Joystick (touch only) -->
      <div
        v-show="isTouch && screen === 'race'"
        class="t-joy"
        @touchstart.prevent="joyStart"
        @touchmove.prevent="joyMove"
        @touchend.prevent="joyEnd"
        @touchcancel.prevent="joyEnd"
      >
        <div class="t-joy-knob" :style="{ transform: `translate(${knob.x}px, ${knob.y}px)` }" />
      </div>
    </div>

    <footer class="t-foot">
      <a href="https://techpals.eu" target="_blank" rel="noopener" class="t-credit">made by <b>techpals.eu</b></a>
    </footer>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';

const PAGE_TITLE = 'Turbo Run — παιχνίδι τρεξίματος | racelist.gr';
const PAGE_DESC = 'Τρέξε σε 6 ελληνικές διαδρομές, απόφυγε εμπόδια και κέρδισε τους αντιπάλους. Δωρεάν arcade παιχνίδι από το racelist.gr.';
useSeoMeta({
  title: PAGE_TITLE,
  description: PAGE_DESC,
  ogTitle: 'Turbo Run — μπορείς να με κερδίσεις;',
  ogDescription: PAGE_DESC,
  twitterCard: 'summary',
});

// ---------- analytics (GA via nuxt-gtag; respects the site's consent mode) ----------
const { gtag } = useGtag();
function track(event, params = {}) {
  try { gtag('event', event, { game: 'turbo_run', ...params }); } catch { /* ignore */ }
}

// ---------- sharing ----------
const GAME_URL = 'https://racelist.gr/turbo-run';
const copied = ref(false);
const shareText = computed(() => {
  const t = TRACKS[trackIdx.value];
  return `Έτρεξα ${t.name} στο Turbo Run σε ${fmtTime(result.time)} (${result.pos}η θέση)! Μπορείς καλύτερα; 🏃‍♂️`;
});
const waLink = computed(() => `https://wa.me/?text=${encodeURIComponent(`${shareText.value} ${GAME_URL}`)}`);
const fbLink = computed(() => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(GAME_URL)}`);
const xLink = computed(() => `https://x.com/intent/post?text=${encodeURIComponent(shareText.value)}&url=${encodeURIComponent(GAME_URL)}`);

async function share(method, from, linkOnly = false) {
  track('share', { method, content_type: 'game', item_id: 'turbo_run', from, track: TRACKS[trackIdx.value].id });
  if (linkOnly) return;
  const text = from === 'finish' ? shareText.value : 'Παίξε Turbo Run στο racelist.gr 🏃‍♂️';
  if (navigator.share) {
    try { await navigator.share({ title: 'Turbo Run', text, url: GAME_URL }); } catch { /* cancelled */ }
    return;
  }
  try {
    await navigator.clipboard.writeText(`${text} ${GAME_URL}`);
    copied.value = true;
    setTimeout(() => (copied.value = false), 2500);
  } catch { /* ignore */ }
}

let W = 480; // logical width follows the screen's aspect ratio (height stays 720)
const canvasW = ref(W);
const H = 720;
const PLAYER_Y = H * 0.74;
const TW = 170; // track width

const TRACKS = [
  {
    id: 'zagori', name: 'Ζαγόρι 54K', kind: 'ΟΡΕΙΝΟΣ', km: 54, elev: 1240, len: 18000,
    c1: '#1F5BFF', c2: '#E8202A', type: 'trail',
    bg: '#2f6b3a', surface: '#a9794a', edge: '#6b4a2b',
    curve: (d) => Math.sin(d / 420) * 110 + Math.sin(d / 157) * 35,
    elevF: (d) => Math.sin(d / 900) * 120 + Math.sin(d / 330) * 40,
    obstacles: ['rock', 'root', 'rock'], rivals: [228, 236, 244],
    bridges: [5200, 12400],
    landmarks: [
      { kind: 'stoneHouse', d: 2400, side: 1 }, { kind: 'stoneHouse', d: 2700, side: -1 },
      { kind: 'monastery', d: 8600, side: 1 }, { kind: 'stoneHouse', d: 15200, side: -1 },
      { kind: 'bridgeSign', d: 5200, side: 1, label: 'ΓΕΦΥΡΙ ΚΑΛΟΓΕΡΙΚΟ' },
      { kind: 'bridgeSign', d: 12400, side: 1, label: 'ΓΕΦΥΡΙ ΚΟΚΚΟΡΗ' },
      { kind: 'gorge', d: 10400, side: -1 }, { kind: 'stairs', d: 16600, side: 1 },
    ],
  },
  {
    id: 'athens', name: 'Αθήνα 42K', kind: 'ΟΔΙΚΟΣ', km: 42.2, elev: 250, len: 20000,
    c1: '#1F5BFF', c2: '#5BC8FF', type: 'road',
    bg: '#8a8f99', surface: '#3b3f47', edge: '#ffffff',
    curve: (d) => Math.sin(d / 900) * 60,
    elevF: (d) => Math.min(d, 13000) * 0.03 - Math.max(0, d - 13000) * 0.05,
    obstacles: ['cone', 'puddle', 'cone'], rivals: [250, 258, 266],
    landmarks: [
      { kind: 'marathonTomb', d: 1200, side: 1 }, { kind: 'parthenon', d: 15500, side: 1 },
      { kind: 'parthenon', d: 18200, side: -1 }, { kind: 'stadium', d: 19750, side: 0 },
      { kind: 'flame', d: 600, side: -1 }, { kind: 'zeusTemple', d: 16800, side: -1 },
      { kind: 'glassRunner', d: 17300, side: 1 }, { kind: 'olive', d: 7000, side: -1 },
    ],
  },
  {
    id: 'olympus', name: 'Όλυμπος 44K', kind: 'ΟΡΕΙΝΟΣ', km: 44, elev: 3200, len: 18000,
    c1: '#0F3FB8', c2: '#1F5BFF', type: 'mountain',
    bg: '#5c6670', surface: '#c9b48c', edge: '#e9eef5',
    curve: (d) => Math.sin(d / 260) * 120 + Math.cos(d / 610) * 30,
    elevF: (d) => Math.sin((d / 18000) * Math.PI) * 900 + Math.sin(d / 200) * 15,
    obstacles: ['rock', 'snow', 'root'], rivals: [222, 230, 238],
    landmarks: [
      { kind: 'refuge', d: 4200, side: -1 }, { kind: 'summit', d: 9000, side: 1 },
      { kind: 'refuge', d: 13800, side: 1 },
      { kind: 'dion', d: 900, side: 1 }, { kind: 'throne', d: 10600, side: -1 },
      { kind: 'chamois', d: 6600, side: 1 }, { kind: 'chamois', d: 15200, side: -1 },
      { kind: 'waterfall', d: 16400, side: 1 },
      { kind: 'litochoroChurch', d: 17100, side: -1 },
      { kind: 'litochoroHouse', d: 17450, side: 1 }, { kind: 'litochoroHouse', d: 17700, side: -1 },
    ],
    finishName: 'ΛΙΤΟΧΩΡΟ',
  },
  {
    id: 'ioannina', name: 'Ιωάννινα Lake Run', kind: 'ΛΙΜΝΗ', km: 21.1, elev: 40, len: 15000,
    c1: '#0F3FB8', c2: '#5BC8FF', type: 'trail', water: '#2f7fb8',
    bg: '#3d7a45', surface: '#c2a878', edge: '#e8dcc8',
    curve: (d) => Math.sin(d / 700) * 70 + Math.sin(d / 230) * 20,
    elevF: (d) => Math.sin(d / 500) * 6,
    obstacles: ['root', 'puddle', 'rock'], rivals: [240, 248, 256],
    landmarks: [
      { kind: 'island', d: 3200, side: -1 }, { kind: 'castle', d: 7000, side: -1 },
      { kind: 'island', d: 11000, side: -1 }, { kind: 'castle', d: 14200, side: -1 },
      { kind: 'boat', d: 5000, side: -1 }, { kind: 'clockTower', d: 9000, side: 1 },
      { kind: 'boat', d: 12600, side: -1 }, { kind: 'planeTree', d: 1500, side: 1 },
    ],
  },
  {
    id: 'thessaloniki', name: 'Θεσσαλονίκη 10K', kind: 'ΟΔΙΚΟΣ', km: 10, elev: 15, len: 11000,
    c1: '#E8202A', c2: '#FFD23F', type: 'road', water: '#1F5BFF',
    bg: '#9aa0aa', surface: '#3b3f47', edge: '#ffffff',
    curve: (d) => Math.sin(d / 1100) * 40,
    elevF: (d) => Math.sin(d / 700) * 3,
    obstacles: ['cone', 'puddle', 'cone'], rivals: [262, 270, 278],
    landmarks: [
      { kind: 'whiteTower', d: 2600, side: 1 }, { kind: 'umbrellas', d: 5400, side: -1 },
      { kind: 'whiteTower', d: 8200, side: 1 }, { kind: 'umbrellas', d: 10300, side: -1 },
      { kind: 'alexander', d: 4000, side: 1 }, { kind: 'kamara', d: 6800, side: 1 },
      { kind: 'boat', d: 1400, side: -1 }, { kind: 'boat', d: 7600, side: -1 },
    ],
  },
  {
    id: 'heraklion', name: 'Ηράκλειο 21K', kind: 'ΗΜΙΜΑΡΑΘΩΝΙΟΣ', km: 21.1, elev: 150, len: 15000,
    c1: '#E8202A', c2: '#1F5BFF', type: 'road', water: '#1F5BFF',
    bg: '#c4a97a', surface: '#45484f', edge: '#ffffff',
    curve: (d) => Math.sin(d / 600) * 70 + Math.cos(d / 250) * 15,
    elevF: (d) => Math.sin(d / 1200) * 50 + Math.sin(d / 380) * 12,
    obstacles: ['cone', 'rock', 'cone'], rivals: [244, 252, 260],
    landmarks: [
      { kind: 'koules', d: 2200, side: -1 }, { kind: 'lions', d: 6200, side: 1 },
      { kind: 'koules', d: 10200, side: -1 }, { kind: 'lions', d: 13400, side: 1 },
      { kind: 'knossos', d: 4200, side: 1 }, { kind: 'agiosTitos', d: 8200, side: 1 },
      { kind: 'boat', d: 3200, side: -1 }, { kind: 'olive', d: 11800, side: 1 },
    ],
  },
];

const canvasEl = ref(null);
const stageEl = ref(null);
const screen = ref('menu');
const countdown = ref(3);
const trackIdx = ref(0);
const isTouch = ref(false);
const knob = reactive({ x: 0, y: 0 });
const hud = reactive({ pos: 1, total: 4, time: 0, km: '0.0', stamina: 100, boost: false });
const result = reactive({ pos: 1, time: 0, pb: false });
const best = reactive({});

const keys = new Set();
const joy = { x: 0, y: 0, id: null, cx: 0, cy: 0 };
let g = null;
let racesStarted = 0;
let racesFinished = 0;
let raf = 0;
let last = 0;

function fmtTime(t) {
  const m = Math.floor(t / 60);
  const s = (t % 60).toFixed(1).padStart(4, '0');
  return `${m}:${s}`;
}

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

function startRace(i) {
  trackIdx.value = i;
  const t = TRACKS[i];
  const r = rng(1234 + i * 77 + Math.floor(Math.random() * 1000));
  const items = [];
  for (let d = 400; d < t.len - 150; d += 70 + r() * 90) {
    const roll = r();
    const kind = roll < 0.12 ? 'water' : roll < 0.19 ? 'gel' : t.obstacles[Math.floor(r() * 3)];
    items.push({ d, x: (r() - 0.5) * (TW - 40), kind, hit: false });
  }
  g = {
    t,
    items,
    time: 0,
    player: { d: 0, x: 0, speed: 0, stamina: 100, stun: 0, boost: 0, phase: 0 },
    rivals: t.rivals.map((sp, k) => ({ d: 0, x: (k - 1) * 45 - 10, base: sp, phase: k, look: RIVAL_LOOKS[k], wob: r() * 10 })),
    particles: [],
    hits: 0,
    pickups: 0,
  };
  g.player.x = 50;
  racesStarted += 1;
  track('game_start', { track: t.id, attempt: racesStarted, input: isTouch.value ? 'touch' : 'keyboard' });
  screen.value = 'countdown';
  countdown.value = 3;
  const tick = () => {
    if (screen.value !== 'countdown') return;
    countdown.value -= 1;
    if (countdown.value < 0) screen.value = 'race';
    else setTimeout(tick, 700);
  };
  setTimeout(tick, 700);
}

function slopeAt(d) {
  return (g.t.elevF(d + 10) - g.t.elevF(d - 10)) / 20; // rise per unit
}

function update(dt) {
  const p = g.player;
  const t = g.t;
  let ix = joy.x;
  let iy = joy.y;
  if (keys.has('a') || keys.has('arrowleft')) ix = -1;
  if (keys.has('d') || keys.has('arrowright')) ix = 1;
  if (keys.has('w') || keys.has('arrowup')) iy = -1;
  if (keys.has('s') || keys.has('arrowdown')) iy = 1;

  const racing = screen.value === 'race';
  if (racing) g.time += dt;

  // target speed
  let target = 230;
  const sprint = iy < -0.3 && p.stamina > 0;
  if (sprint) { target = 230 + 120 * -iy; p.stamina = Math.max(0, p.stamina - 22 * dt * -iy); }
  else { p.stamina = Math.min(100, p.stamina + 6 * dt); }
  if (iy > 0.3) target = 230 - 120 * iy;
  if (p.stamina <= 0) target = Math.min(target, 180);
  const slope = slopeAt(p.d);
  target *= Math.max(0.55, Math.min(1.3, 1 - slope * 2.2));
  const off = Math.abs(p.x - 0) > TW / 2 - 10;
  if (off) target *= 0.5;
  if (p.boost > 0) { target += 140; p.boost -= dt; }
  if (p.stun > 0) { target = 50; p.stun -= dt; }
  if (!racing) target = 0;
  p.speed += (target - p.speed) * Math.min(1, dt * 3);
  p.d += p.speed * dt;
  p.x += ix * 260 * dt;
  p.x = Math.max(-TW / 2 - 60, Math.min(TW / 2 + 60, p.x));
  p.phase += p.speed * dt * 0.06;

  // rivals
  for (const rv of g.rivals) {
    if (!racing) continue;
    const s = slopeAt(rv.d);
    const v = rv.base * Math.max(0.55, Math.min(1.3, 1 - s * 2.2)) * (1 + Math.sin(g.time * 0.7 + rv.wob) * 0.06);
    rv.d += v * dt;
    rv.x = Math.sin(g.time * 0.5 + rv.wob) * 40 + (rv.phase - 1) * 30;
    rv.phase2 = (rv.phase2 || 0) + v * dt * 0.06;
  }

  // collisions
  for (const it of g.items) {
    if (it.hit) continue;
    const dy = it.d - p.d;
    if (Math.abs(dy) < 16 && Math.abs(it.x - p.x) < 22) {
      it.hit = true;
      if (it.kind === 'water' || it.kind === 'gel') g.pickups += 1; else g.hits += 1;
      if (it.kind === 'water') { p.stamina = Math.min(100, p.stamina + 40); burst(it, '#5BC8FF'); }
      else if (it.kind === 'gel') { p.boost = 2.2; burst(it, '#FFD23F'); }
      else if (it.kind === 'puddle') { p.speed *= 0.6; burst(it, '#5BC8FF'); }
      else if (p.boost <= 0) { p.stun = 0.7; burst(it, '#E8202A'); }
    }
  }
  for (const pa of g.particles) { pa.life -= dt; pa.x += pa.vx * dt; pa.d += pa.vd * dt; }
  g.particles = g.particles.filter((pa) => pa.life > 0);

  // HUD
  const all = [p.d, ...g.rivals.map((r) => r.d)];
  hud.pos = all.filter((d) => d > p.d).length + 1;
  hud.total = all.length;
  hud.time = g.time;
  hud.km = Math.min(t.km, (p.d / t.len) * t.km).toFixed(1);
  hud.stamina = Math.round(p.stamina);
  hud.boost = p.boost > 0;

  if (racing && p.d >= t.len) {
    screen.value = 'finish';
    result.pos = hud.pos;
    result.time = g.time;
    result.pb = !best[t.id] || g.time < best[t.id];
    racesFinished += 1;
    track('game_finish', {
      track: t.id,
      position: result.pos,
      time_sec: Math.round(g.time * 10) / 10,
      new_pb: result.pb,
      obstacles_hit: g.hits,
      pickups: g.pickups,
    });
    if (result.pb) {
      best[t.id] = g.time;
      try { localStorage.setItem('turbo-run-best', JSON.stringify(best)); } catch { /* ignore */ }
    }
  }
}

function burst(it, color) {
  for (let i = 0; i < 10; i++) {
    g.particles.push({ x: it.x, d: it.d, vx: (Math.random() - 0.5) * 200, vd: (Math.random() - 0.5) * 200, life: 0.5, color });
  }
}

// ---------- drawing ----------
const sy = (d) => PLAYER_Y - (d - g.player.d);
const cx = (d) => W / 2 + g.t.curve(d) - g.t.curve(g.player.d) * 0.6;

function draw(ctx) {
  const t = g.t;
  const p = g.player;
  ctx.fillStyle = t.bg;
  ctx.fillRect(0, 0, W, H);

  // scenery (deterministic per world slot)
  const step = 46;
  const base = Math.floor((p.d - 300) / step) * step;
  for (let d = base; d < p.d + H; d += step) {
    const y = sy(d);
    const h = Math.abs(Math.sin(d * 12.9898) * 43758.5453) % 1;
    for (const side of [-1, 1]) {
      const x = cx(d) + side * (TW / 2 + 40 + h * 120);
      if (t.water && side === -1) {
        // waterfront: ripples and the odd boat
        ctx.fillStyle = '#ffffff55';
        ctx.fillRect(x - 14, y, 28, 3);
        if (h > 0.8) {
          ctx.fillStyle = '#fff'; ctx.fillRect(x - 14, y - 6, 28, 10);
          ctx.fillStyle = '#E8202A'; ctx.beginPath(); ctx.moveTo(x, y - 26); ctx.lineTo(x + 12, y - 8); ctx.lineTo(x, y - 8); ctx.fill();
        }
      } else if (t.type === 'road') {
        ctx.fillStyle = ['#cfd6e4', '#e8dcc8', '#b9c8ee'][Math.floor(h * 3)];
        ctx.fillRect(x - 22, y - 20, 44, 40);
        ctx.fillStyle = '#071A4D33';
        ctx.fillRect(x - 22, y + 12, 44, 8);
      } else if (t.type === 'trail') {
        ctx.fillStyle = '#1d4a27';
        ctx.beginPath(); ctx.arc(x, y, 16 + h * 10, 0, 7); ctx.fill();
        ctx.fillStyle = '#3f8a4c';
        ctx.beginPath(); ctx.arc(x - 4, y - 4, 9 + h * 6, 0, 7); ctx.fill();
      } else {
        ctx.fillStyle = h > 0.5 ? '#e9eef5' : '#7a848e';
        ctx.beginPath(); ctx.moveTo(x, y - 22); ctx.lineTo(x + 20, y + 14); ctx.lineTo(x - 20, y + 14); ctx.fill();
      }
    }
  }

  // track strips
  for (let y = -8; y < H + 8; y += 6) {
    const d = p.d + (PLAYER_Y - y);
    const c = cx(d);
    if (t.water) {
      ctx.fillStyle = t.water;
      ctx.fillRect(0, y, c - TW / 2 - 30, 7);
    }
    const onBridge = t.bridges?.some((b) => Math.abs(d - b) < 45);
    if (onBridge) {
      ctx.fillStyle = '#2f7fb8';
      ctx.fillRect(0, y, W, 7);
      ctx.fillStyle = '#7d7468';
      ctx.fillRect(c - TW / 2 - 14, y, TW + 28, 7);
      ctx.fillStyle = (Math.floor(d / 9) % 2) ? '#a39a8c' : '#958c7e';
      ctx.fillRect(c - TW / 2, y, TW, 7);
      continue;
    }
    ctx.fillStyle = t.edge;
    if (t.type === 'road') ctx.fillStyle = Math.floor(d / 30) % 2 ? '#E8202A' : '#fff';
    ctx.fillRect(c - TW / 2 - 8, y, TW + 16, 7);
    ctx.fillStyle = t.surface;
    ctx.fillRect(c - TW / 2, y, TW, 7);
    if (t.type === 'road' && Math.floor(d / 40) % 2) {
      ctx.fillStyle = '#FFD23F';
      ctx.fillRect(c - 2, y, 4, 7);
    }
    if (t.type !== 'road' && (Math.floor(d * 7.3) % 13) === 0) {
      ctx.fillStyle = '#00000022';
      ctx.fillRect(c + ((d * 31) % TW) - TW / 2, y, 6, 4);
    }
  }

  // finish line
  const fy = sy(t.len);
  if (fy > -20 && fy < H) {
    const c = cx(t.len);
    for (let i = 0; i < 12; i++) {
      for (let j = 0; j < 2; j++) {
        ctx.fillStyle = (i + j) % 2 ? '#fff' : '#071A4D';
        ctx.fillRect(c - TW / 2 + (i * TW) / 12, fy + j * 10, TW / 12 + 1, 10);
      }
    }
    if (t.finishName) {
      // finish banner naming the town
      ctx.fillStyle = '#E8202A';
      ctx.fillRect(c - TW / 2 - 18, fy - 70, 12, 76);
      ctx.fillRect(c + TW / 2 + 6, fy - 70, 12, 76);
      ctx.fillRect(c - TW / 2 - 18, fy - 74, TW + 36, 30);
      ctx.fillStyle = '#FFD23F'; ctx.font = '900 italic 16px Commissioner, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`FINISH · ${t.finishName}`, c, fy - 53);
    }
  }

  // landmarks
  for (const lm of t.landmarks || []) {
    const y = sy(lm.d);
    if (y < -260 || y > H + 120) continue;
    drawLandmark(ctx, lm, cx(lm.d), y);
  }
  drawStartArch(ctx);

  // items
  for (const it of g.items) {
    if (it.hit) continue;
    const y = sy(it.d);
    if (y < -30 || y > H + 30) continue;
    drawItem(ctx, it.kind, cx(it.d) + it.x, y);
  }

  // runners (sorted back to front)
  const runners = [
    ...g.rivals.map((r) => ({ d: r.d, x: r.x, look: r.look, phase: r.phase2 || 0, speed: 1 })),
    { d: p.d, x: p.x, look: PLAYER_LOOK, phase: p.phase, me: true, stun: p.stun > 0, boost: p.boost > 0 },
  ].sort((a, b) => b.d - a.d);
  for (const r of runners) {
    const y = sy(r.d);
    if (y < -40 || y > H + 40) continue;
    drawRunner(ctx, cx(r.d) + r.x, y, r);
  }

  for (const pa of g.particles) {
    ctx.globalAlpha = pa.life * 2;
    ctx.fillStyle = pa.color;
    ctx.fillRect(cx(pa.d) + pa.x - 3, sy(pa.d) - 3, 6, 6);
  }
  ctx.globalAlpha = 1;

  // speed lines when boosting
  if (p.boost > 0) {
    ctx.fillStyle = '#ffffff88';
    for (let i = 0; i < 10; i++) {
      const x = (i * 53 + g.time * 900) % W;
      ctx.fillRect(x, (i * 97 + g.time * 1400) % H, 3, 50);
    }
  }

  drawProfile(ctx);
}

// ---------- landmarks: one recognisable sight per route ----------
function t0bg() { return g.t.bg; }

function caption(ctx, text, x, y) {
  ctx.font = '900 italic 12px Commissioner, sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 14;
  ctx.fillStyle = '#071A4DDD';
  ctx.fillRect(x - w / 2, y, w, 18);
  ctx.fillStyle = '#FFD23F';
  ctx.fillText(text, x, y + 13);
}

function drawLandmark(ctx, lm, c, y) {
  const off = TW / 2 + 30;
  const x = lm.side === 0 ? c : c + lm.side * (off + 90);
  ctx.save();
  switch (lm.kind) {
    case 'parthenon': {
      // the hill of the Acropolis
      ctx.fillStyle = '#a08a62';
      ctx.beginPath(); ctx.ellipse(x, y + 20, 110, 46, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#8a7550'; ctx.fillRect(x - 110, y + 18, 220, 8);
      // temple
      ctx.fillStyle = '#efe6d2';
      ctx.fillRect(x - 70, y - 22, 140, 8); // stylobate
      for (let i = 0; i < 8; i++) ctx.fillRect(x - 66 + i * 18, y - 68, 9, 46);
      ctx.fillRect(x - 74, y - 76, 148, 9); // entablature
      ctx.beginPath(); ctx.moveTo(x - 76, y - 76); ctx.lineTo(x, y - 98); ctx.lineTo(x + 76, y - 76); ctx.fill();
      ctx.fillStyle = '#cbbd9f'; ctx.fillRect(x - 70, y - 14, 140, 4);
      caption(ctx, 'ΠΑΡΘΕΝΩΝΑΣ', x, y + 30);
      break;
    }
    case 'stadium': {
      // Kallimarmaro marble terraces on both sides of the finish
      for (const s of [-1, 1]) {
        for (let r = 0; r < 6; r++) {
          ctx.fillStyle = r % 2 ? '#f4f1ea' : '#dcd6c8';
          const xx = c + s * (TW / 2 + 14 + r * 14);
          ctx.fillRect(xx - 7, y - 220, 14, 300);
        }
      }
      caption(ctx, 'ΚΑΛΛΙΜΑΡΜΑΡΟ', c, y - 250);
      break;
    }
    case 'marathonTomb': {
      ctx.fillStyle = '#6f8f4a';
      ctx.beginPath(); ctx.ellipse(x, y, 70, 34, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#efe6d2'; ctx.fillRect(x - 4, y - 70, 8, 40);
      ctx.beginPath(); ctx.arc(x, y - 74, 7, 0, 7); ctx.fill();
      caption(ctx, 'ΤΥΜΒΟΣ ΜΑΡΑΘΩΝΑ', x, y + 6);
      break;
    }
    case 'whiteTower': {
      ctx.fillStyle = '#00000022'; ctx.beginPath(); ctx.ellipse(x + 8, y + 4, 46, 12, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#f7f5ef'; ctx.fillRect(x - 36, y - 110, 72, 112);
      ctx.fillStyle = '#e4e0d4'; ctx.fillRect(x + 14, y - 110, 22, 112);
      // battlements
      for (let i = 0; i < 6; i++) { ctx.fillStyle = '#f7f5ef'; ctx.fillRect(x - 36 + i * 13, y - 118, 8, 8); }
      // top turret
      ctx.fillStyle = '#f7f5ef'; ctx.fillRect(x - 18, y - 146, 36, 30);
      ctx.fillStyle = '#e4e0d4'; ctx.fillRect(x + 6, y - 146, 12, 30);
      ctx.fillStyle = '#071A4D';
      for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) ctx.fillRect(x - 24 + i * 20, y - 96 + r * 24, 5, 10);
      // flag
      ctx.fillStyle = '#444'; ctx.fillRect(x - 1, y - 176, 2, 30);
      ctx.fillStyle = '#1F5BFF'; ctx.fillRect(x + 1, y - 176, 22, 14);
      ctx.fillStyle = '#fff'; ctx.fillRect(x + 1, y - 171, 22, 3);
      caption(ctx, 'ΛΕΥΚΟΣ ΠΥΡΓΟΣ', x, y + 10);
      break;
    }
    case 'umbrellas': {
      // Zongolopoulos' Umbrellas on the seafront
      for (let i = 0; i < 5; i++) {
        const ux = x - 40 + i * 20;
        const uy = y - 60 - i * 14;
        ctx.strokeStyle = '#d9dde3'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(ux, uy); ctx.lineTo(ux, y + 6); ctx.stroke();
        ctx.fillStyle = '#eef1f4';
        ctx.beginPath(); ctx.arc(ux, uy, 16, Math.PI, 0); ctx.fill();
        ctx.strokeStyle = '#b7bec8'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(ux - 16, uy); ctx.lineTo(ux + 16, uy); ctx.stroke();
      }
      caption(ctx, 'ΟΜΠΡΕΛΕΣ', x, y + 12);
      break;
    }
    case 'koules': {
      // Venetian sea fortress of Heraklion
      ctx.fillStyle = '#a99a7c'; ctx.fillRect(x - 10, y - 6, 140, 14); // harbour mole
      ctx.fillStyle = '#d8c08a'; ctx.fillRect(x - 70, y - 56, 120, 60);
      ctx.fillStyle = '#c4aa74'; ctx.fillRect(x + 20, y - 56, 30, 60);
      for (let i = 0; i < 8; i++) { ctx.fillStyle = '#d8c08a'; ctx.fillRect(x - 70 + i * 15, y - 64, 9, 8); }
      ctx.fillStyle = '#5a4a32';
      ctx.beginPath(); ctx.arc(x - 10, y + 4, 12, Math.PI, 0); ctx.fill(); // gate
      ctx.fillRect(x - 50, y - 40, 6, 10); ctx.fillRect(x + 28, y - 40, 6, 10);
      // winged lion of St Mark relief
      ctx.fillStyle = '#b39a64'; ctx.fillRect(x - 24, y - 50, 22, 14);
      caption(ctx, 'ΚΟΥΛΕΣ', x - 10, y + 14);
      break;
    }
    case 'lions': {
      // Morosini fountain (Lions square)
      ctx.fillStyle = '#cfc6b4'; ctx.beginPath(); ctx.ellipse(x, y, 52, 22, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#5BC8FF'; ctx.beginPath(); ctx.ellipse(x, y - 2, 40, 15, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#d8c08a';
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const lx = x + Math.cos(a) * 18;
        const ly = y - 10 + Math.sin(a) * 6;
        ctx.beginPath(); ctx.arc(lx, ly, 6, 0, 7); ctx.fill();
        ctx.fillRect(lx - 4, ly, 8, 8);
      }
      ctx.fillStyle = '#e8e2d4'; ctx.fillRect(x - 4, y - 34, 8, 24);
      ctx.beginPath(); ctx.ellipse(x, y - 34, 14, 5, 0, 0, 7); ctx.fill();
      caption(ctx, 'ΛΙΟΝΤΑΡΙΑ', x, y + 26);
      break;
    }
    case 'stoneHouse': {
      ctx.fillStyle = '#9b9286'; ctx.fillRect(x - 34, y - 40, 68, 46);
      ctx.fillStyle = '#857c70';
      for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) ctx.fillRect(x - 32 + i * 17 + (r % 2) * 8, y - 36 + r * 11, 12, 2);
      ctx.fillStyle = '#5d5f66'; // slate roof
      ctx.beginPath(); ctx.moveTo(x - 42, y - 38); ctx.lineTo(x, y - 66); ctx.lineTo(x + 42, y - 38); ctx.fill();
      ctx.fillStyle = '#4a2f18'; ctx.fillRect(x - 7, y - 16, 14, 22);
      caption(ctx, 'ΖΑΓΟΡΟΧΩΡΙ', x, y + 10);
      break;
    }
    case 'monastery': {
      ctx.fillStyle = '#c9bfae'; ctx.fillRect(x - 50, y - 50, 100, 56);
      ctx.fillStyle = '#5d5f66';
      ctx.beginPath(); ctx.moveTo(x - 56, y - 48); ctx.lineTo(x, y - 74); ctx.lineTo(x + 56, y - 48); ctx.fill();
      ctx.fillStyle = '#c9bfae'; ctx.fillRect(x + 26, y - 104, 20, 56); // bell tower
      ctx.fillStyle = '#5d5f66'; ctx.beginPath(); ctx.moveTo(x + 22, y - 104); ctx.lineTo(x + 36, y - 120); ctx.lineTo(x + 50, y - 104); ctx.fill();
      ctx.fillStyle = '#071A4D'; ctx.fillRect(x + 32, y - 96, 8, 10);
      caption(ctx, 'ΜΟΝΗ ΣΠΗΛΙΩΤΙΣΣΑΣ', x, y + 10);
      break;
    }
    case 'refuge': {
      ctx.fillStyle = '#7a5232'; ctx.fillRect(x - 36, y - 34, 72, 40);
      ctx.fillStyle = '#E8202A';
      ctx.beginPath(); ctx.moveTo(x - 44, y - 32); ctx.lineTo(x, y - 60); ctx.lineTo(x + 44, y - 32); ctx.fill();
      ctx.fillStyle = '#FFD23F'; ctx.fillRect(x - 22, y - 22, 12, 10); ctx.fillRect(x + 10, y - 22, 12, 10);
      caption(ctx, 'ΚΑΤΑΦΥΓΙΟ', x, y + 10);
      break;
    }
    case 'summit': {
      ctx.fillStyle = '#7a848e';
      ctx.beginPath(); ctx.moveTo(x - 90, y + 10); ctx.lineTo(x, y - 130); ctx.lineTo(x + 90, y + 10); ctx.fill();
      ctx.fillStyle = '#f4f7fb';
      ctx.beginPath(); ctx.moveTo(x - 34, y - 77); ctx.lineTo(x, y - 130); ctx.lineTo(x + 34, y - 77); ctx.lineTo(x + 12, y - 88); ctx.lineTo(x - 8, y - 74); ctx.fill();
      // Greek flag on the peak
      ctx.fillStyle = '#333'; ctx.fillRect(x - 1, y - 160, 2, 32);
      for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#1F5BFF'; ctx.fillRect(x + 1, y - 160 + i * 3.4, 26, 3.4); }
      ctx.fillStyle = '#1F5BFF'; ctx.fillRect(x + 1, y - 160, 10, 10);
      ctx.fillStyle = '#fff'; ctx.fillRect(x + 5, y - 160, 2, 10); ctx.fillRect(x + 1, y - 156, 10, 2);
      caption(ctx, 'ΜΥΤΙΚΑΣ 2918 m', x, y + 14);
      break;
    }
    case 'island': {
      // Nisaki in Lake Pamvotida
      ctx.fillStyle = '#3d7a45'; ctx.beginPath(); ctx.ellipse(x, y, 70, 30, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#2b5e33'; ctx.beginPath(); ctx.arc(x - 30, y - 8, 16, 0, 7); ctx.arc(x + 34, y - 4, 14, 0, 7); ctx.fill();
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = '#f2ece0'; ctx.fillRect(x - 18 + i * 16, y - 18, 12, 12);
        ctx.fillStyle = '#b5532e'; ctx.beginPath(); ctx.moveTo(x - 20 + i * 16, y - 18); ctx.lineTo(x - 12 + i * 16, y - 26); ctx.lineTo(x - 4 + i * 16, y - 18); ctx.fill();
      }
      caption(ctx, 'ΝΗΣΑΚΙ', x, y + 22);
      break;
    }
    case 'castle': {
      // Ioannina castle walls + Aslan Pasha mosque minaret
      ctx.fillStyle = '#b8a888'; ctx.fillRect(x - 70, y - 30, 140, 36);
      for (let i = 0; i < 9; i++) ctx.fillRect(x - 70 + i * 16, y - 38, 9, 8);
      ctx.fillStyle = '#d9d2c2';
      ctx.beginPath(); ctx.arc(x - 18, y - 30, 22, Math.PI, 0); ctx.fill(); // dome
      ctx.fillRect(x + 22, y - 110, 10, 80); // minaret
      ctx.beginPath(); ctx.moveTo(x + 20, y - 110); ctx.lineTo(x + 27, y - 132); ctx.lineTo(x + 34, y - 110); ctx.fill();
      ctx.fillRect(x + 18, y - 86, 18, 4);
      caption(ctx, 'ΚΑΣΤΡΟ', x, y + 10);
      break;
    }
    case 'bridgeSign': {
      caption(ctx, lm.label, c, y - 70);
      break;
    }
    case 'gorge': {
      // Vikos gorge viewpoint: cliffs falling away
      ctx.fillStyle = '#8f8a80';
      ctx.beginPath(); ctx.moveTo(x - 90, y + 10); ctx.lineTo(x - 70, y - 110); ctx.lineTo(x - 20, y - 60); ctx.lineTo(x - 10, y + 10); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 10, y + 10); ctx.lineTo(x + 25, y - 90); ctx.lineTo(x + 80, y - 120); ctx.lineTo(x + 90, y + 10); ctx.fill();
      ctx.fillStyle = '#2f7fb8'; ctx.fillRect(x - 12, y - 40, 24, 50);
      ctx.fillStyle = '#2b5e33'; ctx.beginPath(); ctx.arc(x - 60, y - 100, 10, 0, 7); ctx.arc(x + 60, y - 108, 12, 0, 7); ctx.fill();
      caption(ctx, 'ΧΑΡΑΔΡΑ ΒΙΚΟΥ', x, y + 14);
      break;
    }
    case 'stairs': {
      // Vradeto steps: stone zig-zag
      ctx.strokeStyle = '#a39a8c'; ctx.lineWidth = 8; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(x - 30, y); ctx.lineTo(x + 30, y - 25); ctx.lineTo(x - 30, y - 50); ctx.lineTo(x + 30, y - 75); ctx.lineTo(x - 30, y - 100); ctx.stroke();
      caption(ctx, 'ΣΚΑΛΑ ΒΡΑΔΕΤΟΥ', x, y + 12);
      break;
    }
    case 'flame': {
      ctx.fillStyle = '#efe6d2'; ctx.fillRect(x - 10, y - 50, 20, 56);
      ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.moveTo(x - 14, y - 50); ctx.quadraticCurveTo(x, y - 100 - Math.sin(g.time * 8) * 6, x + 14, y - 50); ctx.fill();
      ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.moveTo(x - 7, y - 50); ctx.quadraticCurveTo(x, y - 78, x + 7, y - 50); ctx.fill();
      caption(ctx, 'ΦΛΟΓΑ ΜΑΡΑΘΩΝΑ', x, y + 12);
      break;
    }
    case 'zeusTemple': {
      // Temple of Olympian Zeus: a few tall Corinthian columns
      ctx.fillStyle = '#e6dcc4';
      ctx.fillRect(x - 70, y - 6, 140, 8);
      for (let i = 0; i < 5; i++) { ctx.fillRect(x - 60 + i * 28, y - 110, 12, 104); ctx.fillRect(x - 64 + i * 28, y - 116, 20, 8); }
      ctx.fillRect(x - 64, y - 124, 48, 8);
      ctx.fillStyle = '#bfb397'; ctx.fillRect(x + 64, y - 14, 20, 12); // fallen drum
      caption(ctx, 'ΟΛΥΜΠΙΕΙΟ', x, y + 10);
      break;
    }
    case 'glassRunner': {
      // "The Runner" glass sculpture (Varotsos)
      ctx.strokeStyle = '#8fd4f2'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - 4, y - 90); ctx.lineTo(x + 6, y - 50); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 6, y - 50); ctx.lineTo(x - 22, y - 10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 6, y - 50); ctx.lineTo(x + 30, y - 22); ctx.lineTo(x + 26, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 2, y - 80); ctx.lineTo(x + 28, y - 70); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 2, y - 80); ctx.lineTo(x - 26, y - 62); ctx.stroke();
      ctx.fillStyle = '#8fd4f2'; ctx.beginPath(); ctx.arc(x - 6, y - 102, 9, 0, 7); ctx.fill();
      caption(ctx, 'Ο ΔΡΟΜΕΑΣ', x, y + 10);
      break;
    }
    case 'olive': {
      ctx.fillStyle = '#5b4632'; ctx.fillRect(x - 5, y - 30, 10, 36);
      ctx.fillStyle = '#7f9a5a'; ctx.beginPath(); ctx.arc(x - 16, y - 40, 20, 0, 7); ctx.arc(x + 14, y - 44, 22, 0, 7); ctx.arc(x, y - 60, 18, 0, 7); ctx.fill();
      ctx.fillStyle = '#a5bb82'; ctx.beginPath(); ctx.arc(x + 6, y - 54, 8, 0, 7); ctx.fill();
      caption(ctx, 'ΕΛΙΑ', x, y + 10);
      break;
    }
    case 'waterfall': {
      ctx.fillStyle = '#7a848e'; ctx.fillRect(x - 50, y - 100, 100, 104);
      ctx.fillStyle = '#cfeefc';
      for (let i = 0; i < 4; i++) ctx.fillRect(x - 14 + i * 8, y - 100, 5, 100 + Math.sin(g.time * 10 + i) * 3);
      ctx.fillStyle = '#5BC8FF'; ctx.beginPath(); ctx.ellipse(x, y + 4, 36, 10, 0, 0, 7); ctx.fill();
      caption(ctx, 'ΕΝΙΠΕΑΣ', x, y + 16);
      break;
    }
    case 'throne': {
      // Stefani, "Throne of Zeus"
      ctx.fillStyle = '#6c7680';
      ctx.beginPath(); ctx.moveTo(x - 80, y + 10); ctx.lineTo(x - 50, y - 120); ctx.lineTo(x - 20, y - 60); ctx.lineTo(x + 20, y - 60); ctx.lineTo(x + 50, y - 120); ctx.lineTo(x + 80, y + 10); ctx.fill();
      ctx.fillStyle = '#f4f7fb';
      ctx.beginPath(); ctx.moveTo(x - 60, y - 80); ctx.lineTo(x - 50, y - 120); ctx.lineTo(x - 40, y - 92); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 40, y - 92); ctx.lineTo(x + 50, y - 120); ctx.lineTo(x + 60, y - 80); ctx.fill();
      ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.moveTo(x - 4, y - 110); ctx.lineTo(x + 8, y - 90); ctx.lineTo(x, y - 90); ctx.lineTo(x + 6, y - 72); ctx.lineTo(x - 8, y - 94); ctx.lineTo(x, y - 94); ctx.fill(); // Zeus' bolt
      caption(ctx, 'ΘΡΟΝΟΣ ΤΟΥ ΔΙΑ', x, y + 14);
      break;
    }
    case 'chamois': {
      ctx.fillStyle = '#7a5232';
      ctx.fillRect(x - 16, y - 24, 32, 14);
      ctx.fillRect(x - 14, y - 12, 4, 14); ctx.fillRect(x + 10, y - 12, 4, 14);
      ctx.fillRect(x + 12, y - 36, 10, 14);
      ctx.strokeStyle = '#222'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 16, y - 36); ctx.quadraticCurveTo(x + 16, y - 46, x + 10, y - 44); ctx.stroke();
      caption(ctx, 'ΑΓΡΙΟΓΙΔΟ', x, y + 8);
      break;
    }
    case 'boat': {
      const bob = Math.sin(g.time * 2 + lm.d) * 3;
      ctx.fillStyle = '#f2ece0';
      ctx.beginPath(); ctx.moveTo(x - 34, y - 10 + bob); ctx.lineTo(x + 34, y - 10 + bob); ctx.lineTo(x + 24, y + 4 + bob); ctx.lineTo(x - 24, y + 4 + bob); ctx.fill();
      ctx.fillStyle = '#1F5BFF'; ctx.fillRect(x - 30, y - 10 + bob, 60, 3);
      ctx.fillStyle = '#E8202A'; ctx.fillRect(x - 10, y - 22 + bob, 20, 12);
      break;
    }
    case 'clockTower': {
      // Roloi of Ioannina
      ctx.fillStyle = '#e6dcc4'; ctx.fillRect(x - 16, y - 110, 32, 116);
      ctx.fillStyle = '#b5532e'; ctx.beginPath(); ctx.moveTo(x - 20, y - 110); ctx.lineTo(x, y - 136); ctx.lineTo(x + 20, y - 110); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y - 90, 10, 0, 7); ctx.fill();
      ctx.strokeStyle = '#071A4D'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y - 90); ctx.lineTo(x, y - 97); ctx.moveTo(x, y - 90); ctx.lineTo(x + 5, y - 90); ctx.stroke();
      caption(ctx, 'ΡΟΛΟΪ', x, y + 10);
      break;
    }
    case 'planeTree': {
      ctx.fillStyle = '#5b4632'; ctx.fillRect(x - 8, y - 40, 16, 46);
      ctx.fillStyle = '#4f8f3a'; ctx.beginPath(); ctx.arc(x, y - 66, 40, 0, 7); ctx.fill();
      ctx.fillStyle = '#6aa84f'; ctx.beginPath(); ctx.arc(x - 14, y - 76, 18, 0, 7); ctx.fill();
      caption(ctx, 'ΠΛΑΤΑΝΟΣ', x, y + 10);
      break;
    }
    case 'alexander': {
      // Alexander the Great on Bucephalus, Nea Paralia
      ctx.fillStyle = '#9a9a9a'; ctx.fillRect(x - 30, y - 30, 60, 36);
      ctx.fillStyle = '#4b5a4a';
      ctx.fillRect(x - 26, y - 58, 44, 16); // horse body
      ctx.fillRect(x + 14, y - 78, 12, 26); // neck/head, rearing
      ctx.fillRect(x - 24, y - 44, 6, 14); ctx.fillRect(x + 8, y - 44, 6, 14);
      ctx.fillRect(x - 6, y - 84, 10, 28); // rider
      ctx.beginPath(); ctx.arc(x - 1, y - 90, 6, 0, 7); ctx.fill();
      ctx.fillRect(x - 30, y - 100, 3, 50); // sarissa
      caption(ctx, 'Μ. ΑΛΕΞΑΝΔΡΟΣ', x, y + 10);
      break;
    }
    case 'kamara': {
      // Arch of Galerius
      ctx.fillStyle = '#b07a5a'; ctx.fillRect(x - 60, y - 90, 120, 96);
      ctx.fillStyle = t0bg();
      ctx.beginPath(); ctx.moveTo(x - 22, y + 6); ctx.lineTo(x - 22, y - 40); ctx.arc(x, y - 40, 22, Math.PI, 0); ctx.lineTo(x + 22, y + 6); ctx.fill();
      ctx.fillStyle = '#d9cdb8';
      for (let r = 0; r < 3; r++) ctx.fillRect(x - 58, y - 84 + r * 16, 32, 10);
      for (let r = 0; r < 3; r++) ctx.fillRect(x + 26, y - 84 + r * 16, 32, 10);
      caption(ctx, 'ΚΑΜΑΡΑ', x, y + 10);
      break;
    }
    case 'knossos': {
      // Knossos: red tapered Minoan columns + horns
      ctx.fillStyle = '#d8c08a'; ctx.fillRect(x - 70, y - 70, 140, 76);
      ctx.fillStyle = '#7a3b22'; ctx.fillRect(x - 70, y - 78, 140, 10);
      for (let i = 0; i < 4; i++) {
        const px = x - 52 + i * 34;
        ctx.fillStyle = '#c0392b';
        ctx.beginPath(); ctx.moveTo(px - 8, y - 66); ctx.lineTo(px + 8, y - 66); ctx.lineTo(px + 5, y); ctx.lineTo(px - 5, y); ctx.fill();
        ctx.fillStyle = '#111'; ctx.fillRect(px - 10, y - 70, 20, 6);
      }
      ctx.fillStyle = '#e8e2d4';
      ctx.beginPath(); ctx.moveTo(x + 50, y - 78); ctx.lineTo(x + 46, y - 98); ctx.lineTo(x + 56, y - 84); ctx.lineTo(x + 66, y - 98); ctx.lineTo(x + 62, y - 78); ctx.fill();
      caption(ctx, 'ΚΝΩΣΟΣ', x, y + 10);
      break;
    }
    case 'dion': {
      // Ancient Dion, where the Olympus Marathon starts
      ctx.fillStyle = '#d9cdb8'; ctx.fillRect(x - 60, y - 4, 120, 8);
      const hs = [70, 52, 70, 34, 60];
      hs.forEach((h, i) => ctx.fillRect(x - 50 + i * 24, y - 4 - h, 9, h));
      ctx.fillStyle = '#bfb397'; ctx.fillRect(x - 54, y - 78, 34, 7);
      caption(ctx, 'ΑΡΧΑΙΟ ΔΙΟΝ', x, y + 10);
      break;
    }
    case 'litochoroHouse': {
      ctx.fillStyle = '#f2ece0'; ctx.fillRect(x - 32, y - 44, 64, 50);
      ctx.fillStyle = '#7a5232'; ctx.fillRect(x - 34, y - 30, 68, 4); // wooden balcony
      for (let i = 0; i < 6; i++) ctx.fillRect(x - 32 + i * 13, y - 30, 2, 10);
      ctx.fillStyle = '#b5532e'; // tiled roof
      ctx.beginPath(); ctx.moveTo(x - 40, y - 42); ctx.lineTo(x, y - 66); ctx.lineTo(x + 40, y - 42); ctx.fill();
      ctx.fillStyle = '#4a2f18'; ctx.fillRect(x - 6, y - 16, 12, 22);
      ctx.fillStyle = '#5BC8FF'; ctx.fillRect(x - 24, y - 20, 10, 10); ctx.fillRect(x + 14, y - 20, 10, 10);
      caption(ctx, 'ΛΙΤΟΧΩΡΟ', x, y + 10);
      break;
    }
    case 'litochoroChurch': {
      ctx.fillStyle = '#e8dcc8'; ctx.fillRect(x - 44, y - 48, 88, 54);
      ctx.fillStyle = '#b5532e'; ctx.beginPath(); ctx.moveTo(x - 50, y - 46); ctx.lineTo(x, y - 70); ctx.lineTo(x + 50, y - 46); ctx.fill();
      ctx.fillStyle = '#e8dcc8'; ctx.fillRect(x - 64, y - 104, 20, 110); // bell tower
      ctx.fillStyle = '#b5532e'; ctx.beginPath(); ctx.moveTo(x - 68, y - 104); ctx.lineTo(x - 54, y - 124); ctx.lineTo(x - 40, y - 104); ctx.fill();
      ctx.fillStyle = '#071A4D'; ctx.fillRect(x - 58, y - 94, 8, 12); ctx.fillRect(x - 6, y - 28, 12, 34);
      caption(ctx, 'ΑΓΙΟΣ ΝΙΚΟΛΑΟΣ', x, y + 10);
      break;
    }
    case 'agiosTitos': {
      ctx.fillStyle = '#f2ece0'; ctx.fillRect(x - 46, y - 50, 92, 56);
      ctx.fillStyle = '#c9a86a'; ctx.beginPath(); ctx.arc(x, y - 50, 26, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#f2ece0'; ctx.fillRect(x + 32, y - 100, 18, 106);
      ctx.fillStyle = '#c9a86a'; ctx.beginPath(); ctx.arc(x + 41, y - 100, 9, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#071A4D'; ctx.fillRect(x - 6, y - 24, 12, 30);
      caption(ctx, 'ΑΓΙΟΣ ΤΙΤΟΣ', x, y + 10);
      break;
    }
    default: break;
  }
  ctx.restore();
}

function drawStartArch(ctx) {
  const y = sy(40);
  if (y < -80 || y > H + 20) return;
  const c = cx(40);
  ctx.fillStyle = '#E8202A';
  ctx.fillRect(c - TW / 2 - 18, y - 70, 12, 76);
  ctx.fillRect(c + TW / 2 + 6, y - 70, 12, 76);
  ctx.fillRect(c - TW / 2 - 18, y - 74, TW + 36, 30);
  ctx.fillStyle = '#FFD23F'; ctx.font = '900 italic 16px Commissioner, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`START · ${g.t.name.toUpperCase()}`, c, y - 53);
}

function drawItem(ctx, kind, x, y) {
  ctx.save();
  if (kind === 'rock') {
    ctx.fillStyle = '#6f6f6f'; ctx.beginPath(); ctx.ellipse(x, y, 16, 12, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#9a9a9a'; ctx.beginPath(); ctx.ellipse(x - 4, y - 4, 7, 5, 0, 0, 7); ctx.fill();
  } else if (kind === 'root') {
    ctx.strokeStyle = '#4a2f18'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 22, y + 3); ctx.quadraticCurveTo(x, y - 10, x + 22, y + 4); ctx.stroke();
  } else if (kind === 'cone') {
    ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.moveTo(x, y - 16); ctx.lineTo(x + 11, y + 10); ctx.lineTo(x - 11, y + 10); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 6, y - 3, 12, 4);
  } else if (kind === 'puddle') {
    ctx.fillStyle = '#5BC8FF99'; ctx.beginPath(); ctx.ellipse(x, y, 24, 10, 0, 0, 7); ctx.fill();
  } else if (kind === 'snow') {
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(x, y, 20, 11, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#cfe3f5'; ctx.beginPath(); ctx.ellipse(x + 4, y + 2, 10, 5, 0, 0, 7); ctx.fill();
  } else {
    const water = kind === 'water';
    const bob = Math.sin(g.time * 6 + x) * 3;
    ctx.fillStyle = water ? '#5BC8FF' : '#FFD23F';
    ctx.strokeStyle = '#071A4D'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y + bob, 14, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#071A4D'; ctx.font = '900 italic 12px Commissioner, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(water ? 'H₂O' : '⚡', x, y + bob + 4);
  }
  ctx.restore();
}

// ---------- runners (seen from behind, as the camera follows them) ----------
const PLAYER_LOOK = { shirt: '#E8202A', trim: '#FFD23F', shorts: '#071A4D', shoe: '#FFD23F', skin: '#e0ac7e', hair: '#3a2716', style: 'cap', cap: '#FFD23F', bib: '1' };
const RIVAL_LOOKS = [
  { shirt: '#1F5BFF', trim: '#ffffff', shorts: '#0b1f5c', shoe: '#ff7a1a', skin: '#8d5a3b', hair: '#111111', style: 'short', bib: '27' },
  { shirt: '#5BC8FF', trim: '#071A4D', shorts: '#1b1b1b', shoe: '#E8202A', skin: '#f1c9a5', hair: '#c9952f', style: 'ponytail', bib: '44' },
  { shirt: '#2fbf71', trim: '#ffffff', shorts: '#2a2a2a', shoe: '#5BC8FF', skin: '#c68a5e', hair: '#5a3a22', style: 'headband', band: '#E8202A', bib: '108' },
];

function limb(ctx, x1, y1, x2, y2, x3, y3, w, color) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.stroke();
}

function drawRunner(ctx, x, y, r) {
  const L = r.look;
  const ph = r.phase;
  const bounce = Math.abs(Math.sin(ph)) * 2.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.25, 1.25);
  if (r.stun) ctx.rotate(Math.sin(g.time * 30) * 0.12);

  // shadow
  ctx.fillStyle = '#00000038';
  ctx.beginPath(); ctx.ellipse(0, 15, 13, 4.5, 0, 0, 7); ctx.fill();
  ctx.translate(0, -bounce);

  // legs: the lifted leg kicks back (foot rises, sole shows)
  for (const side of [-1, 1]) {
    const lift = Math.max(0, Math.sin(ph + (side > 0 ? Math.PI : 0)));
    const hx = side * 4.5;
    const kx = hx + side * 1;
    const ky = 6 + lift * 1;
    const fy = 15 - lift * 9;
    limb(ctx, hx, 0, kx, ky, kx - side * 0.5, fy, 4.6, L.skin);
    // shoe
    ctx.fillStyle = L.shoe;
    ctx.beginPath(); ctx.roundRect(kx - 3.5, fy - 1, 7, 4.5, 2); ctx.fill();
    if (lift > 0.3) { ctx.fillStyle = '#ffffffcc'; ctx.fillRect(kx - 3, fy + 1.5, 6, 1.5); }
    // sock
    ctx.fillStyle = '#ffffff'; ctx.fillRect(kx - 2.3, fy - 3, 4.6, 2.2);
  }

  // shorts
  ctx.fillStyle = L.shorts;
  ctx.beginPath(); ctx.moveTo(-8.5, -3); ctx.lineTo(8.5, -3); ctx.lineTo(9.5, 4); ctx.lineTo(1, 4.5); ctx.lineTo(0, 2); ctx.lineTo(-1, 4.5); ctx.lineTo(-9.5, 4); ctx.fill();

  // arms swing opposite to legs (bent at the elbow)
  for (const side of [-1, 1]) {
    const sw = Math.sin(ph + (side > 0 ? 0 : Math.PI));
    const sx = side * 8.5;
    const ex = side * 11;
    const ey = -10 + 6 - sw * 3;
    const hx = side * 8;
    const hy = ey - 4 - sw * 3;
    limb(ctx, sx, -16, ex, ey, hx, hy, 3.6, L.skin);
  }

  // singlet with bib on the back
  ctx.fillStyle = L.shirt;
  ctx.beginPath();
  ctx.moveTo(-7.5, -19); ctx.lineTo(-4, -20); ctx.lineTo(4, -20); ctx.lineTo(7.5, -19);
  ctx.lineTo(9, -3); ctx.lineTo(-9, -3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = L.trim; ctx.fillRect(-9, -5, 18, 2);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-5, -15, 10, 8);
  ctx.fillStyle = '#071A4D'; ctx.font = '900 6px Commissioner, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(L.bib, 0, -9.3);

  // neck + head (back of the head, so mostly hair)
  ctx.fillStyle = L.skin; ctx.fillRect(-2, -23, 4, 4);
  ctx.beginPath(); ctx.arc(0, -27, 5.6, 0, 7); ctx.fill();
  ctx.fillStyle = L.hair;
  ctx.beginPath(); ctx.arc(0, -27.6, 5.6, Math.PI * 0.85, Math.PI * 2.15); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -26, 5.2, 4, 0, 0, Math.PI); ctx.fill();
  // ears
  ctx.fillStyle = L.skin;
  ctx.beginPath(); ctx.arc(-5.6, -26.5, 1.5, 0, 7); ctx.arc(5.6, -26.5, 1.5, 0, 7); ctx.fill();

  if (L.style === 'cap') {
    ctx.fillStyle = L.cap;
    ctx.beginPath(); ctx.arc(0, -28.5, 5.9, Math.PI, 0); ctx.fill();
    ctx.fillRect(-5.9, -29, 11.8, 2.4);
    ctx.fillStyle = '#071A4D'; ctx.fillRect(-2, -27.4, 4, 1.4); // strap
  } else if (L.style === 'ponytail') {
    const swing = Math.sin(ph * 2) * 3;
    ctx.fillStyle = L.hair;
    ctx.beginPath(); ctx.ellipse(swing * 0.5, -21, 2.6, 5.5, swing * 0.08, 0, 7); ctx.fill();
    ctx.fillStyle = '#E8202A'; ctx.fillRect(-1.6, -25.6, 3.2, 1.6);
  } else if (L.style === 'headband') {
    ctx.fillStyle = L.band; ctx.fillRect(-5.8, -29.5, 11.6, 2.2);
    ctx.fillRect(3, -28.4, 2, 4 + Math.sin(ph * 2));
  }

  // boost: speed streaks behind the runner
  if (r.boost) {
    ctx.strokeStyle = '#FFD23Fcc'; ctx.lineWidth = 1.6;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(i * 7, 18); ctx.lineTo(i * 7, 30 + Math.random() * 8); ctx.stroke();
    }
  }
  ctx.restore();

  if (r.me) {
    // marker above the player
    ctx.fillStyle = '#FFD23F';
    ctx.beginPath(); ctx.moveTo(x - 7, y - 54); ctx.lineTo(x + 7, y - 54); ctx.lineTo(x, y - 45); ctx.fill();
    ctx.font = '900 italic 10px Commissioner, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('YOU', x, y - 58);
  }
}

function drawProfile(ctx) {
  const t = g.t;
  const x0 = W - 150;
  const y0 = 92;
  const w = 136;
  const h = 46;
  ctx.fillStyle = '#071A4DCC';
  ctx.fillRect(x0 - 6, y0 - 6, w + 12, h + 24);
  let mn = Infinity;
  let mx = -Infinity;
  const pts = [];
  for (let i = 0; i <= 60; i++) {
    const e = t.elevF((i / 60) * t.len);
    pts.push(e); mn = Math.min(mn, e); mx = Math.max(mx, e);
  }
  const ey = (e) => y0 + h - ((e - mn) / (mx - mn || 1)) * h;
  ctx.fillStyle = '#1F5BFF';
  ctx.beginPath(); ctx.moveTo(x0, y0 + h);
  pts.forEach((e, i) => ctx.lineTo(x0 + (i / 60) * w, ey(e)));
  ctx.lineTo(x0 + w, y0 + h); ctx.fill();
  const prog = Math.min(1, g.player.d / t.len);
  ctx.fillStyle = '#E8202A';
  ctx.beginPath(); ctx.arc(x0 + prog * w, ey(t.elevF(g.player.d)), 5, 0, 7); ctx.fill();
  ctx.fillStyle = '#FFD23F'; ctx.font = '900 italic 11px Commissioner, sans-serif'; ctx.textAlign = 'left';
  const s = slopeAt(g.player.d);
  ctx.fillText(s > 0.05 ? '▲ ΑΝΗΦΟΡΑ' : s < -0.05 ? '▼ ΚΑΤΗΦΟΡΑ' : '— ΕΠΙΠΕΔΟ', x0, y0 + h + 14);
}

function drawIdle(ctx) {
  const grd = ctx.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, '#071A4D'); grd.addColorStop(0.6, '#1F5BFF'); grd.addColorStop(1, '#5BC8FF');
  ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffffff55';
  const now = performance.now() / 1000;
  for (let i = 0; i < 12; i++) {
    const w = 80 + (i % 4) * 60;
    const x = W - ((now * (300 + (i % 5) * 120) + i * 90) % (W + w * 2));
    ctx.fillRect(x, H * (0.08 + i * 0.07), w, 4);
  }
}

function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  const ctx = canvasEl.value?.getContext('2d');
  if (ctx) {
    if (g && screen.value !== 'menu') {
      if (screen.value !== 'finish') update(dt);
      draw(ctx);
    } else drawIdle(ctx);
  }
  raf = requestAnimationFrame(loop);
}

// ---------- input ----------
const GAME_KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
function onKey(e) {
  const k = e.key.toLowerCase();
  if (!GAME_KEYS.includes(k)) return;
  if (screen.value === 'race' || screen.value === 'countdown') e.preventDefault();
  if (e.type === 'keydown') keys.add(k); else keys.delete(k);
}

const JOY_R = 50;
function joyStart(e) {
  const touch = e.changedTouches[0];
  const rect = e.currentTarget.getBoundingClientRect();
  joy.id = touch.identifier;
  joy.cx = rect.left + rect.width / 2;
  joy.cy = rect.top + rect.height / 2;
  joyMove(e);
}
function joyMove(e) {
  for (const touch of e.changedTouches) {
    if (touch.identifier !== joy.id) continue;
    let dx = touch.clientX - joy.cx;
    let dy = touch.clientY - joy.cy;
    const len = Math.hypot(dx, dy);
    if (len > JOY_R) { dx = (dx / len) * JOY_R; dy = (dy / len) * JOY_R; }
    knob.x = dx; knob.y = dy;
    joy.x = dx / JOY_R; joy.y = dy / JOY_R;
  }
}
function joyEnd(e) {
  for (const touch of e.changedTouches) {
    if (touch.identifier !== joy.id) continue;
    joy.id = null; joy.x = 0; joy.y = 0; knob.x = 0; knob.y = 0;
  }
}

function onResize() {
  const el = stageEl.value;
  if (!el) return;
  const aspect = el.clientWidth / Math.max(1, el.clientHeight);
  W = Math.round(Math.max(360, Math.min(1280, H * aspect)));
  canvasW.value = W;
}

let prevOverflow = '';
onMounted(() => {
  prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  onResize();
  window.addEventListener('resize', onResize);
  isTouch.value = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  try { Object.assign(best, JSON.parse(localStorage.getItem('turbo-run-best') || '{}')); } catch { /* ignore */ }
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  raf = requestAnimationFrame(loop);
});
onBeforeUnmount(() => {
  if (g && (screen.value === 'race' || screen.value === 'countdown')) {
    track('game_quit', { track: g.t.id, progress_pct: Math.round((g.player.d / g.t.len) * 100) });
  }
  track('game_session_end', { races_started: racesStarted, races_finished: racesFinished });
  cancelAnimationFrame(raf);
  document.body.style.overflow = prevOverflow;
  window.removeEventListener('resize', onResize);
  window.removeEventListener('keydown', onKey);
  window.removeEventListener('keyup', onKey);
});
</script>

<style scoped>
.turbo { position: fixed; inset: 0; z-index: 1000; display: flex; flex-direction: column; font-family: Commissioner, system-ui, sans-serif; color: #fff; background: #071A4D; overflow: hidden; }
.t-head { flex: none; width: 100%; box-sizing: border-box; padding: 10px 20px; display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; }
.t-logo { color: #fff; text-decoration: none; font-weight: 900; font-style: italic; font-size: 26px; letter-spacing: -1px; }
.t-logo span { color: #FFD23F; }
.t-foot { flex: none; padding: 6px 20px; text-align: center; }
.t-credit { color: #B9C8EE; font-size: 13px; text-decoration: none; }
.t-credit b { color: #fff; }
.t-credit:hover b { color: #FFD23F; }
.t-chip { display: inline-block; background: #FFD23F; color: #071A4D; font-weight: 900; font-style: italic; font-size: 13px; letter-spacing: 2px; padding: 6px 14px; transform: skewX(-12deg); }
.t-stage { position: relative; flex: 1; min-height: 0; width: 100%; overflow: hidden; touch-action: none; user-select: none; -webkit-user-select: none; }
.t-canvas { width: 100%; height: 100%; display: block; }
.t-hud { position: absolute; inset: 10px 10px auto 10px; display: flex; flex-direction: column; gap: 8px; pointer-events: none; }
.t-hud-row { display: flex; gap: 6px; flex-wrap: wrap; }
.t-pill { background: #E8202A; font-weight: 900; font-style: italic; font-size: 14px; padding: 5px 10px; transform: skewX(-12deg); }
.t-bar { display: flex; align-items: center; gap: 8px; font-weight: 900; font-size: 11px; width: 55%; }
.t-bar i { flex: 1; height: 10px; background: rgba(255, 255, 255, .25); border-radius: 999px; overflow: hidden; }
.t-bar b { display: block; height: 100%; transition: width .2s; }
.t-boost { align-self: flex-start; color: #071A4D; background: #FFD23F; font-weight: 900; font-style: italic; padding: 4px 10px; transform: skewX(-12deg); animation: pulse .3s infinite alternate; }
@keyframes pulse { to { transform: skewX(-12deg) scale(1.08); } }
.t-count { position: absolute; inset: 0; display: grid; place-items: center; font-size: 120px; font-weight: 900; font-style: italic; color: #FFD23F; text-shadow: 6px 6px 0 #E8202A; pointer-events: none; }
.t-overlay { position: absolute; inset: 0; padding: 22px max(22px, calc(50% - 480px)); display: flex; flex-direction: column; justify-content: safe center; gap: 14px; overflow-y: auto; scrollbar-width: none; background: rgba(7, 26, 77, .55); }
.t-overlay::-webkit-scrollbar { display: none; }
.t-overlay h1 { margin: 0; font-size: 44px; line-height: .95; font-weight: 900; font-style: italic; text-transform: uppercase; letter-spacing: -1px; }
.t-tracks { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; }
.t-tile { font: inherit; color: #fff; text-align: left; border: 0; cursor: pointer; padding: 16px; display: flex; flex-direction: column; gap: 8px; box-shadow: 6px 6px 0 #FFD23F; transition: transform .15s; }
.t-tile:hover, .t-tile:focus-visible { transform: skewX(-8deg) translateX(6px); }
.t-tile-top { display: flex; justify-content: space-between; font-weight: 900; font-style: italic; font-size: 12px; letter-spacing: 2px; }
.t-tile-name { font-weight: 900; font-style: italic; font-size: 26px; text-transform: uppercase; line-height: 1; }
.t-tile-meta { display: flex; gap: 14px; font-weight: 700; font-size: 14px; }
.t-help { margin: 0; font-size: 13px; line-height: 1.5; color: #B9C8EE; }
.t-help b { color: #fff; }
.t-big { margin: 0; font-size: 56px; font-weight: 900; font-style: italic; color: #FFD23F; }
.t-pb { margin: 0; font-weight: 900; font-style: italic; color: #071A4D; background: #FFD23F; align-self: flex-start; padding: 4px 12px; transform: skewX(-12deg); }
.t-btns { display: flex; gap: 14px; flex-wrap: wrap; margin-top: 10px; }
.t-go { font: inherit; font-weight: 900; font-style: italic; font-size: 20px; color: #fff; background: #E8202A; border: 0; padding: 16px 28px; transform: skewX(-12deg); box-shadow: 6px 6px 0 #FFD23F; cursor: pointer; }
.t-go-alt { background: #1F5BFF; }
.t-share { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 8px; font-size: 13px; color: #B9C8EE; }
.t-share-btn { font: inherit; font-weight: 900; font-style: italic; font-size: 13px; color: #071A4D; background: #FFD23F; border: 0; padding: 7px 12px; transform: skewX(-12deg); text-decoration: none; cursor: pointer; }
.t-share-btn:hover { background: #fff; }
.t-copied { color: #FFD23F; font-weight: 700; }
.t-joy { position: absolute; left: 22px; bottom: 22px; width: 120px; height: 120px; border-radius: 50%; background: rgba(7, 26, 77, .45); border: 3px solid #FFD23F; display: grid; place-items: center; touch-action: none; }
.t-joy-knob { width: 52px; height: 52px; border-radius: 50%; background: #E8202A; border: 3px solid #fff; box-shadow: 3px 3px 0 #FFD23F; pointer-events: none; }
</style>
