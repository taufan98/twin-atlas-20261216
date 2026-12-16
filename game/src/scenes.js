// Twin Atlas — four hand-drawn postcard scenes, each painted twice.
// Every scene is drawn in a 1000x1000 panel space. `alt(id)` is true only
// on the right-hand panel, and each named difference flips exactly one
// painted detail there, so the two pictures differ in precisely the
// listed spots and nowhere else. Scatter (stars, bubbles, snow, grass)
// comes from fixed tables so both panels always agree.

function table(seed, n, fn) {
  let s = seed >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  return Array.from({ length: n }, () => fn(rnd));
}
const BUBBLES = table(11, 46, r => [40 + r() * 920, 60 + r() * 760, 3 + r() * 9]);
const PLANKTON = table(23, 90, r => [r() * 1000, r() * 820, 1 + r() * 2.4]);
const SNOW = table(37, 110, r => [r() * 1000, r() * 1000, 1.6 + r() * 3.2]);
const STARS = table(53, 130, r => [r() * 1000, r() * 560, 1 + r() * 2.6, r()]);
const SAND = table(71, 80, r => [r() * 1000, 780 + r() * 210, 2 + r() * 5]);
const GRASS = table(97, 60, r => [30 + r() * 940, 800 + r() * 170, 14 + r() * 26]);

function grad(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
}
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function circ(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
function ell(c, x, y, rx, ry, rot, col) {
  c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill();
}
function poly(c, pts, col) {
  c.fillStyle = col; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); c.fill();
}
function line(c, x1, y1, x2, y2, col, w) {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}
function curve(c, pts, col, w) {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
    c.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  c.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); c.stroke();
}
function text(c, s, x, y, size, col, align = 'center', weight = 700) {
  c.fillStyle = col; c.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y);
}

/* ---------------- Scene 1 · Coral Cove ---------------- */

function fish(c, x, y, s, body, stripe, flip = 1) {
  c.save(); c.translate(x, y); c.scale(flip * s, s);
  poly(c, [[-46, 0], [-78, -30], [-78, 30]], body);
  ell(c, 0, 0, 56, 34, 0, body);
  if (stripe) { ell(c, 6, 0, 13, 33, 0, stripe); ell(c, -30, 0, 9, 27, 0, stripe); }
  poly(c, [[-6, -30], [18, -52], [30, -28]], body);
  circ(c, 34, -8, 6, '#12303c'); circ(c, 36, -10, 2.2, '#fff');
  curve(c, [[44, 8], [52, 14], [44, 20]], '#12303c', 3.4);
  c.restore();
}
function coralBranch(c, x, y, s, col, tip) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const twig = (x0, y0, x1, y1, w) => { line(c, x0, y0, x1, y1, col, w); circ(c, x1, y1, w * 0.62, tip); };
  twig(0, 0, -6, -70, 17); twig(-4, -42, -46, -96, 12); twig(-6, -64, 34, -112, 12);
  twig(-30, -74, -66, -118, 9); twig(16, -88, 58, -128, 9); twig(-6, -70, -2, -128, 10);
  c.restore();
}
function seaweed(c, x, y, h, col, sway) {
  curve(c, [[x, y], [x + sway, y - h * 0.35], [x - sway, y - h * 0.7], [x + sway * 1.4, y - h]], col, 13);
  curve(c, [[x + 20, y], [x + 20 - sway, y - h * 0.3], [x + 20 + sway, y - h * 0.62]], col, 9);
}

