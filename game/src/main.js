// Twin Atlas — a spot-the-difference postcard hunt.
// Two near-identical painted postcards sit side by side; click (or steer
// the brass reticle with the arrow keys and press Enter) on anything that
// differs. Gold rings mark each find on BOTH cards, the counter tracks
// how many remain, and every postcard is timed, scored and star-rated.
import { LEVELS } from './scenes.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { stageShot } from './shots.js';

const W = 1280, H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = W; canvas.height = H;

const PANELS = [
  { x: 28, y: 118, w: 596, h: 472 },
  { x: 656, y: 118, w: 596, h: 472 },
];

const store = {
  get(k, d) { try { const v = localStorage.getItem('twin-atlas-' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('twin-atlas-' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};

export const state = {
  screen: 'title',          // title | play | pause | complete | timeup | atlas
  level: 0,
  found: new Set(),
  score: 0, levelScore: 0, streak: 0, mistakes: 0, hintsLeft: 3,
  timeLeft: 0, elapsed: 0, frozen: false,
  reticle: { panel: 0, x: 500, y: 500, visible: false },
  mouse: { x: -99, y: -99, panel: -1 },
  magnifier: false,
  hint: null,               // {x, y, until}
  marks: [],                // fading miss crosses {panel,x,y,at}
  particles: [],
  popups: [],               // floating score text {x,y,text,at,col}
  lastFoundLabel: '',
  shakeUntil: 0,
  stars: store.get('stars', [0, 0, 0, 0]),
  best: store.get('best', 0),
  startedAt: 0,
};

let buttons = [];
const now = () => performance.now() / 1000;

export function startLevel(i, keepScore = false) {
  state.level = i;
  state.found = new Set();
  state.streak = 0; state.mistakes = 0; state.hintsLeft = 3;
  state.timeLeft = LEVELS[i].time; state.elapsed = 0;
  state.levelScore = 0;
  if (!keepScore) state.score = 0;
  state.hint = null; state.marks = []; state.particles = []; state.popups = [];
  state.lastFoundLabel = '';
  state.reticle = { panel: 0, x: 500, y: 500, visible: false };
  state.screen = 'play';
  announce(`${LEVELS[i].name}. Find ${LEVELS[i].diffs.length} differences.`);
}

function announce(s) { if (statusEl) statusEl.textContent = s; }
const level = () => LEVELS[state.level];
const remaining = () => level().diffs.length - state.found.size;

export function guess(panel, nx, ny) {
  if (state.screen !== 'play') return;
  const diff = level().diffs.find(d =>
    !state.found.has(d.id) && Math.hypot(d.x - nx, (d.y - ny) * 1.26) <= d.r);
  if (diff) {
    state.found.add(diff.id);
    state.streak += 1;
    const pts = 100 + (state.streak - 1) * 25;
    state.score += pts; state.levelScore += pts;
    state.lastFoundLabel = diff.label;
    if (state.hint && state.hint.id === diff.id) state.hint = null;
    sfx.found(state.streak - 1);
    for (const p of PANELS) burst(p, diff.x, diff.y, level().accent);
    const pp = PANELS[panel];
    state.popups.push({ x: pp.x + (diff.x / 1000) * pp.w, y: pp.y + (diff.y / 1000) * pp.h - 18, text: `+${pts}`, at: now(), col: '#ffd76b' });
    announce(`Found: ${diff.label}. ${remaining()} to go.`);
    if (remaining() === 0) finishLevel();
  } else {
    // clicking an already-found spot is forgiven
    const already = level().diffs.some(d =>
      state.found.has(d.id) && Math.hypot(d.x - nx, (d.y - ny) * 1.26) <= d.r);
    if (already) return;
    state.streak = 0; state.mistakes += 1;
    state.score = Math.max(0, state.score - 40);
    state.levelScore = Math.max(0, state.levelScore - 40);
    state.timeLeft = Math.max(0, state.timeLeft - 5);
    state.marks.push({ panel, x: nx, y: ny, at: now() });
    state.shakeUntil = now() + 0.28;
    sfx.miss();
    announce(`Not a difference. Minus five seconds. ${remaining()} still hidden.`);
  }
}

function burst(panel, nx, ny, col) {
  const x = panel.x + (nx / 1000) * panel.w, y = panel.y + (ny / 1000) * panel.h;
  for (let i = 0; i < 22; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 130;
    state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, at: now(), life: 0.7 + Math.random() * 0.5, col: i % 3 ? '#ffd76b' : col, r: 2 + Math.random() * 3.4 });
  }
}

function finishLevel() {
  const bonus = Math.round(state.timeLeft) * 5;
  state.score += bonus; state.levelScore += bonus;
  const ratio = state.levelScore / (level().diffs.length * 175 + level().time * 5);
  const stars = state.mistakes === 0 && state.hintsLeft === 3 ? 3 : ratio > 0.42 ? 2 : 1;
  state.earnedStars = stars; state.timeBonus = bonus;
  if (stars > state.stars[state.level]) {
    state.stars[state.level] = stars; store.set('stars', state.stars);
  }
  if (state.score > state.best) { state.best = state.score; store.set('best', state.best); }
  state.screen = state.level === LEVELS.length - 1 ? 'atlas' : 'complete';
  sfx.win();
  announce(`${level().name} complete. ${stars} stars.`);
}

function useHint() {
  if (state.screen !== 'play' || state.hintsLeft <= 0) return;
  const open = level().diffs.filter(d => !state.found.has(d.id));
  if (!open.length) return;
  const d = open[Math.floor(Math.random() * open.length)];
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - 60);
  state.levelScore = Math.max(0, state.levelScore - 60);
  state.hint = { id: d.id, x: d.x, y: d.y, until: now() + 3.2 };
  sfx.hint();
  announce('A hint glows on both postcards.');
}

/* ---------------- drawing ---------------- */

function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function txt(s, x, y, size, col, align = 'center', weight = 700, font = 'Georgia, serif') {
  ctx.fillStyle = col; ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
function button(id, x, y, w, h, label, opts = {}) {
  const hover = state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + h;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = hover ? 16 : 9; ctx.shadowOffsetY = 4;
  ctx.fillStyle = opts.primary ? (hover ? '#ffc65e' : '#f5a83d') : (hover ? '#33507e' : '#263d63');
  rr(x, y, w, h, h / 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = opts.primary ? '#ffe1a8' : '#5b7cae'; ctx.lineWidth = 2;
  rr(x, y, w, h, h / 2); ctx.stroke();
  txt(label, x + w / 2, y + h / 2 + 1, opts.size || 19, opts.primary ? '#4a2c00' : '#eaf2ff');
  buttons.push({ id, x, y, w, h });
}
function backdrop(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#16263f'); g.addColorStop(0.6, '#1d3355'); g.addColorStop(1, '#12203a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // faint atlas grid + compass rose
  ctx.strokeStyle = 'rgba(140,180,230,0.07)'; ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.save(); ctx.translate(640, 360); ctx.rotate(t * 0.012);
  ctx.strokeStyle = 'rgba(245,200,120,0.10)'; ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, r = i % 2 ? 190 : 300;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0, 0, 210, 0, 7); ctx.stroke();
  ctx.restore();
}

function drawPanel(panel, side, t) {
  // postcard frame
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#fdf6e3'; rr(panel.x - 10, panel.y - 10, panel.w + 20, panel.h + 20, 14); ctx.fill();
  ctx.restore();
  ctx.save();
  rr(panel.x, panel.y, panel.w, panel.h, 8); ctx.clip();
  ctx.translate(panel.x, panel.y);
  ctx.scale(panel.w / 1000, panel.h / 1000);
  level().draw(ctx, id => side === 1, t);
  ctx.restore();
  // stamp corner
  ctx.save();
  ctx.translate(panel.x + panel.w - 34, panel.y + 30); ctx.rotate(0.1);
  ctx.fillStyle = 'rgba(253,246,227,0.92)'; rr(-26, -22, 52, 44, 4); ctx.fill();
  ctx.strokeStyle = level().accent; ctx.setLineDash([4, 3]); ctx.lineWidth = 2;
  rr(-21, -17, 42, 34, 3); ctx.stroke(); ctx.setLineDash([]);
  txt(side === 0 ? 'A' : 'B', 0, 1, 24, '#8a5a33');
  ctx.restore();
  ctx.fillStyle = 'rgba(18,32,58,0.72)';
  rr(panel.x + 10, panel.y + panel.h - 34, side === 0 ? 104 : 92, 26, 13); ctx.fill();
  txt(side === 0 ? 'ORIGINAL' : 'THE TWIN', panel.x + 22, panel.y + panel.h - 20, 14, '#ffffff', 'left', 800, 'Verdana, sans-serif');
}

function ring(panel, d, t) {
  const x = panel.x + (d.x / 1000) * panel.w, y = panel.y + (d.y / 1000) * panel.h;
  const rx = (d.r / 1000) * panel.w * 0.82, ry = rx * 0.8;
  const pulse = 1 + Math.sin(t * 3.2 + d.x) * 0.035;
  ctx.save();
  ctx.strokeStyle = 'rgba(60,35,0,0.55)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.ellipse(x, y + 2, rx * pulse, ry * pulse, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ffd23b'; ctx.lineWidth = 4.6;
  ctx.beginPath(); ctx.ellipse(x, y, rx * pulse, ry * pulse, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.ellipse(x, y, rx * pulse - 4, ry * pulse - 3.4, 0, 0, 7); ctx.stroke();
  // check badge
  ctx.fillStyle = '#2e9e6b'; ctx.beginPath(); ctx.arc(x + rx * 0.78, y - ry * 0.82, 13, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x + rx * 0.78 - 6, y - ry * 0.82);
  ctx.lineTo(x + rx * 0.78 - 1.5, y - ry * 0.82 + 5);
  ctx.lineTo(x + rx * 0.78 + 7, y - ry * 0.82 - 5.5);
  ctx.stroke();
  ctx.restore();
}

function drawPlay(t) {
  const L = level();
  // header
  txt('TWIN ATLAS', 28, 34, 27, '#f5c878', 'left', 800);
  txt(`${L.name} — ${L.sub}`, 28, 66, 18, '#c9dcf5', 'left', 400);
  // remaining counter, centre stage
  const rem = remaining();
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#fdf6e3'; rr(490, 10, 300, 78, 16); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#f5a83d'; ctx.lineWidth = 3; rr(490, 10, 300, 78, 16); ctx.stroke();
  txt(`${rem}`, 560, 50, 52, rem <= 2 ? '#c23b3b' : '#8a4d00', 'center', 800);
  txt(rem === 1 ? 'difference' : 'differences', 612, 38, 19, '#6b4a1f', 'left', 700);
  txt('still hiding', 612, 62, 19, '#6b4a1f', 'left', 700);
  // found pips
  L.diffs.forEach((d, i) => {
    const x = 640 - (L.diffs.length - 1) * 15 + i * 30;
    ctx.fillStyle = state.found.has(d.id) ? '#2e9e6b' : 'rgba(201,220,245,0.28)';
    ctx.beginPath(); ctx.arc(x, 102, 8, 0, 7); ctx.fill();
    if (state.found.has(d.id)) txt('✓', x, 103, 11, '#fff');
  });
  // timer + score, right
  const secs = Math.max(0, Math.ceil(state.timeLeft));
  const mm = String(Math.floor(secs / 60)).padStart(2, '0'), ss = String(secs % 60).padStart(2, '0');
  txt(`⏱ ${mm}:${ss}`, 1252, 34, 30, secs <= 20 ? '#ff8a8a' : '#eaf2ff', 'right', 800, 'Verdana, sans-serif');
  // timer bar
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(1052, 56, 200, 10, 5); ctx.fill();
  ctx.fillStyle = secs <= 20 ? '#e23b3b' : '#3fe8a8';
  const frac = Math.max(0, state.timeLeft / L.time);
  if (frac > 0) { rr(1052, 56, 200 * frac, 10, 5); ctx.fill(); }
  txt(`SCORE ${state.score.toLocaleString()}`, 1252, 86, 19, '#f5c878', 'right', 800, 'Verdana, sans-serif');
  if (state.streak >= 2) txt(`🔥 streak ×${state.streak}`, 28, 94, 17, '#ffb03b', 'left', 800, 'Verdana, sans-serif');

  const shake = now() < state.shakeUntil ? Math.sin(now() * 90) * 5 : 0;
  ctx.save(); ctx.translate(shake, 0);
  drawPanel(PANELS[0], 0, t);
  drawPanel(PANELS[1], 1, t);
  // hint glow on both cards
  if (state.hint && now() < state.hint.until) {
    for (const p of PANELS) {
      const x = p.x + (state.hint.x / 1000) * p.w, y = p.y + (state.hint.y / 1000) * p.h;
      const pr = 74 + Math.sin(t * 6) * 14;
      const g = ctx.createRadialGradient(x, y, 6, x, y, pr);
      g.addColorStop(0, 'rgba(255,230,140,0.55)'); g.addColorStop(1, 'rgba(255,230,140,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, pr, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,210,59,0.9)'; ctx.lineWidth = 3; ctx.setLineDash([9, 8]);
      ctx.beginPath(); ctx.arc(x, y, pr * 0.72, t * 1.6, t * 1.6 + 7); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  for (const d of L.diffs) if (state.found.has(d.id)) { ring(PANELS[0], d, t); ring(PANELS[1], d, t); }
  // fading miss crosses
  state.marks = state.marks.filter(m => now() - m.at < 0.9);
  for (const m of state.marks) {
    const p = PANELS[m.panel];
    const x = p.x + (m.x / 1000) * p.w, y = p.y + (m.y / 1000) * p.h;
    ctx.save(); ctx.globalAlpha = 1 - (now() - m.at) / 0.9;
    ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 17, y - 17); ctx.lineTo(x + 17, y + 17);
    ctx.moveTo(x + 17, y - 17); ctx.lineTo(x - 17, y + 17);
    ctx.stroke(); ctx.restore();
  }
  // keyboard reticle
  if (state.reticle.visible && state.screen === 'play') {
    const p = PANELS[state.reticle.panel];
    const x = p.x + (state.reticle.x / 1000) * p.w, y = p.y + (state.reticle.y / 1000) * p.h;
    ctx.strokeStyle = '#ffd23b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 30, 0, 7); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 44, y); ctx.lineTo(x - 16, y); ctx.moveTo(x + 16, y); ctx.lineTo(x + 44, y);
    ctx.moveTo(x, y - 44); ctx.lineTo(x, y - 16); ctx.moveTo(x, y + 16); ctx.lineTo(x, y + 44);
    ctx.stroke();
    circDot(x, y, 3.4, '#ffd23b');
  }
  ctx.restore();

  // particles + popups
  state.particles = state.particles.filter(p => now() - p.at < p.life);
  for (const p of state.particles) {
    const age = now() - p.at;
    ctx.save(); ctx.globalAlpha = 1 - age / p.life;
    circDot(p.x + p.vx * age, p.y + p.vy * age + 130 * age * age, p.r, p.col);
    ctx.restore();
  }
  state.popups = state.popups.filter(p => now() - p.at < 1.15);
  for (const p of state.popups) {
    const age = now() - p.at;
    ctx.save(); ctx.globalAlpha = 1 - age / 1.15;
    txt(p.text, p.x, p.y - age * 46, 27, p.col, 'center', 800, 'Verdana, sans-serif');
    ctx.restore();
  }

  // footer
  if (state.lastFoundLabel && state.screen === 'play')
    txt(`✓ ${state.lastFoundLabel}`, 640, 622, 19, '#9fe8c0', 'center', 400);
  button('hint', 28, 646, 196, 50, `💡 Hint (${state.hintsLeft}) · H`);
  button('zoom', 240, 646, 216, 50, state.magnifier ? '🔍 Lens on · Z' : '🔍 Lens · Z');
  button('pause', 472, 646, 150, 50, '⏸ Pause · P');
  button('restart', 638, 646, 168, 50, '↺ Restart · R');
  button('menu', 822, 646, 150, 50, '☰ Atlas · Esc');
  button('mute', 988, 646, 150, 50, isMuted() ? '🔇 Muted · M' : '🔊 Sound · M');
  txt('Click either postcard · arrows + Enter', 1252, 622, 15, '#8fb0d8', 'right', 400, 'Verdana, sans-serif');

  if (state.magnifier && state.mouse.panel >= 0 && state.screen === 'play') drawLens();
}
function circDot(x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }

function drawLens() {
  const { x, y } = state.mouse, R = 118, zoom = 2.1;
  const src = document.createElement('canvas');
  src.width = W; src.height = H;
  src.getContext('2d').drawImage(canvas, 0, 0);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 24;
  ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.clip();
  ctx.drawImage(src, x - R / zoom, y - R / zoom, (2 * R) / zoom, (2 * R) / zoom, x - R, y - R, 2 * R, 2 * R);
  ctx.restore();
  ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(x, y, R + 3, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#8a5a1f'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, R + 9, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,210,59,0.85)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x - 16, y); ctx.lineTo(x + 16, y); ctx.moveTo(x, y - 16); ctx.lineTo(x, y + 16);
  ctx.stroke();
}

function drawTitle(t) {
  txt('✦ T W I N   A T L A S ✦', 640, 74, 58, '#f5c878', 'center', 800);
  txt('Every postcard in the atlas has a twin — and the twins never quite match.', 640, 122, 21, '#c9dcf5', 'center', 400);
  txt('Spot every difference before the postmark fades. Gold rings mark your finds on both cards.', 640, 152, 18, '#8fb0d8', 'center', 400);
  // four postcard thumbnails, painted live by the scene code
  LEVELS.forEach((L, i) => {
    const x = 64 + i * 296, y = 196, w = 272, h = 216;
    const hover = state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + 316;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = hover ? 26 : 14; ctx.shadowOffsetY = 7;
    ctx.fillStyle = '#fdf6e3'; rr(x - 8, y - 8, w + 16, h + 104, 12); ctx.fill();
    ctx.restore();
    ctx.save(); rr(x, y, w, h, 7); ctx.clip();
    ctx.translate(x, y); ctx.scale(w / 1000, h / 1000);
    L.draw(ctx, () => false, t);
    ctx.restore();
    txt(`${i + 1}. ${L.name}`, x + w / 2, y + h + 30, 23, '#5d3d1c');
    txt(`${L.diffs.length} differences · ${Math.floor(L.time / 60)}:${String(L.time % 60).padStart(2, '0')}`, x + w / 2, y + h + 58, 16, '#8a6a45', 'center', 400);
    for (let s = 0; s < 3; s++)
      txt(s < state.stars[i] ? '★' : '☆', x + w / 2 - 30 + s * 30, y + h + 86, 24, s < state.stars[i] ? '#f5a83d' : '#c9b896');
    buttons.push({ id: 'level' + i, x: x - 8, y: y - 8, w: w + 16, h: h + 104 });
  });
  button('play', 490, 566, 300, 62, '▶  Open the atlas', { primary: true, size: 24 });
  txt(state.best ? `Best expedition score: ${state.best.toLocaleString()}` : 'Mouse or keyboard — arrows steer the reticle, Enter marks, H hints, Z lens', 640, 662, 17, '#8fb0d8', 'center', 400);
  txt('Wrong guesses cost 5 seconds · hints glow on both cards · streaks earn bonus points', 640, 690, 15, '#6d8cb5', 'center', 400);
}

function overlayCard(title, lines, t) {
  ctx.fillStyle = 'rgba(10,18,34,0.62)'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#fdf6e3'; rr(340, 150, 600, 420, 20); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#f5a83d'; ctx.lineWidth = 3; rr(340, 150, 600, 420, 20); ctx.stroke();
  txt(title, 640, 208, 40, '#5d3d1c');
  lines.forEach((ln, i) => txt(ln.text, 640, 262 + i * 40, ln.size || 21, ln.col || '#6b4a1f', 'center', ln.weight || 400));
}

function drawOverlay(t) {
  if (state.screen === 'pause') {
    overlayCard('Paused', [{ text: `${level().name} — ${remaining()} differences still hiding` },
      { text: 'The postcards wait patiently.', size: 18 }], t);
    button('resume', 490, 372, 300, 58, '▶  Keep looking', { primary: true, size: 22 });
    button('menu', 490, 448, 300, 54, '☰  Back to the atlas');
  } else if (state.screen === 'complete' || state.screen === 'atlas') {
    const last = state.screen === 'atlas';
    overlayCard(last ? '✦ Atlas complete! ✦' : `${level().name} solved!`, [
      { text: '★'.repeat(state.earnedStars || 1) + '☆'.repeat(3 - (state.earnedStars || 1)), size: 44, col: '#f5a83d' },
      { text: `All ${level().diffs.length} differences found · time bonus +${state.timeBonus || 0}` },
      { text: `Mistakes ${state.mistakes} · hints left ${state.hintsLeft} · score ${state.score.toLocaleString()}`, size: 19 },
      ...(last ? [{ text: `Expedition total ${state.score.toLocaleString()} — best ${state.best.toLocaleString()}`, size: 19, col: '#8a4d00', weight: 700 }] : []),
    ], t);
    if (!last) button('next', 490, 438, 300, 58, `Next postcard ▶`, { primary: true, size: 22 });
    else button('again', 490, 438, 300, 58, '↺  New expedition', { primary: true, size: 22 });
    button('menu', 490, 510, 300, 50, '☰  Atlas');
  } else if (state.screen === 'timeup') {
    overlayCard('The postmark faded…', [
      { text: `${remaining()} difference${remaining() === 1 ? '' : 's'} stayed hidden in ${level().name}.` },
      { text: 'The gold rings show what you found — try once more?', size: 18 },
    ], t);
    button('retry', 490, 386, 300, 58, '↺  Try again', { primary: true, size: 22 });
    button('menu', 490, 460, 300, 54, '☰  Back to the atlas');
  }
}

/* ---------------- loop ---------------- */

let lastTickSecond = -1;
function frame() {
  const t = now();
  buttons = [];
  backdrop(t);
  if (state.screen === 'title') drawTitle(t);
  else {
    if (state.screen === 'play' && !state.frozen) {
      // dt handled below via timestamp diff
    }
    drawPlay(t);
    if (state.screen !== 'play') drawOverlay(t);
  }
  requestAnimationFrame(frame);
}
let prevTs = performance.now();
function tick(ts) {
  const dt = Math.min(0.05, (ts - prevTs) / 1000);
  prevTs = ts;
  if (state.screen === 'play' && !state.frozen) {
    state.timeLeft -= dt; state.elapsed += dt;
    const secs = Math.ceil(state.timeLeft);
    if (secs <= 10 && secs !== lastTickSecond && secs > 0) { lastTickSecond = secs; sfx.tick(); }
    if (state.timeLeft <= 0) {
      state.timeLeft = 0; state.screen = 'timeup'; sfx.lose();
      announce(`Time up. ${remaining()} differences stayed hidden.`);
    }
  }
  requestAnimationFrame(tick);
}

/* ---------------- input ---------------- */

function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
}
canvas.addEventListener('pointermove', e => {
  const p = toGame(e);
  state.mouse.x = p.x; state.mouse.y = p.y;
  state.mouse.panel = PANELS.findIndex(pn => p.x >= pn.x && p.x <= pn.x + pn.w && p.y >= pn.y && p.y <= pn.y + pn.h);
});
canvas.addEventListener('pointerdown', e => {
  sfx.unlock();
  const p = toGame(e);
  state.mouse.x = p.x; state.mouse.y = p.y;
  const btn = [...buttons].reverse().find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (btn) { press(btn.id); return; }
  if (state.screen !== 'play') return;
  const pi = PANELS.findIndex(pn => p.x >= pn.x && p.x <= pn.x + pn.w && p.y >= pn.y && p.y <= pn.y + pn.h);
  if (pi >= 0) {
    const pn = PANELS[pi];
    state.reticle = { panel: pi, x: ((p.x - pn.x) / pn.w) * 1000, y: ((p.y - pn.y) / pn.h) * 1000, visible: false };
    guess(pi, state.reticle.x, state.reticle.y);
  }
});

function press(id) {
  sfx.unlock(); sfx.click();
  if (id === 'play') startLevel(0);
  else if (id.startsWith('level')) startLevel(Number(id.slice(5)));
  else if (id === 'hint') useHint();
  else if (id === 'zoom') state.magnifier = !state.magnifier;
  else if (id === 'pause') { if (state.screen === 'play') state.screen = 'pause'; }
  else if (id === 'resume') state.screen = 'play';
  else if (id === 'restart' || id === 'retry') startLevel(state.level, state.screen !== 'timeup');
  else if (id === 'next') startLevel(state.level + 1, true);
  else if (id === 'again') startLevel(0);
  else if (id === 'menu') state.screen = 'title';
  else if (id === 'mute') setMuted(!isMuted());
}

window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  sfx.unlock();
  if (state.screen === 'title') {
    if (k === 'enter' || k === ' ') startLevel(0);
    if (['1', '2', '3', '4'].includes(k)) startLevel(Number(k) - 1);
    return;
  }
  if (k === 'escape') { state.screen = state.screen === 'pause' ? 'play' : 'title'; return; }
  if (k === 'm') { setMuted(!isMuted()); return; }
  if (state.screen === 'pause') { if (k === 'p' || k === 'enter') state.screen = 'play'; return; }
  if (state.screen === 'complete') { if (k === 'enter') startLevel(state.level + 1, true); return; }
  if (state.screen === 'atlas') { if (k === 'enter') startLevel(0); return; }
  if (state.screen === 'timeup') { if (k === 'enter' || k === 'r') startLevel(state.level); return; }
  if (state.screen !== 'play') return;
  const step = e.shiftKey ? 14 : 42;
  const r = state.reticle;
  if (k.startsWith('arrow')) {
    r.visible = true;
    if (k === 'arrowleft') { r.x -= step; if (r.x < 0 && r.panel === 1) { r.panel = 0; r.x += 1000; } }
    if (k === 'arrowright') { r.x += step; if (r.x > 1000 && r.panel === 0) { r.panel = 1; r.x -= 1000; } }
    if (k === 'arrowup') r.y -= step;
    if (k === 'arrowdown') r.y += step;
    r.x = Math.max(0, Math.min(1000, r.x));
    r.y = Math.max(0, Math.min(1000, r.y));
  } else if (k === 'enter' || k === ' ') { r.visible = true; guess(r.panel, r.x, r.y); }
  else if (k === 'tab') { e.preventDefault(); r.panel = 1 - r.panel; r.visible = true; }
  else if (k === 'h') useHint();
  else if (k === 'z') state.magnifier = !state.magnifier;
  else if (k === 'p') state.screen = 'pause';
  else if (k === 'r') startLevel(state.level, true);
  else if (['1', '2', '3', '4'].includes(k)) startLevel(Number(k) - 1, true);
});

stageShot(state, startLevel);
window.__twinAtlas = { state, startLevel, guess, LEVELS };
requestAnimationFrame(frame);
requestAnimationFrame(tick);