function drawReef(c, alt, t) {
  c.fillStyle = grad(c, 0, 0, 0, 1000, [[0, '#7fd4e8'], [0.42, '#2e9ec4'], [1, '#14607f']]);
  c.fillRect(0, 0, 1000, 1000);
  // sun rays through the water
  c.save(); c.globalAlpha = 0.16; c.fillStyle = '#fffbe8';
  for (let i = 0; i < 5; i++) {
    const x = 90 + i * 205 + Math.sin(t * 0.4 + i) * 14;
    poly(c, [[x, 0], [x + 64, 0], [x + 190, 780], [x + 60, 780]], '#fffbe8');
  }
  c.restore();
  // distant reef silhouette
  poly(c, [[0, 700], [130, 600], [270, 672], [420, 578], [590, 668], [740, 596], [890, 676], [1000, 618], [1000, 1000], [0, 1000]], '#1b7ba0');
  for (const [x, y, r] of PLANKTON) circ(c, x, y, r, 'rgba(255,255,255,0.5)');
  // sandy floor
  poly(c, [[0, 856], [220, 822], [470, 852], [720, 818], [1000, 854], [1000, 1000], [0, 1000]], '#f2d492');
  poly(c, [[0, 912], [300, 884], [640, 910], [1000, 888], [1000, 1000], [0, 1000]], '#e8c67c');
  for (const [x, y, r] of SAND) ell(c, x, y + 60, r * 2.2, r, 0, 'rgba(190,150,80,0.45)');

  // jellyfish (difference: bell colour)
  const jellyCol = alt('jelly') ? '#6fb7ff' : '#ff9ecb';
  const jy = 196 + Math.sin(t * 1.1) * 9;
  c.save(); c.globalAlpha = 0.92;
  c.fillStyle = jellyCol; c.beginPath(); c.arc(138, jy, 58, Math.PI, 0); c.closePath(); c.fill();
  ell(c, 138, jy, 58, 15, 0, jellyCol);
  circ(c, 112, jy - 30, 10, 'rgba(255,255,255,0.55)'); circ(c, 152, jy - 42, 7, 'rgba(255,255,255,0.55)');
  for (let i = -2; i <= 2; i++)
    curve(c, [[138 + i * 22, jy + 10], [138 + i * 26 + Math.sin(t * 2 + i) * 8, jy + 66], [138 + i * 20, jy + 118]], jellyCol, 7);
  c.restore();

  // bubble ring (difference: three bubbles vanish)
  const ringN = alt('bubbles') ? 4 : 7;
  for (let i = 0; i < ringN; i++) {
    const a = (i / 7) * Math.PI * 2 + t * 0.25;
    const bx = 452 + Math.cos(a) * 52, by = 196 + Math.sin(a) * 44;
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 3.4;
    c.beginPath(); c.arc(bx, by, 13, 0, 7); c.stroke();
    circ(c, bx - 4, by - 5, 3.4, 'rgba(255,255,255,0.95)');
  }
  for (const [x, y, r] of BUBBLES) {
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2.4;
    c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
  }

  // turtle (difference: shell spots)
  const ty = 238 + Math.sin(t * 0.8) * 7;
  ell(c, 706, ty + 46, 34, 16, 0.7, '#3f9e6e'); ell(c, 848, ty + 42, 34, 16, -0.7, '#3f9e6e');
  ell(c, 712, ty - 40, 30, 14, -0.6, '#47ab77'); ell(c, 842, ty - 44, 30, 14, 0.6, '#47ab77');
  ell(c, 776, ty, 96, 64, 0, '#2e7d57');
  ell(c, 776, ty - 4, 80, 52, 0, '#3f9e6e');
  const spots = alt('turtle') ? [[736, -22], [800, 14], [764, 26]] :
    [[724, -26], [776, -34], [826, -18], [742, 16], [800, 20], [776, -2]];
  for (const [sx, sy] of spots) ell(c, sx, ty + sy, 17, 12, 0.3, '#256b49');
  circ(c, 884, ty - 6, 27, '#47ab77');
  circ(c, 894, ty - 14, 5, '#12303c'); circ(c, 896, ty - 16, 1.8, '#fff');
  curve(c, [[898, ty + 6], [906, ty + 12], [898, ty + 17]], '#1d5c3e', 3.4);
  ell(c, 872, ty + 8, 8, 5, 0, 'rgba(255,150,150,0.7)');

  // clownfish pair (difference: white stripes)
  const fy = 392 + Math.sin(t * 1.6) * 6;
  fish(c, 296, fy, 1.12, '#ff8c3b', alt('clown') ? null : '#ffffff');
  fish(c, 452, fy + 96, 0.72, '#ffb03b', '#ffffff', -1);
  fish(c, 612, 470 + Math.cos(t * 1.3) * 6, 0.8, '#4fc3e8', '#eaf9ff');
  fish(c, 176, 540 + Math.sin(t * 1.9) * 5, 0.62, '#ffd23b', '#fff6d8');
  fish(c, 884, 520 + Math.cos(t * 1.5) * 6, 0.7, '#b48ce8', '#f3eaff', -1);
  // tiny school
  for (let i = 0; i < 7; i++)
    fish(c, 120 + i * 46, 92 + (i % 3) * 26 + Math.sin(t * 2 + i) * 3, 0.3, '#cdeffb', null);

  // seahorse (difference: colour)
  const shCol = alt('seahorse') ? '#37c8a3' : '#ffb84d';
  const shy = 612 + Math.sin(t * 1.2) * 6;
  c.save(); c.translate(648, shy);
  curve(c, [[0, -72], [26, -34], [10, 16], [34, 52], [8, 84], [-24, 74], [-20, 44]], shCol, 25);
  ell(c, 2, -84, 24, 19, 0.2, shCol);
  poly(c, [[18, -92], [58, -82], [18, -70]], shCol);
  circ(c, 60, -82, 6, shCol);
  poly(c, [[-14, -104], [0, -128], [12, -102]], shCol);
  circ(c, 8, -90, 4.6, '#12303c');
  poly(c, [[-18, -30], [-52, -52], [-40, -6]], shCol);
  for (let i = 0; i < 4; i++) line(c, -8, -44 + i * 30, 16, -38 + i * 30, 'rgba(120,70,0,0.35)', 4);
  c.restore();

  // rocks, coral, weed
  ell(c, 120, 892, 150, 62, 0, '#5b8a99'); ell(c, 880, 900, 170, 68, 0, '#527f8f');
  ell(c, 500, 916, 190, 56, 0, '#6395a5');
  coralBranch(c, 96, 884, 1.15, '#ff7d9c', '#ffd1de');
  coralBranch(c, 238, 910, 0.8, '#ff9e5e', '#ffe0bd');
  coralBranch(c, 806, 918, 0.9, '#c792ff', '#ecd9ff');
  seaweed(c, 356, 930, 210, '#2e9e6b', Math.sin(t * 1.4) * 12);
  seaweed(c, 958, 936, 240, '#27915f', Math.cos(t * 1.2) * 12);
  seaweed(c, 36, 940, 170, '#35aa74', Math.sin(t * 1.7) * 10);

  // anemone (difference: flower open / closed)
  if (alt('anemone')) {
    ell(c, 902, 796, 40, 48, 0, '#ff8fb3');
    curve(c, [[880, 762], [902, 748], [924, 762]], '#d95f8c', 6);
  } else {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      curve(c, [[902, 800], [902 + Math.cos(a) * 34, 800 + Math.sin(a) * 30 - 16],
        [902 + Math.cos(a) * 52, 800 + Math.sin(a) * 44 - 26]], '#ff8fb3', 11);
      circ(c, 902 + Math.cos(a) * 52, 800 + Math.sin(a) * 44 - 26, 8, '#ffd1de');
    }
    circ(c, 902, 794, 17, '#ffb3c9');
  }

  // starfish (difference: colour)
  const starCol = alt('starfish') ? '#9b6fe0' : '#ff8c42';
  c.save(); c.translate(168, 884); c.rotate(0.35);
  c.fillStyle = starCol; c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rad = i % 2 ? 26 : 62;
    const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fill();
  for (const [dx, dy] of [[0, 0], [-24, -14], [24, -14], [-16, 22], [16, 22], [0, -38]])
    circ(c, dx, dy, 5.5, 'rgba(255,255,255,0.75)');
  circ(c, -8, -4, 3.6, '#5c3312'); circ(c, 9, -4, 3.6, '#5c3312');
  curve(c, [[-7, 8], [0, 14], [8, 8]], '#5c3312', 3.4);
  c.restore();

  // treasure chest (difference: lid open with coins / shut)
  c.save(); c.translate(352, 918);
  if (!alt('chest')) {
    ell(c, 0, -34, 58, 26, 0, '#ffd23b');
    for (const [cx, cy] of [[-40, -40], [-12, -52], [18, -48], [42, -36], [0, -34]])
      circ(c, cx, cy, 11, '#ffdf6b');
    c.save(); c.translate(-62, -30); c.rotate(-0.62);
    c.fillStyle = '#8a5a33'; rr(c, 0, -34, 124, 38, 16); c.fill();
    c.fillStyle = '#6f4525'; c.fillRect(0, -8, 124, 9); c.restore();
  } else {
    c.fillStyle = '#8a5a33'; rr(c, -62, -66, 124, 40, 18); c.fill();
    c.fillStyle = '#6f4525'; c.fillRect(-62, -34, 124, 9);
  }
  c.fillStyle = '#a06a3c'; rr(c, -62, -30, 124, 62, 8); c.fill();
  c.fillStyle = '#7c4f2a'; c.fillRect(-62, -6, 124, 8); c.fillRect(-62, 16, 124, 8);
  c.fillStyle = '#ffd23b'; rr(c, -13, -36, 26, 34, 5); c.fill();
  circ(c, 0, -22, 6, '#8a5a00');
  c.restore();

  // clam with pearl (difference: pearl gone)
  c.save(); c.translate(548, 902);
  c.fillStyle = '#c9a7e8'; c.beginPath(); c.arc(0, 6, 62, Math.PI, 0); c.closePath(); c.fill();
  for (let i = -2; i <= 2; i++) line(c, i * 24, 4, i * 30, -44, '#a87fd4', 5);
  ell(c, 0, 14, 64, 30, 0, '#b18ad9');
  ell(c, 0, 2, 46, 17, 0, '#f6e8ff');
  if (!alt('pearl')) {
    circ(c, 0, -12, 21, '#ffffff'); circ(c, -7, -20, 7, '#ffe9f4');
    circ(c, 8, -4, 4, 'rgba(200,180,230,0.6)');
  }
  c.restore();
  // shells
  for (const [x, y, col] of [[700, 946, '#ffb3c9'], [96, 962, '#ffe0bd'], [960, 956, '#c9e8ff']]) {
    c.fillStyle = col; c.beginPath(); c.arc(x, y, 24, Math.PI, 0); c.closePath(); c.fill();
    for (let i = -1; i <= 1; i++) line(c, x + i * 11, y, x + i * 15, y - 20, 'rgba(120,80,60,0.4)', 3);
  }
}

/* ---------------- Scene 2 · Pinepeak Village ---------------- */

function pine(c, x, y, s, snowCap) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#6b4630'; c.fillRect(-7, -34, 14, 38);
  for (let i = 0; i < 3; i++) {
    const w = 78 - i * 19, top = -196 + i * 52;
    poly(c, [[-w, top + 92], [0, top], [w, top + 92]], i % 2 ? '#1f6b4a' : '#257a54');
    poly(c, [[-w * 0.55, top + 58], [0, top + 16], [w * 0.55, top + 58]], 'rgba(255,255,255,0.85)');
  }
  if (snowCap) ell(c, 0, -198, 22, 12, 0, '#ffffff');
  c.restore();
}
function cabin(c, x, y, s, wall, roof) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = wall; rr(c, -92, -118, 184, 118, 6); c.fill();
  for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(0,0,0,0.13)'; c.fillRect(-92, -92 + i * 28, 184, 5); }
  poly(c, [[-116, -112], [0, -196], [116, -112]], roof);
  poly(c, [[-116, -112], [0, -196], [116, -112], [96, -112], [0, -178], [-96, -112]], '#ffffff');
  c.fillStyle = '#5d3d28'; rr(c, -22, -78, 44, 78, 5); c.fill();
  circ(c, 12, -40, 4.4, '#ffd23b');
  c.restore();
}
function win(c, x, y, lit) {
  c.fillStyle = '#4a3220'; rr(c, x - 21, y - 21, 42, 42, 4); c.fill();
  c.fillStyle = lit ? '#ffd76b' : '#9fc6d8'; rr(c, x - 16, y - 16, 32, 32, 3); c.fill();
  line(c, x, y - 16, x, y + 16, '#4a3220', 4); line(c, x - 16, y, x + 16, y, '#4a3220', 4);
  if (lit) { c.save(); c.globalAlpha = 0.28; circ(c, x, y, 44, '#ffd76b'); c.restore(); }
}

function drawAlpine(c, alt, t) {
  c.fillStyle = grad(c, 0, 0, 0, 1000, [[0, '#a8d8f0'], [0.5, '#d8eef8'], [1, '#ffffff']]);
  c.fillRect(0, 0, 1000, 1000);
  circ(c, 862, 118, 52, '#fff3b0'); circ(c, 862, 118, 40, '#ffe98a');
  for (const [x, y, s] of [[170, 120, 1], [430, 84, 0.75], [660, 150, 0.6]]) {
    ell(c, x, y, 86 * s, 30 * s, 0, 'rgba(255,255,255,0.92)');
    ell(c, x - 44 * s, y + 10 * s, 54 * s, 22 * s, 0, 'rgba(255,255,255,0.92)');
    ell(c, x + 50 * s, y + 8 * s, 58 * s, 24 * s, 0, 'rgba(255,255,255,0.92)');
  }
  // peaks
  poly(c, [[-40, 560], [210, 190], [470, 560]], '#7fa8c4');
  poly(c, [[128, 316], [210, 190], [296, 318], [246, 292], [210, 330], [172, 290]], '#ffffff');
  poly(c, [[330, 580], [610, 150], [900, 580]], '#6f9cbd');
  poly(c, [[508, 306], [610, 150], [716, 310], [656, 278], [610, 326], [562, 276]], '#ffffff');
  poly(c, [[700, 570], [920, 260], [1040, 570]], '#86b2cc');
  poly(c, [[850, 368], [920, 260], [992, 370], [950, 344], [918, 380], [886, 342]], '#ffffff');
  // snowy ground + path
  poly(c, [[0, 640], [260, 596], [560, 636], [1000, 600], [1000, 1000], [0, 1000]], '#f4faff');
  poly(c, [[430, 1000], [492, 760], [540, 760], [640, 1000]], '#e3eef7');
  for (let i = 0; i < 6; i++) ell(c, 505 + (i % 2) * 26, 800 + i * 34, 13, 7, 0.4, '#c9dcea');

  pine(c, 66, 700, 1.05, true); pine(c, 948, 716, 1.15, true);
  pine(c, 858, 664, 0.8, true); pine(c, 150, 652, 0.72, true);
  // hero pine (difference: snow cap missing)
  pine(c, 268, 760, 1.28, !alt('pinecap'));

  // main cabin + chimney smoke (difference: smoke rings)
  cabin(c, 520, 768, 1.28, '#a06a3c', '#8c3b34');
  c.fillStyle = '#7a7f87'; c.fillRect(596, 478, 34, 74);
  c.fillStyle = '#ffffff'; rr(c, 590, 466, 46, 18, 6); c.fill();
  const rings = alt('smoke') ? 2 : 4;
  for (let i = 0; i < rings; i++) {
    const p = ((t * 0.14 + i / 4) % 1);
    c.save(); c.globalAlpha = 0.75 * (1 - p);
    circ(c, 613 + p * 66, 452 - p * 120, 13 + p * 22, '#ffffff'); c.restore();
  }
  win(c, 452, 668, true);
  // right window (difference: lit / dark)
  win(c, 592, 668, !alt('window'));
  // wreath on door
  c.strokeStyle = '#1f6b4a'; c.lineWidth = 11;
  c.beginPath(); c.arc(520, 700, 21, 0, 7); c.stroke();
  for (let i = 0; i < 6; i++) circ(c, 520 + Math.cos(i * 1.05) * 21, 700 + Math.sin(i * 1.05) * 21, 4.6, '#e23b3b');
  // cat on the roof (difference: present / gone)
  if (!alt('cat')) {
    c.save(); c.translate(430, 548);
    ell(c, 0, 0, 30, 17, -0.25, '#3c3f4a');
    circ(c, 27, -13, 14, '#3c3f4a');
    poly(c, [[17, -24], [20, -38], [28, -26]], '#3c3f4a');
    poly(c, [[30, -26], [37, -38], [40, -23]], '#3c3f4a');
    curve(c, [[-28, 2], [-48, -14], [-44, -36]], '#3c3f4a', 8);
    circ(c, 31, -15, 2.6, '#ffd76b');
    c.restore();
  }
  // side cabins
  cabin(c, 168, 826, 0.82, '#8c5a34', '#5d6e8c');
  win(c, 126, 766, true); win(c, 212, 766, true);
  cabin(c, 852, 842, 0.9, '#96683e', '#7a4a6e');
  win(c, 806, 778, true); win(c, 898, 778, false);

  // clock tower (difference: hands)
  c.fillStyle = '#b8c4cf'; rr(c, 700, 560, 64, 196, 6); c.fill();
  poly(c, [[688, 564], [732, 492], [776, 564]], '#8c3b34');
  poly(c, [[688, 564], [732, 492], [776, 564], [758, 564], [732, 516], [706, 564]], '#fff');
  circ(c, 732, 606, 27, '#fffdf4');
  c.strokeStyle = '#4a3220'; c.lineWidth = 4;
  c.beginPath(); c.arc(732, 606, 27, 0, 7); c.stroke();
  const ha = alt('clock') ? -0.6 : 2.4, ma = alt('clock') ? 2.9 : -1.5;
  line(c, 732, 606, 732 + Math.cos(ha) * 15, 606 + Math.sin(ha) * 15, '#333', 5);
  line(c, 732, 606, 732 + Math.cos(ma) * 21, 606 + Math.sin(ma) * 21, '#333', 4);
  circ(c, 732, 606, 3.6, '#e23b3b');

  // flag on pole (difference: colour)
  line(c, 330, 880, 330, 664, '#6b4630', 7);
  const flagCol = alt('flag') ? '#2e9ec4' : '#e23b3b';
  const wave = Math.sin(t * 3) * 7;
  poly(c, [[330, 664], [404, 680 + wave], [330, 706]], flagCol);
  circ(c, 352, 684 + wave * 0.4, 9, '#ffffff');
  circ(c, 330, 656, 8, '#ffd23b');

  // snowman (difference: scarf colour)
  c.save(); c.translate(120, 944);
  circ(c, 0, 0, 46, '#ffffff'); circ(c, 0, -62, 34, '#ffffff'); circ(c, 0, -112, 25, '#ffffff');
  c.strokeStyle = '#c9dcea'; c.lineWidth = 3;
  c.beginPath(); c.arc(0, 0, 46, 0, 7); c.stroke();
  circ(c, -8, -118, 3.4, '#222'); circ(c, 9, -118, 3.4, '#222');
  poly(c, [[0, -110], [34, -104], [0, -100]], '#ff8c42');
  for (let i = 0; i < 3; i++) circ(c, 0, -70 + i * 22, 4.4, '#333');
  const scarf = alt('scarf') ? '#7a4ae0' : '#e23b3b';
  c.fillStyle = scarf; rr(c, -27, -92, 54, 15, 7); c.fill();
  rr(c, 12, -80, 15, 44, 6); c.fill();
  line(c, -32, -66, -76, -96, '#6b4630', 6); line(c, 32, -66, 74, -88, '#6b4630', 6);
  c.fillStyle = '#333'; rr(c, -24, -146, 48, 9, 4); c.fill(); rr(c, -16, -172, 32, 28, 4); c.fill();
  c.restore();

  // sled (difference: colour)
  c.save(); c.translate(688, 934); c.rotate(-0.04);
  const sledCol = alt('sled') ? '#2e9ec4' : '#c23b4e';
  for (let i = 0; i < 4; i++) { c.fillStyle = sledCol; rr(c, -72, -34 + i * 13, 144, 9, 4); c.fill(); }
  line(c, -80, 16, 84, 16, '#8a5a33', 7);
  curve(c, [[84, 16], [104, 12], [106, -8]], '#8a5a33', 7);
  line(c, -56, -2, -56, 14, '#8a5a33', 6); line(c, 52, -2, 52, 14, '#8a5a33', 6);
  // gift boxes on the sled
  c.fillStyle = '#2e9e6b'; rr(c, -44, -76, 46, 42, 4); c.fill();
  c.fillStyle = '#ffd23b'; c.fillRect(-26, -76, 9, 42); c.fillRect(-44, -60, 46, 9);
  c.fillStyle = '#7a4ae0'; rr(c, 8, -66, 38, 32, 4); c.fill();
  c.fillStyle = '#ff9ecb'; c.fillRect(23, -66, 8, 32);
  c.restore();

  // lantern string between cabins
  curve(c, [[250, 700], [380, 756], [520, 716]], '#4a3220', 3.4);
  curve(c, [[560, 716], [700, 762], [800, 724]], '#4a3220', 3.4);
  const lanterns = [[300, 728], [372, 742], [448, 734], [618, 738], [694, 748], [762, 736]];
  lanterns.forEach(([x, y], i) => {
    // difference: one lantern dark
    const lit = !(alt('lantern') && i === 4);
    line(c, x, y - 16, x, y - 4, '#4a3220', 3);
    if (lit) { c.save(); c.globalAlpha = 0.3; circ(c, x, y + 10, 30, '#ffd76b'); c.restore(); }
    ell(c, x, y + 10, 13, 16, 0, lit ? '#ffb84d' : '#8a94a0');
    line(c, x - 13, y + 10, x + 13, y + 10, 'rgba(90,50,20,0.5)', 3);
  });
  for (const [x, y, r] of SNOW) circ(c, x, (y + t * 26) % 1000, r, 'rgba(255,255,255,0.85)');
}

/* ---------------- Scene 3 · Amber Oasis ---------------- */

function palm(c, x, y, s, lean, dates) {
  c.save(); c.translate(x, y); c.scale(s, s);
  curve(c, [[0, 0], [lean * 30, -130], [lean * 78, -248]], '#8a5a33', 26);
  for (let i = 0; i < 5; i++) line(c, lean * i * 14, -34 - i * 46, lean * i * 14 + 17, -40 - i * 46, 'rgba(90,50,20,0.45)', 5);
  const tx = lean * 78, ty = -248;
  for (let i = 0; i < 7; i++) {
    const a = -2.75 + i * 0.46;
    curve(c, [[tx, ty], [tx + Math.cos(a) * 96, ty + Math.sin(a) * 78 - 26],
      [tx + Math.cos(a) * 168, ty + Math.sin(a) * 128 + 44]], i % 2 ? '#1f8a54' : '#27a364', 15);
  }
  if (dates) for (let i = 0; i < 8; i++)
    circ(c, tx - 22 + (i % 4) * 15, ty + 26 + Math.floor(i / 4) * 17, 8.5, '#ff9e2e');
  circ(c, tx + 26, ty + 18, 13, '#6b4630'); circ(c, tx - 30, ty + 12, 12, '#7c5233');
  c.restore();
}

function drawOasis(c, alt, t) {
  c.fillStyle = grad(c, 0, 0, 0, 1000, [[0, '#ffe3a3'], [0.45, '#ffd28a'], [1, '#f7b96b']]);
  c.fillRect(0, 0, 1000, 1000);
  // sun with rays (difference: ray count)
  const rays = alt('sunrays') ? 8 : 12;
  c.save(); c.translate(150, 150); c.rotate(t * 0.03);
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    poly(c, [[Math.cos(a) * 66, Math.sin(a) * 66],
      [Math.cos(a + 0.16) * 66, Math.sin(a + 0.16) * 66],
      [Math.cos(a + 0.08) * 104, Math.sin(a + 0.08) * 104]], '#ffb84d');
  }
  c.restore();
  circ(c, 150, 150, 62, '#ffcf5e'); circ(c, 150, 150, 50, '#ffdf8a');
  circ(c, 132, 140, 5, '#b06a00'); circ(c, 168, 140, 5, '#b06a00');
  curve(c, [[132, 164], [150, 178], [168, 164]], '#b06a00', 5);
  ell(c, 118, 160, 11, 7, 0, 'rgba(255,140,90,0.65)'); ell(c, 182, 160, 11, 7, 0, 'rgba(255,140,90,0.65)');
  // dunes
  poly(c, [[0, 560], [300, 440], [640, 540], [1000, 452], [1000, 1000], [0, 1000]], '#f0b96e');
  poly(c, [[0, 700], [360, 596], [720, 692], [1000, 616], [1000, 1000], [0, 1000]], '#eda958');
  curve(c, [[40, 660], [300, 590], [560, 648]], 'rgba(255,240,200,0.7)', 7);
  curve(c, [[520, 560], [760, 500], [980, 548]], 'rgba(255,240,200,0.6)', 6);
  // distant pyramids
  poly(c, [[716, 500], [842, 316], [968, 500]], '#e0a55c');
  poly(c, [[842, 316], [968, 500], [842, 500]], '#cf8f45');
  poly(c, [[600, 506], [688, 386], [776, 506]], '#e8b06a');
  // oasis pool
  ell(c, 500, 856, 330, 108, 0, '#3fb6c9');
  ell(c, 500, 848, 300, 92, 0, '#5cc9da');
  for (let i = 0; i < 5; i++)
    curve(c, [[300 + i * 96, 824 + (i % 2) * 44], [336 + i * 96, 812 + (i % 2) * 44], [372 + i * 96, 824 + (i % 2) * 44]],
      'rgba(255,255,255,0.65)', 5);
  ell(c, 500, 856, 330, 108, 0, 'rgba(0,0,0,0)');
  c.strokeStyle = '#2e93a8'; c.lineWidth = 6;
  c.beginPath(); c.ellipse(500, 856, 330, 108, 0, 0, 7); c.stroke();
  // lily pads + flower (difference: flower colour)
  for (const [x, y] of [[356, 830], [618, 884], [700, 822]]) {
    ell(c, x, y, 42, 17, 0, '#27a364');
    poly(c, [[x, y], [x + 40, y - 12], [x + 42, y + 8]], '#5cc9da');
  }
  const lilyCol = alt('lily') ? '#ffffff' : '#ff8fb3';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ell(c, 618 + Math.cos(a) * 17, 866 + Math.sin(a) * 11, 15, 9, a, lilyCol);
  }
  circ(c, 618, 866, 8, '#ffd23b');
  // grass tufts
  for (const [x, y, h] of GRASS) {
    if (Math.abs(x - 500) < 320 && y > 800) continue;
    curve(c, [[x, y], [x - 8, y - h], [x - 14, y - h - 12]], '#3f9e57', 5);
    curve(c, [[x + 8, y], [x + 10, y - h - 8], [x + 18, y - h - 16]], '#35934f', 5);
  }
  palm(c, 196, 856, 1.12, 1, true);
  // hero palm (difference: dates missing)
  palm(c, 812, 866, 1.22, -1, !alt('dates'));
  palm(c, 92, 806, 0.78, 1, true);

  // tent (difference: stripe colour)
  c.save(); c.translate(330, 700);
  poly(c, [[-128, 0], [0, -168], [128, 0]], '#f6e3c2');
  poly(c, [[-128, 0], [0, -168], [-44, 0]], '#ecd3ab');
  const stripe = alt('tent') ? '#2e9ec4' : '#c23b4e';
  poly(c, [[-86, -56], [86, -56], [104, -30], [-104, -30]], stripe);
  poly(c, [[-40, 0], [0, -96], [40, 0]], '#7c4a2d');
  poly(c, [[0, -96], [40, 0], [8, 0]], '#96603a');
  line(c, 0, -168, 0, -212, '#6b4630', 6);
  poly(c, [[0, -212], [52, -198 + Math.sin(t * 3) * 4], [0, -184]], stripe);
  for (const dx of [-112, 112]) { line(c, dx, -6, dx * 1.28, 26, '#8a5a33', 4); circ(c, dx * 1.28, 28, 5, '#6b4630'); }
  c.restore();
  // clay jars (difference: one jar colour)
  const jar = (x, y, s, col) => {
    c.save(); c.translate(x, y); c.scale(s, s);
    ell(c, 0, 0, 34, 42, 0, col); c.fillStyle = col; rr(c, -13, -62, 26, 26, 5); c.fill();
    ell(c, 0, -62, 17, 7, 0, '#5d3d28');
    curve(c, [[-32, -12], [0, 2], [32, -12]], 'rgba(255,255,255,0.75)', 6);
    curve(c, [[-30, 12], [0, 24], [30, 12]], 'rgba(90,40,20,0.4)', 5);
    c.restore();
  };
  jar(492, 716, 0.9, '#c96f3b');
  jar(556, 728, 0.72, alt('jar') ? '#3f7fbf' : '#b85c30');
  jar(446, 734, 0.62, '#d98a4b');

  // camel (difference: saddle pattern)
  c.save(); c.translate(742, 682);
  for (const [lx, bend] of [[-72, 8], [-40, -6], [52, 6], [84, -8]]) {
    curve(c, [[lx, 30], [lx + bend, 92], [lx, 150]], '#c98d4e', 21);
    ell(c, lx + 6, 154, 17, 9, 0, '#a8733a');
  }
  ell(c, 0, 0, 118, 58, 0, '#d99e58');
  ell(c, -8, -52, 52, 40, 0, '#d99e58'); // hump
  curve(c, [[96, -26], [140, -92], [168, -128]], '#d99e58', 34);
  ell(c, 186, -136, 34, 21, 0.25, '#e2aa64');
  ell(c, 214, -126, 17, 12, 0.3, '#eec07e');
  circ(c, 182, -146, 4.6, '#4a2c10');
  poly(c, [[158, -152], [166, -176], [178, -154]], '#c98d4e');
  curve(c, [[-114, -16], [-136, 34], [-128, 78]], '#c98d4e', 11);
  circ(c, -128, 84, 10, '#8a5a33');
  // saddle blanket
  const saddle = alt('saddle') ? '#2e9e6b' : '#c23b6e';
  c.fillStyle = saddle; rr(c, -58, -92, 104, 62, 10); c.fill();
  c.fillStyle = '#ffd23b';
  if (alt('saddle')) { for (let i = 0; i < 3; i++) circ(c, -34 + i * 34, -62, 10, '#ffd23b'); }
  else for (let i = 0; i < 3; i++) poly(c, [[-46 + i * 34, -48], [-29 + i * 34, -78], [-12 + i * 34, -48]], '#ffd23b');
  c.fillStyle = '#8a5a33'; rr(c, -30, -104, 52, 20, 8); c.fill();
  for (let i = 0; i < 5; i++) line(c, -50 + i * 24, -32, -50 + i * 24, -14, saddle, 6);
  c.restore();

  // peacock by the pool (difference: tail eye count)
  c.save(); c.translate(238, 930);
  const eyes = alt('peacock') ? 5 : 8;
  for (let i = 0; i < eyes; i++) {
    const a = -2.5 + (i / 7) * 2.0;
    const ex = Math.cos(a) * 108, ey = Math.sin(a) * 108 - 20;
    line(c, 0, -26, ex, ey, '#1f8a6b', 6);
    ell(c, ex, ey, 17, 23, a + 1.57, '#27b37e');
    ell(c, ex, ey, 10, 14, a + 1.57, '#2e6fd8');
    ell(c, ex, ey, 5, 7, a + 1.57, '#ffd23b');
  }
  ell(c, 8, -18, 34, 24, -0.3, '#2456c9');
  curve(c, [[32, -32], [48, -62], [52, -84]], '#2456c9', 17);
  circ(c, 54, -90, 14, '#2e6fd8');
  poly(c, [[66, -92], [86, -86], [66, -80]], '#ffb84d');
  circ(c, 58, -94, 3.4, '#fff');
  for (let i = -1; i <= 1; i++) { line(c, 54, -102, 54 + i * 11, -122, '#2456c9', 3.4); circ(c, 54 + i * 11, -124, 5, '#27b37e'); }
  line(c, 0, 2, -4, 30, '#8a5a33', 5); line(c, 18, 2, 22, 30, '#8a5a33', 5);
  c.restore();

  // cactus (difference: flower)
  c.save(); c.translate(928, 908);
  c.fillStyle = '#2e9e6b'; rr(c, -21, -168, 42, 172, 21); c.fill();
  rr(c, -62, -118, 26, 66, 13); c.fill(); rr(c, -62, -66, 44, 24, 12); c.fill();
  rr(c, 36, -138, 26, 74, 13); c.fill(); rr(c, 18, -80, 44, 24, 12); c.fill();
  for (let i = 0; i < 4; i++) line(c, -12 + i * 8, -152, -12 + i * 8, -18, 'rgba(255,255,255,0.35)', 3.4);
  if (!alt('cactus')) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ell(c, Math.cos(a) * 17, -182 + Math.sin(a) * 13, 15, 9, a, '#ff8fb3');
    }
    circ(c, 0, -182, 9, '#ffd23b');
  }
  c.restore();
  // birds
  for (const [x, y, s] of [[430, 190, 1], [520, 140, 0.8], [640, 214, 0.9]]) {
    const flap = Math.sin(t * 4 + x) * 8;
    curve(c, [[x - 26 * s, y + flap], [x, y - 8 * s], [x + 26 * s, y + flap]], '#8a5a33', 4.4);
  }
}

/* ---------------- Scene 4 · Aurora Harbour ---------------- */

function drawHarbour(c, alt, t) {
  c.fillStyle = grad(c, 0, 0, 0, 1000, [[0, '#0d1b3e'], [0.55, '#1b3263'], [1, '#274b7a']]);
  c.fillRect(0, 0, 1000, 1000);
  for (const [x, y, r, tw] of STARS) {
    c.save(); c.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.4 + tw * 9));
    circ(c, x, y, r, '#ffffff'); c.restore();
  }
  // aurora ribbons (difference: middle ribbon colour)
  const ribbon = (base, amp, col, alpha) => {
    c.save(); c.globalAlpha = alpha; c.fillStyle = col; c.beginPath();
    c.moveTo(-20, base);
    for (let x = 0; x <= 1020; x += 60)
      c.lineTo(x, base + Math.sin(x * 0.006 + t * 0.5 + base) * amp);
    for (let x = 1020; x >= -20; x -= 60)
      c.lineTo(x, base + 92 + Math.sin(x * 0.006 + t * 0.5 + base) * amp);
    c.closePath(); c.fill(); c.restore();
  };
  ribbon(96, 44, '#3fe8a8', 0.34);
  ribbon(178, 52, alt('aurora') ? '#ff7dd8' : '#4fd8e8', 0.3);
  ribbon(268, 40, '#8a7dff', 0.24);
  // moon (difference: full / crescent)
  circ(c, 842, 150, 56, 'rgba(255,246,200,0.22)');
  circ(c, 842, 150, 44, '#fff6c8');
  if (alt('moon')) circ(c, 868, 136, 38, '#12244d');
  else for (const [dx, dy, r] of [[-14, -10, 8], [12, 14, 6], [16, -18, 5]])
    circ(c, 842 + dx, 150 + dy, r, '#e8dcb0');
  // constellation (difference: one star missing)
  const cons = [[120, 120], [196, 86], [268, 138], [330, 96], [398, 150]];
  c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 2.6;
  c.beginPath();
  cons.forEach(([x, y], i) => { if (alt('stars') && i === 3) return; i ? c.lineTo(x, y) : c.moveTo(x, y); });
  c.stroke();
  cons.forEach(([x, y], i) => {
    if (alt('stars') && i === 3) return;
    circ(c, x, y, 6, '#ffffff'); circ(c, x, y, 11, 'rgba(255,255,255,0.25)');
  });
  // snowy headlands
  poly(c, [[0, 640], [180, 500], [380, 620], [380, 1000], [0, 1000]], '#22355c');
  poly(c, [[96, 556], [180, 500], [268, 560], [216, 540], [180, 572], [142, 538]], '#dfeaf8');
  poly(c, [[640, 620], [830, 496], [1000, 600], [1000, 1000], [640, 1000]], '#1d2f52');
  poly(c, [[752, 550], [830, 496], [912, 556], [862, 534], [828, 566], [790, 532]], '#dfeaf8');
  // sea
  poly(c, [[0, 700], [1000, 700], [1000, 1000], [0, 1000]], '#16345e');
  c.fillStyle = grad(c, 0, 700, 0, 1000, [[0, '#1d4476'], [1, '#10294d']]);
  c.fillRect(0, 700, 1000, 300);
  for (let i = 0; i < 26; i++) {
    const y = 726 + (i * 37) % 250, x = (i * 173 + Math.sin(t + i) * 16) % 980;
    curve(c, [[x, y], [x + 26, y - 7], [x + 52, y]], 'rgba(160,210,255,0.5)', 4);
  }
  // moon glitter path
  for (let i = 0; i < 12; i++)
    ell(c, 842 + Math.sin(i * 2.4 + t * 2) * 30, 724 + i * 23, 34 - i, 4.6, 0, 'rgba(255,246,200,0.4)');

  // lighthouse (difference: stripe colour)
  c.save(); c.translate(176, 706);
  poly(c, [[-88, 0], [-46, -46], [52, -46], [96, 0]], '#2c4066');
  const stripeCol = alt('lighthouse') ? '#2e9ec4' : '#e23b3b';
  for (let i = 0; i < 4; i++) {
    const y0 = -46 - i * 62, w0 = 40 - i * 4.6, w1 = 40 - (i + 1) * 4.6;
    poly(c, [[-w0, y0], [w0, y0], [w1, y0 - 62], [-w1, y0 - 62]], i % 2 ? stripeCol : '#f6f2e8');
  }
  c.fillStyle = '#33415e'; rr(c, -34, -330, 68, 38, 5); c.fill();
  c.fillStyle = '#ffd76b'; rr(c, -24, -324, 48, 27, 4); c.fill();
  poly(c, [[-44, -330], [0, -376], [44, -330]], '#8c3b34');
  circ(c, 0, -382, 8, '#ffd23b');
  // rotating beam
  c.save(); c.globalAlpha = 0.2 + 0.1 * Math.sin(t * 1.6);
  poly(c, [[24, -318], [430, -392], [430, -238], [24, -298]], '#ffe98a'); c.restore();
  c.fillStyle = '#4a3220'; rr(c, -14, -96, 28, 50, 12); c.fill();
  win(c, 0, -176, true);
  c.restore();

  // harbour houses
  const house = (x, y, s, wall, roof, litWin) => {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = wall; rr(c, -62, -96, 124, 96, 5); c.fill();
    poly(c, [[-76, -92], [0, -158], [76, -92]], roof);
    poly(c, [[-76, -92], [0, -158], [76, -92], [58, -92], [0, -140], [-58, -92]], '#e8f2fc');
    win(c, -30, -56, litWin); win(c, 30, -56, true);
    c.fillStyle = '#4a3220'; rr(c, -13, -44, 26, 44, 4); c.fill();
    c.restore();
  };
  house(420, 706, 1.0, '#b85c50', '#33415e', true);
  // middle house window (difference: dark)
  house(566, 716, 0.92, '#d9a441', '#5d3a5e', !alt('housewin'));
  house(700, 706, 1.0, '#4a7a9e', '#8c3b34', true);
  house(838, 722, 0.86, '#7a9e5c', '#33415e', true);
  // dock + lanterns (difference: one lantern out)
  c.fillStyle = '#5d4630'; c.fillRect(300, 742, 620, 17);
  for (let i = 0; i < 9; i++) c.fillRect(322 + i * 74, 742, 13, 66);
  for (let i = 0; i < 6; i++) {
    const x = 348 + i * 108;
    line(c, x, 742, x, 686, '#3c2c1c', 6);
    const lit = !(alt('docklamp') && i === 3);
    if (lit) { c.save(); c.globalAlpha = 0.32; circ(c, x, 676, 34, '#ffd76b'); c.restore(); }
    ell(c, x, 676, 13, 16, 0, lit ? '#ffb84d' : '#6b7686');
    ell(c, x, 676 + 40, 16, 5, 0, lit ? 'rgba(255,200,100,0.45)' : 'rgba(120,140,170,0.3)');
  }

  // sailboat (difference: sail emblem)
  const bob = Math.sin(t * 1.3) * 6;
  c.save(); c.translate(486, 852 + bob); c.rotate(Math.sin(t * 1.3) * 0.02);
  line(c, 0, -196, 0, 6, '#6b4630', 8);
  poly(c, [[8, -190], [8, -18], [104, -18]], '#f6f2e8');
  poly(c, [[-8, -172], [-8, -18], [-84, -18]], '#e8e0cc');
  if (alt('sail')) { circ(c, 40, -92, 21, '#2e9ec4'); ell(c, 40, -92, 21, 8, 0, '#f6f2e8'); }
  else {
    c.fillStyle = '#e23b3b'; c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rad = i % 2 ? 11 : 26;
      const px = 40 + Math.cos(a) * rad, py = -92 + Math.sin(a) * rad;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath(); c.fill();
  }
  poly(c, [[0, -196], [44, -186 + Math.sin(t * 4) * 3], [0, -174]], '#ffd23b');
  poly(c, [[-116, 0], [122, 0], [88, 44], [-82, 44]], '#8c3b34');
  poly(c, [[-116, 0], [122, 0], [112, 16], [-104, 16]], '#a84a3e');
  circ(c, -52, 24, 9, '#ffd76b'); circ(c, 0, 24, 9, '#ffd76b'); circ(c, 52, 24, 9, '#ffd76b');
  c.restore();
  ell(c, 486, 920, 130, 13, 0, 'rgba(160,210,255,0.35)');

  // buoy (difference: stripes)
  c.save(); c.translate(782, 884 + Math.cos(t * 1.7) * 5);
  poly(c, [[-34, 26], [34, 26], [20, -34], [-20, -34]], alt('buoy') ? '#2e9e6b' : '#e23b3b');
  c.fillStyle = '#f6f2e8'; c.fillRect(-27, -8, 54, 15);
  line(c, 0, -34, 0, -62, '#6b4630', 6);
  circ(c, 0, -70, 11, '#ffd76b');
  c.save(); c.globalAlpha = 0.3; circ(c, 0, -70, 26, '#ffd76b'); c.restore();
  c.restore();

  // seal on ice (difference: present / gone)
  ell(c, 196, 902, 118, 30, 0, '#cfe4f6'); ell(c, 196, 892, 92, 24, 0, '#e8f2fc');
  if (!alt('seal')) {
    c.save(); c.translate(196, 862);
    ell(c, 0, 0, 62, 27, -0.12, '#8a9bb0');
    circ(c, 56, -20, 22, '#97a9bd');
    circ(c, 62, -26, 3.6, '#16233c'); circ(c, 74, -14, 3, '#16233c');
    curve(c, [[66, -8], [74, -4], [80, -9]], '#4a5a70', 3);
    poly(c, [[-58, -4], [-92, -24], [-86, 8]], '#7d90a6');
    ell(c, 18, 20, 24, 10, 0.5, '#7d90a6');
    for (const [dx, dy] of [[-30, -12], [2, -18], [30, -6]]) circ(c, dx, dy, 5, 'rgba(255,255,255,0.5)');
    c.restore();
  }
  // whale tail (difference: present / gone)
  if (!alt('whale')) {
    c.save(); c.translate(918, 806 + Math.sin(t * 0.9) * 5);
    curve(c, [[0, 60], [2, 6], [0, -34]], '#3c5a86', 30);
    poly(c, [[0, -30], [-66, -78], [-58, -22], [-16, -8]], '#46689a');
    poly(c, [[0, -30], [66, -78], [58, -22], [16, -8]], '#46689a');
    for (let i = 0; i < 5; i++)
      circ(c, -44 + i * 22, 58 + (i % 2) * 10, 6, 'rgba(200,230,255,0.8)');
    c.restore();
  }
  ell(c, 918, 876, 84, 12, 0, 'rgba(160,210,255,0.3)');
}

export const LEVELS = [
  {
    id: 'reef', name: 'Coral Cove', sub: 'Postcard I · the warm shallows', time: 150,
    draw: drawReef, accent: '#ffb03b',
    diffs: [
      { id: 'jelly', x: 138, y: 210, r: 74, label: 'the jellyfish changed colour' },
      { id: 'bubbles', x: 452, y: 196, r: 72, label: 'three bubbles in the ring vanished' },
      { id: 'turtle', x: 776, y: 238, r: 96, label: 'the turtle lost three shell spots' },
      { id: 'clown', x: 296, y: 392, r: 78, label: 'the clownfish lost its stripes' },
      { id: 'seahorse', x: 648, y: 612, r: 82, label: 'the seahorse turned teal' },
      { id: 'anemone', x: 902, y: 796, r: 72, label: 'the anemone closed up' },
      { id: 'starfish', x: 168, y: 884, r: 72, label: 'the starfish turned violet' },
      { id: 'chest', x: 352, y: 892, r: 82, label: 'the treasure chest shut' },
      { id: 'pearl', x: 548, y: 890, r: 74, label: 'the pearl is gone' },
    ],
  },
  {
    id: 'alpine', name: 'Pinepeak Village', sub: 'Postcard II · first snow', time: 160,
    draw: drawAlpine, accent: '#e23b3b',
    diffs: [
      { id: 'smoke', x: 640, y: 400, r: 84, label: 'two smoke rings are missing' },
      { id: 'cat', x: 430, y: 540, r: 66, label: 'the roof cat slipped away' },
      { id: 'window', x: 592, y: 668, r: 56, label: 'a cabin window went dark' },
      { id: 'pinecap', x: 268, y: 512, r: 66, label: 'the tall pine lost its snow cap' },
      { id: 'clock', x: 732, y: 606, r: 54, label: 'the clock tells a different time' },
      { id: 'flag', x: 366, y: 684, r: 62, label: 'the flag changed colour' },
      { id: 'lantern', x: 694, y: 758, r: 56, label: 'one lantern went out' },
      { id: 'scarf', x: 120, y: 852, r: 72, label: "the snowman's scarf turned violet" },
      { id: 'sled', x: 688, y: 918, r: 88, label: 'the sled was repainted blue' },
    ],
  },
  {
    id: 'oasis', name: 'Amber Oasis', sub: 'Postcard III · noon in the dunes', time: 170,
    draw: drawOasis, accent: '#ff9e2e',
    diffs: [
      { id: 'sunrays', x: 150, y: 150, r: 112, label: 'the sun lost four rays' },
      { id: 'tent', x: 330, y: 610, r: 96, label: 'the tent stripe turned blue' },
      { id: 'jar', x: 556, y: 716, r: 60, label: 'one clay jar turned blue' },
      { id: 'saddle', x: 734, y: 606, r: 78, label: 'the saddle blanket changed' },
      { id: 'dates', x: 714, y: 590, r: 84, label: 'the dates are gone from the palm' },
      { id: 'lily', x: 618, y: 866, r: 58, label: 'the lily flower turned white' },
      { id: 'peacock', x: 238, y: 862, r: 104, label: 'the peacock lost three tail eyes' },
      { id: 'cactus', x: 928, y: 726, r: 66, label: 'the cactus flower vanished' },
    ],
  },
  {
    id: 'harbour', name: 'Aurora Harbour', sub: 'Postcard IV · the long night', time: 180,
    draw: drawHarbour, accent: '#3fe8a8',
    diffs: [
      { id: 'stars', x: 330, y: 96, r: 62, label: 'a constellation star is missing' },
      { id: 'aurora', x: 500, y: 230, r: 110, label: 'the aurora ribbon turned pink' },
      { id: 'moon', x: 842, y: 150, r: 66, label: 'the moon became a crescent' },
      { id: 'lighthouse', x: 176, y: 520, r: 84, label: 'the lighthouse stripes turned blue' },
      { id: 'housewin', x: 536, y: 664, r: 54, label: 'a harbour window went dark' },
      { id: 'docklamp', x: 672, y: 676, r: 56, label: 'one dock lantern went out' },
      { id: 'sail', x: 526, y: 760, r: 66, label: 'the sail emblem changed' },
      { id: 'buoy', x: 782, y: 868, r: 62, label: 'the buoy turned green' },
      { id: 'seal', x: 196, y: 862, r: 84, label: 'the seal slipped into the sea' },
      { id: 'whale', x: 918, y: 770, r: 84, label: 'the whale tail sank away' },
    ],
  },
];
