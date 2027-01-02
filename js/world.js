// Llevant · mundo 3D a partir de map.json (datos © colaboradores de OpenStreetMap, ODbL)
// Ejes: x = este, z = sur, y = arriba. Unidades en metros. Origen: plaza Colón, playa de Daimús.
'use strict';
var T = THREE;
var W = {};                      // estado del mundo, compartido con los demás archivos
function rng(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function lin(hex) { return new T.Color(hex).convertSRGBToLinear(); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function angDiff(a, b) { var d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }

// ---------- acumulador de geometría ----------
function Buf() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
Buf.prototype.v = function (x, y, z, nx, ny, nz, c, u, w) {
  this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c.r, c.g, c.b); this.u.push(u || 0, w || 0);
  return this.p.length / 3 - 1;
};
Buf.prototype.quad = function (a, b, c, d) { this.i.push(a, b, c, a, c, d); };
Buf.prototype.geo = function () {
  var g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
  g.setIndex(this.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1));
  g.computeBoundingSphere();
  return g;
};
// caja orientada: centro, dirección (dx,dz) del lado largo
Buf.prototype.box = function (x, y, z, L, H, D, dx, dz, col, top) {
  var ax = dx * L / 2, az = dz * L / 2, bx = -dz * D / 2, bz = dx * D / 2, s = this;
  var P = [[-ax - bx, -az - bz], [ax - bx, az - bz], [ax + bx, az + bz], [-ax + bx, -az + bz]];
  var Ns = [[dz, -dx], [dx, dz], [-dz, dx], [-dx, -dz]];
  for (var k = 0; k < 4; k++) {
    var p = P[k], q = P[(k + 1) % 4], n = Ns[k];
    var a = s.v(x + p[0], y, z + p[1], n[0], 0, n[1], col), b = s.v(x + q[0], y, z + q[1], n[0], 0, n[1], col),
      c = s.v(x + q[0], y + H, z + q[1], n[0], 0, n[1], col), d = s.v(x + p[0], y + H, z + p[1], n[0], 0, n[1], col);
    s.i.push(a, c, b, a, d, c);
  }
  var t = P.map(function (p) { return s.v(x + p[0], y + H, z + p[1], 0, 1, 0, top || col); });
  s.i.push(t[0], t[2], t[1], t[0], t[3], t[2]);
};
// añade una BufferGeometry ya hecha
Buf.prototype.add = function (g, m, col) {
  var P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, b = this.p.length / 3, v = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(m), i;
  for (i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
    v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
    if (C) this.c.push(C.getX(i) * (col ? col.r : 1), C.getY(i) * (col ? col.g : 1), C.getZ(i) * (col ? col.b : 1)); else this.c.push(col.r, col.g, col.b);
    this.u.push(0, 0);
  }
  if (g.index) for (i = 0; i < g.index.count; i++) this.i.push(b + g.index.getX(i)); else for (i = 0; i < P.count; i++) this.i.push(b + i);
};

// ---------- texturas pintadas ----------
function canvas(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
function tex(c, rep) { var t = new T.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.encoding = T.sRGBEncoding; return t; }
function speckle(g, w, h, n, cols, r) { for (var i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(Math.random() * w, Math.random() * h, r * (1 + Math.random()), r * (1 + Math.random())); } }

// ---------- suelo: tipos ----------
// 0 urbano · 1 césped · 2 campo · 3 arena · 4 agua · 5 plaza · 6 pista deportiva · 7 aparcamiento
var GCOL = ['#cbbfae', '#86a653', '#a9a35a', '#ecd6a3', '#d9c391', '#e6cdb8', '#3f8f78', '#8f8c89'];

W.ground = function (x, z) {
  var B = W.map.box, i = Math.floor((x - B[0]) / W.gs), j = Math.floor((z - B[2]) / W.gs);
  if (i < 0 || j < 0 || i >= W.gw || j >= W.gh) return x > W.coastX(z) ? 4 : 2;
  return W.gd[j * W.gw + i];
};
W.coastX = function (z) {
  var C = W.map.coast, k = (z - C[0][1]) / (C[1][1] - C[0][1]), i = clamp(Math.floor(k), 0, C.length - 2), t = k - i;
  return lerp(C[i][0], C[i + 1][0], t);
};
W.height = function (x, z) {
  var d = x - W.coastX(z);
  if (d < -34) return 0;
  if (d < 6) return -0.95 * Math.pow((d + 34) / 40, 1.6);
  return -0.95 - (d - 6) * 0.055;
};
W.SEA = -0.62;

// ---------- rejilla de colisión y calles ----------
function Grid(s) { this.s = s; this.m = {}; }
Grid.prototype.put = function (x0, z0, x1, z1, o) { var s = this.s; for (var i = Math.floor(x0 / s); i <= Math.floor(x1 / s); i++) for (var j = Math.floor(z0 / s); j <= Math.floor(z1 / s); j++) { var k = i * 10007 + j; (this.m[k] || (this.m[k] = [])).push(o); } };
Grid.prototype.at = function (x, z) { return this.m[Math.floor(x / this.s) * 10007 + Math.floor(z / this.s)] || []; };

W.inPoly = function (P, x, z) { var c = false; for (var i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
var hit = { x: 0, z: 0, nx: 0, nz: 0, on: false };
// saca un círculo de los edificios
W.push = function (x, z, r) {
  hit.x = x; hit.z = z; hit.on = false;
  var L = W.bgrid.at(x, z);
  for (var q = 0; q < L.length; q++) {
    var b = L[q]; if (x < b.x0 - r || x > b.x1 + r || z < b.z0 - r || z > b.z1 + r) continue;
    var P = b.p, ins = W.inPoly(P, hit.x, hit.z), bd = 1e9, bx = 0, bz = 0;
    for (var i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
      var ex = P[i] - P[j], ez = P[i + 1] - P[j + 1], t = clamp(((hit.x - P[j]) * ex + (hit.z - P[j + 1]) * ez) / (ex * ex + ez * ez || 1), 0, 1);
      var cx = P[j] + ex * t, cz = P[j + 1] + ez * t, d = (cx - hit.x) * (cx - hit.x) + (cz - hit.z) * (cz - hit.z);
      if (d < bd) { bd = d; bx = cx; bz = cz; }
    }
    bd = Math.sqrt(bd);
    if (ins || bd < r) {
      var nx = (hit.x - bx) / (bd || 1), nz = (hit.z - bz) / (bd || 1); if (ins) { nx = -nx; nz = -nz; }
      hit.x = bx + nx * r; hit.z = bz + nz * r; hit.nx = nx; hit.nz = nz; hit.on = true;
    }
  }
  return hit;
};
W.blocked = function (x, z) { var L = W.bgrid.at(x, z); for (var i = 0; i < L.length; i++) if (W.inPoly(L[i].p, x, z)) return L[i]; return null; };
// vía más cercana: {w, d, x, z, dx, dz}
W.nearWay = function (x, z, driveOnly) {
  var L = W.wgrid.at(x, z), best = null, bd = 1e9;
  for (var i = 0; i < L.length; i++) {
    var s = L[i]; if (driveOnly && s.w.t !== 0) continue;
    var t = clamp(((x - s.x) * s.dx + (z - s.z) * s.dz), 0, s.l), px = s.x + s.dx * t, pz = s.z + s.dz * t, d = Math.hypot(x - px, z - pz);
    if (d - (s.w.n ? .2 : 0) < bd) { bd = d; best = { w: s.w, d: d, x: px, z: pz, dx: s.dx, dz: s.dz }; }
  }
  return best;
};
W.wayAt = function (w, s) { // punto a distancia s sobre la vía
  var P = w.p, L = w.L, i = 1; while (i < L.length - 1 && L[i] < s) i++;
  var t = clamp((s - L[i - 1]) / (L[i] - L[i - 1] || 1), 0, 1), k = i * 2, dx = P[k] - P[k - 2], dz = P[k + 1] - P[k - 1], l = Math.hypot(dx, dz) || 1;
  return { x: P[k - 2] + dx * t, z: P[k - 1] + dz * t, dx: dx / l, dz: dz / l };
};

// ---------- ruta sobre el grafo ----------
W.nearNode = function (x, z) { var N = W.map.N, b = 0, bd = 1e9; for (var i = 0; i < N.length; i++) { if (!W.adj[i]) continue; var d = (N[i][0] - x) * (N[i][0] - x) + (N[i][1] - z) * (N[i][1] - z); if (d < bd) { bd = d; b = i; } } return b; };
W.route = function (ax, az, bx, bz) {
  var N = W.map.N, e = W.nearNode(bx, bz), dist = {}, prev = {}, open = [], be = null, bd = 1e9;
  // se parte del tramo de calle más cercano, no del cruce más cercano
  W.map.E.forEach(function (q) { var p = N[q[0]], r = N[q[1]], dx = r[0] - p[0], dz = r[1] - p[1], t = clamp(((ax - p[0]) * dx + (az - p[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(p[0] + dx * t - ax, p[1] + dz * t - az); if (d < bd) { bd = d; be = q; } });
  [0, 1].forEach(function (k) { var n = be[k], d = Math.hypot(N[n][0] - ax, N[n][1] - az) * (be[2] && !k ? 3 : 1); dist[n] = d; open.push([d + Math.hypot(N[n][0] - N[e][0], N[n][1] - N[e][1]), n]); });
  while (open.length) {
    var m = 0; for (var i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i;
    var u = open.splice(m, 1)[0][1]; if (u === e) break; var A = W.adj[u];
    for (i = 0; i < A.length; i++) { var v = A[i].to, nd = dist[u] + A[i].l + (A[i].wrong ? A[i].l * 3 : 0); if (dist[v] === undefined || nd < dist[v] - .01) { dist[v] = nd; prev[v] = u; open.push([nd + Math.hypot(N[v][0] - N[e][0], N[v][1] - N[e][1]), v]); } }
  }
  var R = [[bx, bz]], c = e; while (c !== undefined) { R.push([N[c][0], N[c][1]]); c = prev[c]; } R.reverse(); return R;
};

// índice del primer punto de la ruta que queda por delante
W.onPath = function (R, x, z) { var b = 0, bd = Math.hypot(R[0][0] - x, R[0][1] - z) - .5; for (var i = 1; i < Math.min(R.length, 14); i++) { var p = R[i - 1], q = R[i], dx = q[0] - p[0], dz = q[1] - p[1], l = dx * dx + dz * dz || 1, t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / l, 0, 1), d = Math.hypot(p[0] + dx * t - x, p[1] + dz * t - z); if (d < bd) { bd = d; b = i; } } return b; };

// ---------- fachadas: textura en capas, 2×2 variantes por capa (cada vano ≈ 3,4 × 3 m) ----------
// alfa: 255 = pared (se tiñe con el color del edificio) · 128 = objeto · 0 = cristal
var LAY = { plain: 0, gable: 1, win: 2, terr: 3, brick: 4, tbal: 5, tbrick: 6, tdoor: 7, villa: 8, vdoor: 9, garage: 10, shop: 11, ind: 12, indoor: 13, modern: 14, fence: 15, cel: 16, shut: 17, panel: 18, raw: 19 };
function facadeArray() {
  var S = 512, n = 20, data = new Uint8Array(S * S * 4 * n), rd = rng(991), C = canvas(S, S, function () { }), K = canvas(S, S, function () { }), g = C.getContext('2d'), m = K.getContext('2d');
  function rc(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); m.fillStyle = '#808080'; m.fillRect(x, y, w, h); }
  function gl(x, y, w, h) { var q = g.createLinearGradient(x, y, x + w * .4, y + h); q.addColorStop(0, '#59696f'); q.addColorStop(.5, '#39464c'); q.addColorStop(1, '#262f34'); g.fillStyle = q; g.fillRect(x, y, w, h); m.fillStyle = '#000'; m.fillRect(x, y, w, h); }
  function sh(x, y, w, h, a) { g.fillStyle = 'rgba(25,22,30,' + a + ')'; g.fillRect(x, y, w, h); }
  function slats(x, y, w, h, c) { rc(x, y, w, h, c); for (var i = 0; i < h; i += 5) { sh(x, y + i + 3, w, 1.5, .28); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, y + i, w, 1); } }
  function window1(x, y, w, h, fr, down, sc, sill) { // hueco con persiana, marco y alféizar
    sh(x - 3, y - 4, w + 6, h + 7, .3); gl(x, y, w, h); if (rd() < .6) { g.fillStyle = 'rgba(235,230,218,.42)'; g.fillRect(x + 3, y, w * .3, h); g.fillRect(x + w * .72, y, w * .25, h); }
    g.strokeStyle = m.strokeStyle = fr; g.lineWidth = 5; g.strokeRect(x + 2, y + 2, w - 4, h - 4); g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.stroke(); m.strokeStyle = '#808080'; m.lineWidth = 5; m.strokeRect(x + 2, y + 2, w - 4, h - 4); m.beginPath(); m.moveTo(x + w / 2, y); m.lineTo(x + w / 2, y + h); m.stroke();
    if (down > 0) slats(x + 2, y, w - 4, h * down, sc); sh(x, y, w, 7, .45); sh(x, y, 4, h, .3); if (sill) { rc(x - 7, y + h, w + 14, 7, '#d8d2c6'); sh(x - 5, y + h + 7, w + 10, 6, .22); }
  }
  function rail(x, y, w, h, c) { rc(x, y, w, 4, c); rc(x, y + h - 4, w, 4, c); for (var i = 0; i <= w; i += 9) rc(x + i, y, 2.4, h, c); sh(x + 3, y + 6, w, 3, .15); }
  function bricks(x0, y0, w, h) { var c = ['#a5644a', '#96563f', '#b3745a', '#8b4f3b', '#ad6a50']; for (var y = 0; y < h; y += 7) for (var x = (y / 7 % 2) * -11; x < w; x += 22) { g.fillStyle = c[Math.floor(rd() * 5)]; g.fillRect(x0 + Math.max(0, x), y0 + y, Math.min(20.5, w - x, x + 20.5), 5.7); } }
  function wall(st) { g.fillStyle = '#f1efec'; g.fillRect(0, 0, 256, 256); m.fillStyle = '#fff'; m.fillRect(0, 0, 256, 256); for (var i = 0; i < 500; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.25)' : 'rgba(110,100,90,.07)'; g.fillRect(rd() * 256, rd() * 256, 1 + rd() * 3, 1 + rd() * 3); } if (st) for (i = 0; i < st; i++) { var x = rd() * 256, q = g.createLinearGradient(0, 0, 0, 90 + rd() * 120); q.addColorStop(0, 'rgba(95,85,75,.14)'); q.addColorStop(1, 'rgba(95,85,75,0)'); g.fillStyle = q; g.fillRect(x, 0, 5 + rd() * 22, 220); } }
  function slab() { g.fillStyle = 'rgba(80,72,66,.18)'; g.fillRect(0, 0, 256, 3); g.fillRect(0, 254, 256, 2); }
  function ac(x, y) { rc(x, y, 50, 34, '#dcdcd6'); g.fillStyle = '#8d9190'; g.beginPath(); g.arc(x + 19, y + 17, 12, 0, 7); g.fill(); g.strokeStyle = '#c9c9c4'; g.lineWidth = 1; for (var i = 1; i < 4; i++) { g.beginPath(); g.arc(x + 19, y + 17, i * 3.4, 0, 7); g.stroke(); } sh(x, y + 34, 50, 6, .3); }
  function roll(x, y, w, h, c) { sh(x - 4, y - 4, w + 8, h + 4, .35); rc(x, y, w, h, c); for (var i = 0; i < h; i += 22) { sh(x, y + i + 20, w, 2, .25); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x, y + i, w, 1.5); } sh(x, y, w, 9, .4); }
  function door(x, y, w, h, c) { sh(x - 4, y - 4, w + 8, h + 4, .4); rc(x, y, w, h, c); sh(x + 7, y + 10, w - 14, h * .36, .22); sh(x + 7, y + h * .5, w - 14, h * .38, .22); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 9, y + 12, w - 18, 2); rc(x + w - 12, y + h * .47, 5, 9, '#c9b98a'); sh(x, y, w, 8, .45); }
  function plinth(h, c) { g.fillStyle = c; g.fillRect(0, 256 - h, 256, h); m.fillStyle = '#808080'; m.fillRect(0, 256 - h, 256, h); for (var i = 0; i < 4; i++) sh(i * 64 + 62, 256 - h, 1.6, h, .28); sh(0, 256 - h, 256, 2, .3); speckleM(h); }
  function speckleM(h) { for (var i = 0; i < 130; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.12)' : 'rgba(30,20,20,.13)'; g.fillRect(rd() * 256, 256 - rd() * h, 2, 2); } }
  var W2 = '#f3f2ee', AL = '#c8ccce', WD = '#6b4630';
  var P = [
    function () { wall(5); slab(); },
    function (v) { wall(6); slab(); if (v !== 1) window1(v === 0 ? 150 : 60, 84, 62, 74, W2, v === 2 ? .5 : .15, '#e4dfd2', true); },
    function (v) { wall(2); slab(); window1(58, 62, 140, 118, v % 2 ? AL : W2, [.25, 0, .62, 1][v], v === 3 ? '#cfc8b8' : '#eae6db', true); if (v === 1) ac(18, 196); },
    function (v) { wall(1); sh(0, 0, 256, 256, .13); sh(0, 0, 256, 34, .3); sh(20, 24, 216, 232, .22); gl(24, 30, 208, 226); g.strokeStyle = W2; g.lineWidth = 6; m.strokeStyle = '#808080'; m.lineWidth = 6; [24, 93, 162].forEach(function (x) { g.strokeRect(x, 30, 69, 224); m.strokeRect(x, 30, 69, 224); }); g.fillStyle = 'rgba(238,232,220,.5)'; g.fillRect(28, 34, [60, 128, 20, 0][v], 220); if (v === 2) slats(24, 30, 208, 120, '#eae6db'); if (v === 3) slats(24, 30, 208, 222, '#e2ddd0'); sh(24, 30, 208, 16, .4); },
    function (v) { wall(0); bricks(0, 0, 256, 256); m.fillStyle = '#808080'; m.fillRect(0, 0, 256, 256); rc(0, 0, 256, 20, '#e6e0d4'); sh(0, 20, 256, 5, .3); window1(62, 72, 132, 112, v % 2 ? AL : W2, [.3, .7, 0, 1][v], '#e7e2d6', true); },
    function (v) { wall(3); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, 238, 256, 18); sh(0, 236, 256, 3, .25); var x = 78; rc(x - 9, 26, 118, 214, 'rgba(255,255,255,.55)'); if (v % 2) { gl(x, 34, 100, 206); slats(x, 34, 100, v === 1 ? 90 : 206, v === 1 ? '#8a6a48' : '#5c4632'); } else { door(x, 34, 49, 206, WD); door(x + 51, 34, 49, 206, WD); if (v === 2) { gl(x + 9, 50, 32, 96); gl(x + 60, 50, 32, 96); } } rc(x - 26, 236, 152, 9, '#cfc6b4'); sh(x - 24, 245, 148, 8, .3); rail(x - 24, 150, 148, 88, '#2b2a2c'); },
    function (v) { wall(0); bricks(0, 0, 256, 256); m.fillStyle = '#808080'; m.fillRect(0, 0, 256, 256); window1(38, 54, 180, 186, W2, [.35, .1, .8, .5][v], '#efece4', false); rc(0, 236, 256, 14, '#d9cdbb'); sh(0, 250, 256, 6, .35); rail(10, 158, 236, 80, '#4b4a4c'); },
    function (v) { wall(4); plinth(66, ['#a89c8d', '#8f8378', '#b7a999', '#9d7f6b'][v]); if (v === 0) { door(30, 52, 82, 204, WD); window1(152, 82, 72, 104, '#5a4030', .4, '#7d6045', true); for (var i = 0; i < 8; i++) rc(150 + i * 10.4, 78, 2.6, 112, '#262528'); } else if (v === 1) roll(34, 50, 188, 206, '#e8e6e0'); else if (v === 2) { door(134, 48, 92, 208, '#4a3426'); rc(136, 50, 88, 206, '#a38f6c'); for (i = 0; i < 206; i += 4) sh(136, 50 + i, 88, 1.6, .3); window1(28, 84, 66, 98, W2, .5, '#e6e0d2', true); } else { roll(24, 56, 130, 200, '#7a5236'); door(178, 60, 60, 196, '#5b3b28'); } },
    function (v) { wall(2); if (v < 3) { window1(70, 66, 112, 104, v % 2 ? '#4d4a48' : W2, [.5, .1, .9][v], v === 1 ? '#5d564f' : '#ded8ca', true); } if (v === 0) { rc(60, 50, 132, 6, '#e9e6de'); } },
    function (v) { wall(3); plinth(26, '#c7bba8'); if (v === 0) window1(54, 60, 148, 120, '#54504c', .55, '#665f57', true); else if (v === 1) { door(88, 46, 82, 210, '#7a4d30'); rc(66, 30, 126, 10, '#b0694a'); sh(66, 40, 126, 10, .35); } else if (v === 2) { gl(28, 44, 200, 212); g.strokeStyle = W2; g.lineWidth = 6; m.strokeStyle = '#808080'; m.lineWidth = 6;[28, 128].forEach(function (x) { g.strokeRect(x, 44, 100, 210); m.strokeRect(x, 44, 100, 210); }); sh(28, 44, 200, 20, .4); } else { window1(40, 74, 82, 96, W2, .2, '#e5e0d3', true); for (var i = 0; i < 9; i++) rc(38 + i * 10.4, 70, 2.6, 104, '#f0eee8'); ac(158, 190); } },
    function (v) { wall(3); sh(0, 0, 256, 20, .3); plinth(22, '#9a9088'); if (v < 2) roll(16, 48, 224, 208, v ? '#d8d5cd' : '#a9b0b3'); else if (v === 2) { sh(10, 40, 236, 216, .55); rc(20, 40, 14, 216, '#d9d4ca'); gl(50, 56, 90, 200); door(158, 56, 70, 200, '#8c9498'); } else { roll(16, 48, 110, 208, '#c9c4b8'); door(158, 60, 66, 196, '#6d7479'); } },
    function (v) { wall(0); rc(0, 0, 256, 48, ['#2f4b5c', '#7d3b2f', '#e8e2d4', '#3d5b48'][v]); sh(0, 48, 256, 6, .4); gl(8, 54, 240, 202); g.strokeStyle = AL; g.lineWidth = 6; m.strokeStyle = '#808080'; m.lineWidth = 6;[8, 88, 168].forEach(function (x) { g.strokeRect(x, 54, 80, 200); m.strokeRect(x, 54, 80, 200); }); g.fillStyle = 'rgba(255,214,150,.22)'; g.fillRect(12, 90, 232, 120); for (var i = 0; i < 9; i++) { g.fillStyle = ['rgba(200,120,80,.5)', 'rgba(230,220,200,.5)', 'rgba(70,110,120,.5)'][i % 3]; g.fillRect(16 + i * 25, 176 + rd() * 20, 18, 60); } },
    function () { wall(6); g.fillStyle = '#d9dcdd'; for (var i = 0; i < 32; i++) { sh(i * 8, 0, 3, 256, .1); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(i * 8 + 4, 0, 2, 256); } sh(0, 126, 256, 2, .2); },
    function (v) { wall(5); for (var i = 0; i < 32; i++) sh(i * 8, 0, 3, 256, .1); plinth(40, '#a9a7a2'); if (v < 2) roll(20, 40, 216, 216, v ? '#8fa0a8' : '#c4c6c4'); else if (v === 2) window1(40, 60, 176, 70, AL, 0, '#ccc', true); },
    function (v) { wall(0); sh(0, 0, 256, 4, .25); if (v === 3) return; rc(20, 34, 216, 210, '#3b3d40'); gl(26, 40, 204, 198); rc(126, 40, 5, 198, '#33363a'); if (v === 1) slats(26, 40, 100, 198, '#70675d'); g.fillStyle = 'rgba(235,230,220,.28)'; g.fillRect(140, 42, 60, 194); sh(26, 40, 204, 18, .4); },
    function (v) { // muro de parcela: 0 celosía, 1 balaustrada blanca, 2 bloque con seto, 3 celosía con seto
      if (v > 1) { g.fillStyle = '#35502b'; g.fillRect(0, 0, 256, 140); m.fillStyle = '#808080'; m.fillRect(0, 0, 256, 140); for (var i = 0; i < 1500; i++) { g.fillStyle = ['#2c4524', '#446637', '#5a7d45', '#3a5a2f'][i % 4]; g.fillRect(rd() * 256, rd() * 130, 5, 4); } }
      else { g.fillStyle = '#6f675c'; g.fillRect(0, 0, 256, 140); m.fillStyle = '#808080'; m.fillRect(0, 0, 256, 140); for (i = 0; i < 300; i++) { g.fillStyle = i % 3 ? '#59614a' : '#7d7466'; g.fillRect(rd() * 256, rd() * 140, 6, 5); } }
      if (v === 1) { rc(0, 0, 256, 16, '#f4f1ea'); rc(0, 112, 256, 12, '#f4f1ea'); for (i = 0; i < 12; i++) { rc(i * 21.4 + 3, 14, 12, 100, '#f4f1ea'); sh(i * 21.4 + 12, 16, 3, 96, .2); } }
      else if (v !== 2) { g.strokeStyle = '#e6d8bd'; m.strokeStyle = '#808080'; g.lineWidth = m.lineWidth = 7; for (var a = 0; a < 5; a++) for (var c = 0; c < 2; c++) { var x = a * 51.2, y = 14 + c * 52; [g, m].forEach(function (q) { q.strokeRect(x + 1, y + 1, 49, 50); q.beginPath(); q.arc(x, y, 25, 0, 1.571); q.stroke(); q.beginPath(); q.arc(x + 51, y, 25, 1.571, 3.142); q.stroke(); q.beginPath(); q.arc(x, y + 52, 25, -1.571, 0); q.stroke(); q.beginPath(); q.arc(x + 51, y + 52, 25, 3.142, 4.712); q.stroke(); }); } rc(0, 0, 256, 14, '#efe3cb'); sh(0, 14, 256, 4, .25); }
      else rc(0, 116, 256, 8, '#f2e9d8');
      g.fillStyle = '#eadfca'; g.fillRect(0, 124, 256, 132); m.fillStyle = '#fff'; m.fillRect(0, 124, 256, 132); for (j = 0; j < 4; j++) { sh(0, 126 + j * 32, 256, 2, .2); for (i = 0; i < 4; i++) { sh(i * 64 + (j % 2) * 32, 126 + j * 32, 2, 32, .2); if (rd() < .5) sh(i * 64 + (j % 2) * 32, 126 + j * 32, 64, 32, rd() * .1); } } var j; sh(0, 238, 256, 18, .12);
    },
    function () { // celosía cerámica de escalera
      wall(0); g.fillStyle = '#4a433c'; g.fillRect(28, 0, 200, 256); m.fillStyle = '#808080'; m.fillRect(28, 0, 200, 256); g.fillStyle = '#fff'; m.fillStyle = '#fff'; for (var i = 0; i < 6; i++) for (var j = 0; j < 7; j++) { var x = 28 + i * 33.4, y = j * 36.6;[g, m].forEach(function (q) { q.strokeStyle = q === g ? '#f1ece2' : '#fff'; q.lineWidth = 6; q.strokeRect(x, y, 33, 36); q.beginPath(); q.arc(x + 16.5, y + 18, 11, 0, 7); q.stroke(); }); }
    },
    function (v) { wall(3); slab(); window1(66, 66, 118, 112, '#4a1f22', [1, .5, 1, .85][v], '#7a2a2e', true); if (v === 1) ac(10, 200); },
    function (v) { wall(0); window1(18, 60, 96, 140, W2, [.5, 1, .2, .7][v], '#eae6db', false); for (var j = 0; j < 22; j++) for (var i = 0; i < 9; i++) { g.fillStyle = ['#7fb4b8', '#8cc0c1', '#72a8ae', '#97c8c6'][Math.floor(rd() * 4)]; g.fillRect(140 + i * 11.6, j * 11.6, 10.4, 10.4); } m.fillStyle = '#808080'; m.fillRect(138, 0, 108, 256); },
    function (v) { // obra parada: ladrillo visto y huecos sin carpintería
      wall(0); bricks(0, 0, 256, 256); m.fillStyle = '#808080'; m.fillRect(0, 0, 256, 256); rc(0, 0, 256, 26, '#b9b3a8'); sh(0, 26, 256, 4, .3); g.fillStyle = '#1f1b19'; g.fillRect(70, 74, 110, v % 2 ? 182 : 104); sh(70, 74, 110, 12, .5); g.fillStyle = 'rgba(255,240,220,.08)'; g.fillRect(150, 86, 30, 90); rc(66, 64, 118, 10, '#a9a298');
    }
  ];
  P.forEach(function (f, k) {
    for (var v = 0; v < 4; v++) { [g, m].forEach(function (c) { c.save(); c.beginPath(); c.rect((v % 2) * 256, (v >> 1) * 256, 256, 256); c.clip(); c.translate((v % 2) * 256, (v >> 1) * 256); }); f(v); g.restore(); m.restore(); }
    var a = g.getImageData(0, 0, S, S).data, b = m.getImageData(0, 0, S, S).data, o = k * S * S * 4;
    // cada variante se guarda con la fila inferior primero
    for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) { var sy = y < 256 ? 255 - y : 767 - y, i = (sy * S + x) * 4, j = o + (y * S + x) * 4; data[j] = a[i]; data[j + 1] = a[i + 1]; data[j + 2] = a[i + 2]; data[j + 3] = b[i]; }
  });
  var t = new T.DataTexture2DArray(data, S, S, n); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function facadeMat() {
  var m = new T.MeshLambertMaterial({ vertexColors: true }), U = W.facU = { fa: { value: facadeArray() }, nt: { value: 0 }, skT: W.skyU.top, skH: W.skyU.hor, sD: W.skyU.sun, sC: W.skyU.sunC };
  m.onBeforeCompile = function (s) {
    for (var k in U) s.uniforms[k] = U[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aL;varying vec2 vF;varying vec2 vL;varying vec3 vP;varying vec3 vN2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=uv;vL=aL;vP=position;vN2=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vF;varying vec2 vL;varying vec3 vP;varying vec3 vN2;uniform highp sampler2DArray fa;uniform float nt;uniform vec3 skT,skH,sD,sC;float hh(vec2 q){q=fract(q*vec2(.1031,.1130));q+=dot(q,q.yx+33.33);return fract((q.x+q.y)*q.x);}')
      .replace('#include <map_fragment>', 'vec2 vl=floor(vL+.5),cl=floor(vF),fr=vF-cl;float rn=abs(vl.x-15.)<.5?hh(vec2(vl.y*3.7,2.)):hh(cl+vl.y*17.+vl.x*3.);vec2 qd=vec2(step(.5,rn),step(.5,fract(rn*7.31)));vec4 tx=textureGrad(fa,vec3((qd+clamp(fr,.004,.996))*.5,vl.x),dFdx(vF)*.5,dFdy(vF)*.5);tx.rgb=pow(tx.rgb,vec3(2.2));float wl=smoothstep(.72,.96,tx.a),gs=1.-smoothstep(.12,.4,tx.a);diffuseColor.rgb=tx.rgb*mix(vec3(1.),vColor,wl)*mix(.72,1.,smoothstep(0.,1.5,vP.y));')
      .replace('#include <color_fragment>', '')
      .replace('#include <envmap_fragment>', 'float zz=1./gl_FragCoord.w,bk=(1.-smoothstep(14.,55.,zz))*(1.-gs);if(bk>0.){float lu=dot(tx.rgb,vec3(.3,.6,.1));vec3 px=dFdx(vP),py=dFdy(vP),bn=normalize(vN2),r1=cross(py,bn),r2=cross(bn,px);float de=dot(px,r1);vec3 gr=sign(de)*(dFdx(lu)*r1+dFdy(lu)*r2)*.03;vec3 pn=normalize(max(abs(de),1e-6)*bn-gr);outgoingLight*=clamp(1.+(dot(pn,sD)-dot(bn,sD))*1.1*bk,.72,1.3);}vec3 V3=normalize(vP-cameraPosition),N3=normalize(vN2),R3=reflect(V3,N3);vec3 sk=mix(skH,skT,clamp(R3.y*1.4+.12,0.,1.));sk=mix(sk*.32,sk,smoothstep(-.08,.06,R3.y));float fz=.2+.65*pow(1.-abs(dot(V3,N3)),3.);outgoingLight=mix(outgoingLight,sk,gs*fz)+sC*gs*pow(max(dot(R3,sD),0.),220.)*2.5;float li=step(.58,fract(rn*13.7+vl.y*.37));outgoingLight+=vec3(1.,.66,.32)*(gs+.12*(1.-gs)*(1.-wl))*li*nt*.75;');
  }; return m;
}

// ---------- vegetación: hojas recortadas, no volúmenes lisos ----------
function vegAtlas() {
  return tex(canvas(1024, 1024, function (g) {
    var r = rng(77);
    function leaves(ox, oy, cols, n, L, wd, fruit) { for (var i = 0; i < n; i++) { var a = r() * 6.283, d = Math.sqrt(r()) * 225 * (.82 + .18 * Math.sin(a * 5 + ox)), x = ox + 256 + Math.cos(a) * d, y = oy + 256 + Math.sin(a) * d; g.save(); g.translate(x, y); g.rotate(r() * 6.283); var c = cols[Math.min(cols.length - 1, Math.floor(i / n * cols.length + r() * .9))]; g.fillStyle = c; g.beginPath(); g.moveTo(-L, 0); g.quadraticCurveTo(0, -wd, L, 0); g.quadraticCurveTo(0, wd, -L, 0); g.fill(); g.strokeStyle = 'rgba(255,255,220,.13)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); g.stroke(); g.restore(); } if (fruit) for (i = 0; i < 9; i++) { x = ox + 90 + r() * 330; y = oy + 90 + r() * 330; q = g.createRadialGradient(x - 4, y - 4, 1, x, y, 13); q.addColorStop(0, '#ffc060'); q.addColorStop(1, '#d9690f'); g.fillStyle = q; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); } } var q;
    leaves(0, 0, ['#4c5b3c', '#61734a', '#76895a', '#8fa069', '#a7b57c'], 1700, 17, 8); leaves(512, 0, ['#38492b', '#465c34', '#58703f', '#6b834b', '#7f965b'], 1300, 21, 13, true);
    // hoja de palmera
    g.save(); g.translate(0, 512); for (var i = 0; i < 84; i++) { var x = 14 + i * 5.85, l = 118 * Math.sin(Math.min(1, (i + 6) / 28) * 1.57) * (1 - Math.pow(i / 90, 4)); [-1, 1].forEach(function (s) { g.strokeStyle = ['#66794a', '#758955', '#566a3d', '#869762'][(i + (s + 1)) % 4]; g.lineWidth = 3.1; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + 26, 128 + s * l * .6, x + 48, 128 + s * l); g.stroke(); }); } g.strokeStyle = '#b3aa72'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 128); g.lineTo(508, 128); g.stroke(); g.restore();
    // corteza
    g.fillStyle = '#8b7a66'; g.fillRect(512, 512, 512, 512); for (i = 0; i < 64; i++) { g.fillStyle = i % 2 ? 'rgba(60,45,35,.34)' : 'rgba(225,205,180,.2)'; g.fillRect(512, 512 + i * 8 + r() * 3, 512, 3); } for (i = 0; i < 900; i++) { g.fillStyle = i % 2 ? 'rgba(50,38,30,.25)' : 'rgba(230,215,190,.2)'; g.fillRect(512 + r() * 512, 512 + r() * 512, 3, 9); }
    // mata seca
    g.save(); g.translate(0, 768); for (i = 0; i < 110; i++) { g.strokeStyle = ['#8f9062', '#767d4c', '#a0976f', '#626e40'][i % 4]; g.lineWidth = 3; var bx = 256 + (r() - .5) * 150; g.beginPath(); g.moveTo(bx, 254); g.quadraticCurveTo(bx + (r() - .5) * 60, 130, bx + (r() - .5) * 420, 20 + r() * 130); g.stroke(); } g.restore();
  }));
}
function cards(kind, sd) { // copa de tarjetas orientadas hacia fuera, radio 1
  var B = new Buf(), r = rng(sd), w = new T.Color(1, 1, 1), ux = kind === 'orange' ? .5 : 0; if (kind === 'bush') kind = 'orange'; var n = kind === 'orange' ? 13 : 20, up = new T.Vector3(0, 1, 0), th = kind === 'orange' ? .12 : 1.35;
  if (kind === 'tree') for (var k = 0; k < 6; k++) { var a = k * 1.047, b = a + 1.047, q = [[a, 0, .075], [b, 0, .075], [b, 2, .045], [a, 2, .045]].map(function (e) { return B.v(Math.cos(e[0]) * e[2], e[1], Math.sin(e[0]) * e[2], Math.cos(e[0]), .1, Math.sin(e[0]), w, .75 + e[0] * .03, .02 + e[1] * .2); }); B.i.push(q[0], q[2], q[1], q[0], q[3], q[2]); }
  for (var i = 0; i < n; i++) {
    var y = 1 - (i + .5) / n * (kind === 'orange' ? 1.75 : 1.8), ra = Math.sqrt(Math.max(0, 1 - y * y)), an = i * 2.4 + r() * .5, d = new T.Vector3(Math.cos(an) * ra, y, Math.sin(an) * ra), c = d.clone().multiplyScalar(.52), s = .66 + r() * .16, f = d.clone().add(new T.Vector3(r() - .5, r() - .5, r() - .5).multiplyScalar(.9)).normalize(), t = new T.Vector3().crossVectors(Math.abs(f.y) > .95 ? new T.Vector3(1, 0, 0) : up, f).normalize(), u = new T.Vector3().crossVectors(f, t), sy = kind === 'orange' ? .86 : .8, cy = th + (kind === 'orange' ? .72 : .78);
    var id = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (q) { var p = c.clone().addScaledVector(t, q[0] * s).addScaledVector(u, q[1] * s), nn = p.clone().normalize(), dk = .62 + .38 * clamp((nn.y + .75) / 1.5, 0, 1); return B.v(p.x, cy + p.y * sy, p.z, nn.x, nn.y + .25, nn.z, new T.Color(dk, dk, dk), ux + (q[0] + 1) * .25, .5 + (q[1] + 1) * .25); }); B.i.push(id[0], id[1], id[2], id[0], id[2], id[3]);
  }
  return B.geo();
}
function palmGeo() {
  var B = new Buf(), w = new T.Color(1, 1, 1), H = 7, i, j, bend = function (y) { return Math.sin(y / H * 1.3) * .35; };
  for (i = 0; i <= 6; i++) for (j = 0; j <= 7; j++) { var a = j / 7 * 6.283, r = .2 - i * .011 + (i === 0 ? .12 : i === 6 ? .1 : 0); B.v(Math.cos(a) * r + bend(i / 6 * H), i / 6 * H, Math.sin(a) * r, Math.cos(a), 0, Math.sin(a), w, .55 + j * .05, .02 + i * .075); if (i && j) { var p = (i - 1) * 8 + j; B.i.push(p - 1, p + 8, p, p - 1, p + 7, p + 8); } }
  var ox = bend(H), n = 34;
  for (i = 0; i < n; i++) { var an = i * 2.4, lv = i / n, el = 1.25 - lv * 1.85, L = 2.5 + (i % 3) * .2, dx = Math.cos(an), dz = Math.sin(an), pr = null, x = 0, y = H + .1, e = el, dry = lv > .86 ? new T.Color(.95, .72, .5) : new T.Color(1, 1, 1).multiplyScalar(.75 + .25 * (1 - lv)); for (j = 0; j <= 4; j++) { var u = .004 + j / 4 * .49, hw = .5, row = [-1, 0, 1].map(function (s) { return B.v(ox + dx * x - dz * hw * s, y - Math.abs(s) * .3, dz * x + dx * hw * s, dx * .3, .9, dz * .3, dry, u, .375 + s * .12); }); if (pr) B.i.push(pr[0], pr[1], row[1], pr[0], row[1], row[0], pr[1], pr[2], row[2], pr[1], row[2], row[1]); pr = row; x += Math.cos(e) * L / 4; y += Math.sin(e) * L / 4; e -= .42; } }
  return B.geo();
}
function washGeo() { // Washingtonia: tronco altísimo y fino, copa pequeña de abanicos y faldón seco
  var B = new Buf(), w = new T.Color(1, 1, 1), H = 12.5, i, j; for (i = 0; i <= 5; i++) for (j = 0; j <= 7; j++) { var a = j / 7 * 6.283, r = [.3, .2, .17, .15, .15, .24][i]; B.v(Math.cos(a) * r + Math.sin(i * .5) * .18, i / 5 * H, Math.sin(a) * r, Math.cos(a), 0, Math.sin(a), w, .52 + j * .065, i * .19 + .01); if (i && j) { var p = (i - 1) * 8 + j; B.i.push(p - 1, p + 8, p, p - 1, p + 7, p + 8); } }
  var ox = Math.sin(2.5) * .18; for (i = 0; i < 30; i++) { var an = i * 2.4, lv = i / 30, el = 1.35 - lv * 2.35, L = 1.05, s = .82, dx = Math.cos(an) * Math.cos(el), dz = Math.sin(an) * Math.cos(el), dy = Math.sin(el), c = [ox + dx * L, H + .1 + dy * L, dz * L], t = [-Math.sin(an), 0, Math.cos(an)], u = [dx, dy, dz], col = lv > .72 ? new T.Color(.95, .72, .48) : new T.Color(1, 1, 1).multiplyScalar(.72 + .28 * (1 - lv)); var id = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (q) { return B.v(c[0] + t[0] * q[0] * s + u[0] * q[1] * s, c[1] + u[1] * q[1] * s - Math.abs(q[0]) * .12, c[2] + t[2] * q[0] * s + u[2] * q[1] * s, dx * .4, .8, dz * .4, col, (q[0] + 1) * .245 + .005, .5 + (q[1] + 1) * .245); }); B.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); } return B.geo();
}
function washTex() { return tex(canvas(512, 512, function (g) { for (var i = 0; i < 34; i++) { var a = -Math.PI / 2 + (i - 16.5) * .145, l = 232 - Math.abs(i - 16.5) * 3.4; g.strokeStyle = ['#8fa566', '#9db272', '#7f9459', '#adbf80'][i % 4]; g.lineWidth = 8; g.beginPath(); g.moveTo(128, 236); g.lineTo(128 + Math.cos(a) * l * .5, 236 + Math.sin(a) * l * .72); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(128 + Math.cos(a) * l * .5, 236 + Math.sin(a) * l * .72); g.lineTo(128 + Math.cos(a) * l * .56, 236 + Math.sin(a) * l * .97 + 5); g.stroke(); } g.strokeStyle = '#a8a068'; g.lineWidth = 6; g.beginPath(); g.moveTo(128, 256); g.lineTo(128, 224); g.stroke(); g.fillStyle = '#8d7c6a'; g.fillRect(256, 0, 256, 512); for (i = 0; i < 70; i++) { g.fillStyle = i % 2 ? 'rgba(60,45,35,.3)' : 'rgba(225,205,180,.2)'; g.fillRect(256, i * 7.4, 256, 2.5); } })); }
function tuftGeo() { var B = new Buf(), w = new T.Color(1, 1, 1); for (var k = 0; k < 3; k++) { var a = k * 1.047, c = Math.cos(a), s = Math.sin(a), q = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(function (e) { return B.v(c * e[0] * .55, e[1] * .62, s * e[0] * .55, 0, 1, 0, w, .01 + (e[0] + 1) * .24, .004 + e[1] * .24); }); B.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); } return B.geo(); }

// Fichas de fachada. c pared · b antepecho/forjado · r barandilla (0-3 barrotes, 4 antepecho macizo, 5 macizo con pasamanos, 6 vidrio, -1 sin nada)
// tw torre de escalera (color) con su capa · pl zócalo · win ventana · rnd esquinas curvas · seg balcones sueltos · perg pérgola en cubierta
var FICHA = {
  rot: { c: '#f6f5f1', b: '#fbfaf6', r: 5, rnd: 1 }, pin: { c: '#f7f7f5', b: '#f2f2ef', r: 5, tw: '#8c9094', twl: 'cel' }, nay: { c: '#8b8867', b: '#efe9dc', r: 0, br: 1 },
  art: { c: '#f8f7f3', b: '#f3f1ea', r: 6, seg: 1 }, gal: { c: '#e9dfc9', b: '#c9c3b8', r: 6, pl: '#494d55', tw: '#e9dfc9', twl: 'cel' }, cb1: { c: '#efcfa3', b: '#f7f1e4', r: 1, tw: '#a98a6a', twl: 'cel' },
  cb7: { c: '#7d4638', b: '#efe9df', r: 0 }, cb6: { c: '#b99a86', b: '#efe8dc', r: 0 }, cb8: { c: '#f2ecdc', b: '#a9b8dc', r: 5, pl: '#8fa3cf' }, mar: { c: '#f5efdc', b: '#fbf8ef', r: 5, rnd: 1, seg: 1, tw: '#ffffff', twl: 'panel', win: 'panel' },
  agu: { c: '#e0d5bf', b: '#e9e0cd', r: 3 }, fin: { c: '#d8cbb0', b: '#e2d6bd', r: 3, seg: 1, arc: 1 }, oc: { c: '#e2b357', b: '#f0e4c6', r: 0 }, pea: { c: '#e6d2b0', b: '#ecdcbf', r: 5, rnd: 1, seg: 1 },
  whb: { c: '#f9f9f7', b: '#a7c4cf', r: 1, seg: 1 }, och: { c: '#d9a648', b: '#e6bd6a', r: 3 }, ocd: { c: '#dba84c', b: '#e7c078', r: 3 }, obra: { c: '#b06a4c', b: '#b9b3a8', r: -1, up: 'raw', gr: 'raw' },
  sal: { c: '#dfab5e', b: '#e9cf9f', r: 0 }, car: { c: '#edc79c', b: '#e0c3a0', r: 5, up: 'win', gr: 'plain', no: 1 }, cha: { c: '#e3d9c0', b: '#e4e1ba', r: 5 }, sur: { c: '#dcc3a0', b: '#cfc0aa', r: 0, seg: 1, win: 'shut' }, azu: { c: '#dcc09a', b: '#ead9bf', r: 0, tw: '#3556a8', twl: 'plain', perg: 1, seg: 1 }, ter: { c: '#a9a5a0', b: '#c9825f', r: 5, rnd: 1 }, gri: { c: '#a9a59c', b: '#c2beb5', r: 0 },
  cre: { c: '#ebe2c4', b: '#f1e9d0', r: 5 }, bri: { c: '#c0714f', b: '#c9805f', r: 5, br: 1 }, grb: { c: '#cfc5b2', b: '#c5bbaa', r: 4 }, gra: { c: '#f2ede0', b: '#eee7d8', r: 5, win: 'shut' }, nob: { c: '#efede6', b: '#e6e4de', r: 0, win: 'shut' }
}, COMUN = ['art', 'cre', 'pea', 'oc', 'cb1', 'bri', 'whb', 'agu', 'pin', 'rot', 'gra', 'cb6', 'mar', 'grb'];
Object.keys(FICHA).forEach(function (k) { var f = FICHA[k];['c', 'b', 'tw', 'pl'].forEach(function (q) { if (f[q]) f[q] = lin(f[q]); }); });

// ---------- construcción ----------
W.build = function (map, groundImg, tiles, scene, done, progress) {
  W.map = map; W.scene = scene;
  var R = rng(4242), CH = 150, chunks = {}, i, j, k, M = {}, white = new T.Color(1, 1, 1), B0 = map.box;
  function mat(o) { return new T.MeshLambertMaterial(o); }
  M.fac = facadeMat(); M.flat = mat({ vertexColors: true }); M.leaf = mat({ vertexColors: true, side: T.DoubleSide });
  function chunk(x, z, m) { var key = Math.floor(x / CH) + ',' + Math.floor(z / CH), c = chunks[key] || (chunks[key] = { x: (Math.floor(x / CH) + .5) * CH, z: (Math.floor(z / CH) + .5) * CH, b: {}, t: {} }); if (!m) return c; var b = c.b[m]; if (!b) { b = c.b[m] = new Buf(); b.l = []; } return b; }
  function fq(B, p, L, sd) { // cara de fachada: p = 4×[x,y,z,u,v], normal n, color
    var id = p.q.map(function (e) { B.l.push(L, sd); return B.v(e[0], e[1], e[2], p.n[0], p.n[1], p.n[2], p.c, e[3], e[4]); }); B.i.push(id[0], id[2], id[1], id[0], id[3], id[2]);
  }
  function wallq(B, x, z, x2, z2, y0, y1, nx, nz, c, u0, u1, v0, v1, L, sd) { fq(B, { q: [[x, y0, z, u0, v0], [x2, y0, z2, u1, v0], [x2, y1, z2, u1, v1], [x, y1, z, u0, v1]], n: [nx, 0, nz], c: c }, L, sd); }

  // --- clases del suelo (agarre) y color medio de la foto
  var gw = groundImg.width, gh = groundImg.height; W.gw = gw; W.gh = gh; W.gs = (B0[1] - B0[0]) / gw;
  (function () { var c = canvas(gw, gh, function (g) { g.imageSmoothingEnabled = false; g.drawImage(groundImg, 0, 0); }), D = c.getContext('2d').getImageData(0, 0, gw, gh).data; W.gd = new Uint8Array(gw * gh); for (var i = 0; i < gw * gh; i++) W.gd[i] = Math.min(7, D[i * 4]); })();
  function drawPhoto(g, s) { map.ot.forEach(function (t) { g.drawImage(tiles[t], (+t[1]) * 600 * s, (+t[0]) * 490 * s, 600 * s + .5, 490 * s + .5); }); }
  var oc = canvas(1200, 980, function (g) { g.fillStyle = '#17384f'; g.fillRect(0, 0, 1200, 980); drawPhoto(g, .5); }), OD = oc.getContext('2d').getImageData(0, 0, 1200, 980).data;
  W.photo = function (x, z) { var i = clamp(Math.floor((x + 1430) / 2), 0, 1199), j = clamp(Math.floor((z + 980) / 2), 0, 979), q = (j * 1200 + i) * 4; return [OD[q], OD[q + 1], OD[q + 2]]; };

  // --- suelo: ortofoto del IGN con grano fino de cerca
  var noise = tex(canvas(512, 512, function (g) { g.fillStyle = '#bdbdbd'; g.fillRect(0, 0, 512, 512); speckle(g, 512, 512, 16000, ['rgba(255,255,255,.3)', 'rgba(50,45,40,.24)', 'rgba(150,140,130,.35)'], 1.6); speckle(g, 512, 512, 900, ['rgba(70,60,50,.16)', 'rgba(255,255,250,.13)'], 6); }), true); noise.encoding = T.LinearEncoding;
  function photoMat(tx, amp) { var m = mat({ map: tx, vertexColors: true }); m.onBeforeCompile = function (s) { s.uniforms.dt = { value: noise }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;uniform sampler2D dt;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat dn=texture2D(dt,vW*.31).r*texture2D(dt,vW*.043+.3).r*1.78;diffuseColor.rgb*=mix(1.,dn,' + amp + ');float dz=1./gl_FragCoord.w,dk=1.-smoothstep(5.,26.,dz);if(dk>0.){float g1=texture2D(dt,vW*1.37+.17).r,g2=texture2D(dt,vW.yx*3.1).r;diffuseColor.rgb*=1.+dk*' + amp + '*((g1-.74)*.75+(g2-.74)*.5);}'); }; m.customProgramCacheKey = function () { return 'ph' + amp; }; return m; }
  var ptex = {}, roofB = {}, cPh = new T.Color(.66, .65, .63);
  map.ot.forEach(function (t) {
    var r = +t[0], c = +t[1], x0 = -1430 + c * 600, z0 = -980 + r * 490, tx = new T.Texture(tiles[t]); tx.encoding = T.sRGBEncoding; tx.anisotropy = 8; tx.needsUpdate = true; ptex[t] = tx;
    var B = new Buf(), shore = false; for (var q = 0; q <= 4; q++) if (Math.abs(W.coastX(z0 + q * 122) - x0 - 300) < 420) shore = true; var nx = shore ? 100 : 8, nz = shore ? 40 : 8;
    for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) { var x = x0 + 600 * i / nx, z = z0 + 490 * j / nz; B.v(x, W.height(x, z), z, 0, 1, 0, cPh, i / nx, 1 - j / nz); if (i && j) { var p = j * (nx + 1) + i; B.i.push(p - nx - 2, p - 1, p, p - nx - 2, p, p - nx - 1); } }
    var me = new T.Mesh(B.geo(), photoMat(tx, '.8')); me.receiveShadow = true; scene.add(me);
  });
  // alrededores: campos y fondo marino
  var fb = new Buf(), cF = lin('#7d7f55'), cS = lin('#2c5a63'); [[-4300, -4000, -1430, 4000, cF, -.02], [-1430, -4000, 4000, -980, cF, -.6], [-1430, 980, 4000, 4000, cF, -.6], [-900, -985, 4000, 985, cS, -6]].forEach(function (q) { var a = fb.v(q[0], q[5], q[1], 0, 1, 0, q[4], 0, 0), b = fb.v(q[0], q[5], q[3], 0, 1, 0, q[4], 0, 0), c = fb.v(q[2], q[5], q[3], 0, 1, 0, q[4], 0, 0), d = fb.v(q[2], q[5], q[1], 0, 1, 0, q[4], 0, 0); fb.i.push(a, b, c, a, c, d); });
  var out2 = new Buf();[[-980, -4000], [980, 4000]].forEach(function (z) { var x = W.coastX(z[0]), sl = z[0] < 0 ? -.36 : .36 * -1; [0, 1].forEach(function (e) { out2.v(-1430, .0, z[e], 0, 1, 0, cF); out2.v(x + (z[e] - z[0]) * .4, .0, z[e], 0, 1, 0, lin('#cbb78e')); }); var n = out2.p.length / 3; if (z[0] < 0) out2.i.push(n - 4, n - 3, n - 1, n - 4, n - 1, n - 2); else out2.i.push(n - 4, n - 1, n - 3, n - 4, n - 2, n - 1); });
  [fb, out2].forEach(function (b) { var me = new T.Mesh(b.geo(), M.leaf); scene.add(me); });
  progress(.2);

  // --- mar
  var sb = new Buf(), so = [-14, -4, 4, 14, 40, 120, 500, 3200], rows = [-4000, -980]; for (i = 1; i < map.coast.length; i++) rows.push(map.coast[i][1]); rows.push(4000);
  rows.forEach(function (z, r) { var cz = clamp(z, -980, 980), cx = W.coastX(cz) + (z - cz) * .4; so.forEach(function (o) { sb.v(cx + o, W.SEA, z, 0, 1, 0, white, o, z); }); if (r) for (var c = 0; c < so.length - 1; c++) { var a = (r - 1) * so.length + c, b = r * so.length + c; sb.i.push(a, b, b + 1, a, b + 1, a + 1); } });
  W.seaU = { t: { value: 0 }, sun: { value: new T.Vector3(0, 1, 0) }, sky: { value: new T.Color() }, sunC: { value: new T.Color() }, fogC: { value: new T.Color() }, fogN: { value: 100 }, fogF: { value: 700 }, day: { value: 1 } };
  scene.add(new T.Mesh(sb.geo(), new T.ShaderMaterial({
    transparent: true, uniforms: W.seaU,
    vertexShader: 'varying vec3 p;varying float d;void main(){p=position;d=uv.x;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: 'precision highp float;varying vec3 p;varying float d;uniform float t,fogN,fogF,day;uniform vec3 sun,sky,sunC,fogC;' +
      'float h(vec2 q){return fract(sin(dot(q,vec2(12.9,78.2)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
      'void main(){vec2 q=p.xz;float D=distance(cameraPosition,p);float a=clamp(60./D,.12,1.);' +
      'float gx=(n(q*.35+t*.5)-n(q*.35+vec2(.6,0)+t*.5))+(n(q*1.1-t*.7)-n(q*1.1+vec2(.5,0)-t*.7))*.6;float gz=(n(q*.35+t*.5)-n(q*.35+vec2(0,.6)+t*.5))+(n(q*1.1-t*.7)-n(q*1.1+vec2(0,.5)-t*.7))*.6;' +
      'vec3 N=normalize(vec3(gx*.55*a,1.,gz*.55*a));vec3 V=normalize(cameraPosition-p);float fr=pow(1.-max(dot(N,V),0.),4.)*.75+.05;' +
      'vec3 sh=vec3(.10,.42,.40),dp=vec3(.012,.10,.19);vec3 c=mix(sh,dp,smoothstep(2.,110.,d+n(q*.03)*30.))*(.12+.88*day);c=mix(c,sky,fr);' +
      'vec3 H=normalize(sun+V);c+=sunC*pow(max(dot(N,H),0.),140.)*1.6;' +
      'float w=sin(d*.42+t*.8+n(q*.06)*5.);float fo=smoothstep(.72,1.,w)*smoothstep(26.,5.,d)*n(q*.8+t*.2);float e=smoothstep(1.8,0.,abs(d+3.5-sin(t*.6+n(vec2(q.y*.05,1.))*6.)*2.2))*.8;fo=clamp(fo*1.3+e*n(q*1.6),0.,1.);' +
      'c=mix(c,vec3(.95,.97,.96)*(.1+.9*day),fo);float al=smoothstep(-7.+sin(t*.6)*1.5,7.,d)*.93;al=max(al,fo*smoothstep(-9.,-3.,d));' +
      'c=mix(c,fogC,smoothstep(fogN,fogF,D));gl_FragColor=vec4(c,al);\n#include <encodings_fragment>\n}'
  })));


  // --- red viaria
  var wg = W.wgrid = new Grid(40); map.w.forEach(function (w) { w.L = [0]; var P = w.p; for (var i = 2; i < P.length; i += 2) { var dx = P[i] - P[i - 2], dz = P[i + 1] - P[i - 1], l = Math.hypot(dx, dz); w.L.push(w.L[w.L.length - 1] + l); wg.put(Math.min(P[i], P[i - 2]) - 40, Math.min(P[i + 1], P[i - 1]) - 40, Math.max(P[i], P[i - 2]) + 40, Math.max(P[i + 1], P[i - 1]) + 40, { w: w, x: P[i - 2], z: P[i - 1], dx: dx / (l || 1), dz: dz / (l || 1), l: l }); } w.len = w.L[w.L.length - 1]; });
  W.adj = {}; map.E.forEach(function (e) { var a = map.N[e[0]], b = map.N[e[1]], l = Math.hypot(a[0] - b[0], a[1] - b[1]); (W.adj[e[0]] || (W.adj[e[0]] = [])).push({ to: e[1], l: l, w: e[3] }); (W.adj[e[1]] || (W.adj[e[1]] = [])).push({ to: e[0], l: l, w: e[3], wrong: !!e[2] }); });
  var nodes3 = []; map.N.forEach(function (n, i) { if (W.adj[i] && W.adj[i].length > 2) nodes3.push(n); }); var ng = new Grid(30); nodes3.forEach(function (n) { ng.put(n[0] - 30, n[1] - 30, n[0] + 30, n[1] + 30, n); });
  function nearCross(x, z, r) { var L = ng.at(x, z); for (var i = 0; i < L.length; i++) if (Math.hypot(L[i][0] - x, L[i][1] - z) < r) return true; return false; }
  W.nearCross = nearCross;

  function inRoad(x, z, w) { var L = W.wgrid.at(x, z); for (var i = 0; i < L.length; i++) { var s = L[i]; if (s.w === w || s.w.t !== 0) continue; var t = clamp((x - s.x) * s.dx + (z - s.z) * s.dz, 0, s.l); if (Math.hypot(x - s.x - s.dx * t, z - s.z - s.dz * t) < s.w.w / 2 - .05) return true; } return false; }
  // tramo de vía entre dos desplazamientos laterales
  function strip(m, w, o0, o1, y, col, mode, cut) {
    var pts = []; for (var s = 0; ; s += 16) { var q = Math.min(s, w.len); pts.push(q); if (q >= w.len) break; } w.L.forEach(function (l) { pts.push(l); }); pts.sort(function (a, b) { return a - b; }); pts = pts.filter(function (v, i) { return !i || v - pts[i - 1] > .3; });
    function side(s) { var a = W.wayAt(w, Math.max(0, s - .4)), b = W.wayAt(w, Math.min(w.len, s + .4)), p = W.wayAt(w, s), dx = a.dx + b.dx, dz = a.dz + b.dz, l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; var c = clamp(1 / Math.max(.5, dx * p.dx + dz * p.dz), 1, 1.6); return [p.x - dz * o0 * c, p.z + dx * o0 * c, p.x - dz * o1 * c, p.z + dx * o1 * c, s]; }
    if (cut) { var fine = []; for (var q0 = 0; q0 < w.len; q0 += 1.5) fine.push(q0); fine.push(w.len); pts = fine; }
    for (var i = 1; i < pts.length; i++) { var a = side(pts[i - 1]), b = side(pts[i]); if (cut && inRoad((a[0] + b[0] + a[2] + b[2]) / 4, (a[1] + b[1] + a[3] + b[3]) / 4, w)) continue; var B = chunk((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, m), v = [[a[0], a[1], a[4], 0], [a[2], a[3], a[4], 1], [b[2], b[3], b[4], 1], [b[0], b[1], b[4], 0]].map(function (q) { return B.v(q[0], y + W.height(q[0], q[1]), q[1], 0, 1, 0, col, mode ? q[2] / mode : q[0] / 5, mode ? q[3] * Math.abs(o1 - o0) / mode : q[1] / 5); }); if (o1 > o0) B.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); else B.i.push(v[0], v[2], v[1], v[0], v[3], v[2]); }
  }
  function cap(w, e, half, y, col, m) { var p = W.wayAt(w, e ? w.len : 0), B = chunk(p.x, p.z, m), h = W.height(p.x, p.z) + y, c = B.v(p.x, h, p.z, 0, 1, 0, col, p.x / 5, p.z / 5), f = c; for (var i = 0; i <= 14; i++) { var a = i / 14 * 6.2832, x = p.x + Math.cos(a) * half, z = p.z + Math.sin(a) * half; B.v(x, h, z, 0, 1, 0, col, x / 5, z / 5); if (i) B.i.push(f, f + i + 1, f + i); } }
  var cAsp = lin('#8d8b89'), cW = lin('#cfccc8'), cCurb = lin('#b9b3a8'), cDirt = lin('#a08d6c'), cLine = lin('#efece4'), cTapa = lin('#4b4743'), cKart = lin('#77757a'), cYel = lin('#d9a520');
  map.w.forEach(function (w) {
    var h = w.w / 2, e, s, p;
    if (w.t === 0) {
      [1, -1].forEach(function (sd) { strip('walk', w, sd * (h + .2), sd * (h + w.sw), .05, cW, 3.2); strip('flat', w, sd * (h - .02), sd * (h + .24), .085, (Math.floor(w.p[0]) % 3 || w.w > 9) ? cCurb : cYel, 0, true); });
      strip('road', w, -h, h, .075, cAsp); if (!w.rb) for (e = 0; e < 2; e++) cap(w, e, h, .075, cAsp, 'road');
      if (!w.o && w.w >= 8) for (s = 5; s < w.len - 5; s += 7) { p = W.wayAt(w, s); if (!nearCross(p.x, p.z, 11)) mark(p.x, p.z, p.dx, p.dz, 3, .06); }
      if (w.w >= 9.5 && !w.rb) for (s = 6; s < w.len - 6; s += 5.4)[1, -1].forEach(function (sd) { p = W.wayAt(w, s); if (nearCross(p.x, p.z, 14)) return; mark(p.x - p.dz * sd * (h - 1.05), p.z + p.dx * sd * (h - 1.05), -p.dz, p.dx, 2, .05); });
    } else if (w.t === 1) strip('prom', w, -h, h, .07, cW, 6.5);
    else if (w.t === 2) strip('road', w, -2, 2, .03, cDirt);
    else { strip('road', w, -h - .7, h + .7, .05, cLine); strip('road', w, -h, h, .09, cKart); }
  });
  function mark(x, z, dx, dz, l, wd, c) { var B = chunk(x, z, 'road'), ax = dx * l / 2, az = dz * l / 2, bx = -dz * wd, bz = dx * wd, y = .095; var v = [[-ax - bx, -az - bz], [-ax + bx, -az + bz], [ax + bx, az + bz], [ax - bx, az - bz]].map(function (q) { return B.v(x + q[0], y, z + q[1], 0, 1, 0, c || cLine, (x + q[0]) / 5, (z + q[1]) / 5); }); B.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); }
  map.N.forEach(function (n, i) { var A = W.adj[i]; if (!A || A.length < 3 || A.length > 4) return; A.forEach(function (e, q) { var w = map.w[e.w]; if (!w || w.rb || e.l < 18 || (q + i) % 2) return; var b = map.N[e.to], dx = (b[0] - n[0]) / e.l, dz = (b[1] - n[1]) / e.l, x = n[0] + dx * 9.5, z = n[1] + dz * 9.5; for (var k = -w.w / 2 + .5; k < w.w / 2 - .3; k += 1) mark(x - dz * k, z + dx * k, dx, dz, 3, .25); }); });
  M.road = mat({ vertexColors: true, map: tex(canvas(512, 512, function (g) { g.fillStyle = '#d2d0cc'; g.fillRect(0, 0, 512, 512); speckle(g, 512, 512, 30000, ['rgba(255,255,255,.2)', 'rgba(70,70,75,.2)', 'rgba(160,155,150,.25)'], 1); speckle(g, 512, 512, 26, ['rgba(60,60,64,.06)', 'rgba(255,255,250,.07)'], 60); g.strokeStyle = 'rgba(55,53,55,.3)'; g.lineWidth = 1.4; for (var i = 0; i < 5; i++) { var x = Math.random() * 512, y = Math.random() * 512; g.beginPath(); g.moveTo(x, y); for (var j = 0; j < 9; j++) { x += (Math.random() - .5) * 60; y += Math.random() * 34; g.lineTo(x, y); } g.stroke(); } }), true) });
  function paving(cols, band) { return tex(canvas(256, 256, function (g) { for (var i = 0; i < 8; i++) for (var j = 0; j < 8; j++) { var b = band(i, j); g.fillStyle = cols[b][Math.floor(Math.random() * 3)]; g.fillRect(i * 32, j * 32, 32, 32); g.fillStyle = 'rgba(40,30,25,.09)'; for (var k = 0; k < 4; k++) g.fillRect(i * 32, j * 32 + k * 8 + 6, 32, 1.4); g.fillStyle = 'rgba(50,42,38,.32)'; g.fillRect(i * 32, j * 32, 32, 1.4); g.fillRect(i * 32, j * 32, 1.4, 32); } speckle(g, 256, 256, 2600, ['rgba(255,255,255,.12)', 'rgba(50,40,35,.1)'], 1.4); }), true); }
  var cream = ['#cfc3ae', '#c6baa6', '#d6cab6'], rose = ['#b5796a', '#ab7062', '#bd8374'], grey = ['#b9b2a8', '#b0a99f', '#c1bab0'];
  M.walk = mat({ vertexColors: true, map: paving([cream, rose], function (i) { return i < 2 ? 1 : 0; }) }); M.prom = mat({ vertexColors: true, map: paving([cream, rose, grey], function (i, j) { return (i + j) % 8 < 2 ? 1 : i % 4 === 0 ? 2 : 0; }) });
  progress(.35);

  // --- edificios: planta y número de alturas del Catastro
  W.bgrid = new Grid(24); W.blds = [];
  var pal = { a: ['#f4efe4', '#eadcc0', '#f7f5f0', '#dccbb0', '#cfd0cc', '#e6c9ac', '#f1e6d2', '#d9b79a', '#f9f7f2'], t: ['#efd9a6', '#f3efe6', '#e6cfa0', '#ecd9c9', '#d9b48f', '#f6f2ea', '#e2c6b4', '#cfd3cd', '#f0e4c8', '#c3c97c', '#dda257', '#e0be54', '#c08c82', '#9a9c97'], v: ['#fbf9f4', '#f5efe2', '#f2dfb6', '#faf7f0', '#eed3ab', '#f7f3ea', '#e7dccb', '#ffffff', '#f3e7d4'], i: ['#c9cfd1', '#d8d4ca', '#e2e2de', '#bfc7cb'] }; Object.keys(pal).forEach(function (k) { pal[k] = pal[k].map(lin); });
  var cSlab = lin('#e9e4da'), cMetal = lin('#a4abaf'), cTank = lin('#dfe3e5'), cTop = lin('#d9d0c0'), cTerra = lin('#b0705a'), cWire = lin('#26262a'), beachy = function (x, z) { return W.coastX(z) - x; };
  function tri(B, P, y, uv, col, holes) { var sh = [], H = (holes || []).map(function (h) { var a = []; for (var i = 0; i < h.length; i += 2) a.push(new T.Vector2(h[i], h[i + 1])); return a; }); for (var i = 0; i < P.length; i += 2) sh.push(new T.Vector2(P[i], P[i + 1])); var T2; try { T2 = T.ShapeUtils.triangulateShape(sh, H); } catch (e) { return; } var all = sh.concat.apply(sh, H), b = B.p.length / 3; all.forEach(function (s) { var q = uv(s.x, s.y); if (B.l) B.l.push(0, 0); B.v(s.x, y, s.y, 0, 1, 0, col, q[0], q[1]); }); T2.forEach(function (t) { var a = all[t[0]], q = all[t[1]], c = all[t[2]], cr = (q.x - a.x) * (c.y - a.y) - (q.y - a.y) * (c.x - a.x); if (cr > 0) B.i.push(b + t[0], b + t[2], b + t[1]); else B.i.push(b + t[0], b + t[1], b + t[2]); }); }
  // explanada, piscina y calle del camping: sin vegetación espontánea
  W.campZone = campZone; function campZone(x, z) { x += 920.5; z -= 69.5; if (x < -40 || x > 130 || z < -45 || z > 160) return false; var f = -x * .6258 - z * .78, r = -x * .78 + z * .6258; return f > -3 && f < 15 && Math.abs(r) < 34 || f <= -3 && f > -190 && r > -6.2 && r < 5.4 || f <= -3 && f > -62 && r > -24 && r <= -5; }
  // ---------- Centre Comercial Arena: rotonda con escalera, dos alas y patio en la primera planta ----------
  // ejes locales: u hacia la derecha de quien mira la fachada, b hacia la avenida; origen en el centro de la rotonda
  var AR = W.arena = (function () {
    var ox = 228.9, oz = 437.8, rx = -.5696, rz = -.8219, nx = .8219, nz = -.5696, H1 = 4, H2 = 7.6, R0 = 6.7, S0 = 6, S1 = -2, SW = 1.6, h2 = { x: 0, z: 0, nx: 0, nz: 0, on: false };
    var out = [[230.5, 445.7], [237.5, 455.6], [238, 458.4], [229.4, 465], [216.8, 468.5], [200.8, 476], [199.2, 476], [196.5, 473.9], [182, 452.3], [182, 449.6], [192.1, 440.1], [204.1, 425.5], [211.2, 421], [214.4, 421], [222.3, 432.4]];
    for (var it = 0; it < 2; it++) { var q = [out[0]]; for (var i = 1; i < out.length - 1; i++) { var c = out[i], a = out[i - 1], d = out[i + 1], la = Math.hypot(a[0] - c[0], a[1] - c[1]), ld = Math.hypot(d[0] - c[0], d[1] - c[1]), ka = Math.min(it ? .9 : 2.4, la * .33) / la, kd = Math.min(it ? .9 : 2.4, ld * .33) / ld; q.push([c[0] + (a[0] - c[0]) * ka, c[1] + (a[1] - c[1]) * ka], [c[0] + (d[0] - c[0]) * kd, c[1] + (d[1] - c[1]) * kd]); } q.push(out[out.length - 1]); out = q; }
    var o = { ox: ox, oz: oz, rx: rx, rz: rz, nx: nx, nz: nz, H1: H1, H2: H2, R0: R0, S0: S0, S1: S1, SW: SW, out: out, solid: [] };
    o.at = function (u, b) { return [ox + rx * u + nx * b, oz + rz * u + nz * b]; };
    o.loc = function (x, z) { x -= ox; z -= oz; return [x * rx + z * rz, x * nx + z * nz]; };
    o.zone = function (x, z) { var p = o.loc(x, z); return p[0] > -24 && p[0] < 27 && p[1] > -3 && p[1] < 13.5; };
    var RU0 = -5.6, RU1 = 7.7, RB0 = -32.3, RB1 = -4.75; o.room = [RU0, RU1, RB0, RB1];
    function ys(b) { return clamp((S0 - b) / (S0 - S1) * H1, 0, H1); }
    function onSt(p, y) { return Math.abs(p[0]) < SW + .15 && p[1] > S1 - .05 && p[1] < S0 && y < ys(p[1]) + 1.25; }
    function inside(u, b, r) { return u > RU0 + r && u < RU1 - r && b > RB0 + r && b < RB1 - r || Math.hypot(u, b) < R0 - .2 - r; }
    // suelo que hay bajo unos pies a la altura y
    W.deck = function (x, z, y) { if (Math.abs(x - 215) > 32 || Math.abs(z - 446) > 34) return -9; var p = o.loc(x, z); if (onSt(p, y)) return ys(p[1]); return y > 3 && inside(p[0], p[1], -.6) ? H1 : -9; };
    W.pushY = function (x, z, r, y) {
      if (y < .35 || Math.abs(x - 215) > 32 || Math.abs(z - 446) > 34) return W.push(x, z, r);
      var p = o.loc(x, z), u = p[0], b = p[1], k; h2.on = false;
      if (onSt(p, y)) { u = clamp(u, -SW + r, SW - r); }
      else if (y > 3) {
        if (!inside(u, b, r)) { var d = Math.hypot(u, b) || 1, ka = (R0 - .2 - r) / d, u1 = u * Math.min(1, ka), b1 = b * Math.min(1, ka), u2 = clamp(u, RU0 + r, RU1 - r), b2 = clamp(b, RB0 + r, RB1 - r); if (Math.hypot(u1 - u, b1 - b) < Math.hypot(u2 - u, b2 - b)) { u = u1; b = b1; } else { u = u2; b = b2; } }
        for (k = 0; k < o.solid.length; k++) { var s = o.solid[k]; if (u > s[0] - r && u < s[1] + r && b > s[2] - r && b < s[3] + r) { var m = [u - s[0] + r, s[1] + r - u, b - s[2] + r, s[3] + r - b], j = m.indexOf(Math.min.apply(0, m)); if (j === 0) u = s[0] - r; else if (j === 1) u = s[1] + r; else if (j === 2) b = s[2] - r; else b = s[3] + r; } }
      }
      var w = o.at(u, b); h2.on = Math.hypot(w[0] - x, w[1] - z) > 1e-4; h2.x = w[0]; h2.z = w[1]; return h2;
    };
    // ¿tapa algo la cámara?
    W.camHit = function (x, z, y, py) { if (Math.abs(x - 215) < 32 && Math.abs(z - 446) < 34) { var p = o.loc(x, z), D = Math.hypot(p[0], p[1]); if (D < R0 && (y > 3.3 && y < 4.3 && !(Math.abs(p[0]) < SW && p[1] > S1 && p[1] < 2.2) || y > 7 && y < 8.3)) return true; if (py > 2) { if (p[0] < -4 && p[1] < -6.4 && p[1] > -15.5 && y > 6.1) return true; if (inside(p[0], p[1], .12)) return false; return y < H2 && !!W.blocked(x, z); } } var b = W.blocked(x, z); return !!b && y < b.h + .3; };
    function rect(u0, u1, b0, b1, h) { solidPoly([o.at(u0, b0), o.at(u1, b0), o.at(u1, b1), o.at(u0, b1)], h); }
    function solidPoly(c, h) { var xs = c.map(function (q) { return q[0]; }), zs = c.map(function (q) { return q[1]; }), g = { p: [].concat.apply([], c), x0: Math.min.apply(0, xs), x1: Math.max.apply(0, xs), z0: Math.min.apply(0, zs), z1: Math.max.apply(0, zs), h: h, i: -1 }; W.bgrid.put(g.x0 - 3, g.z0 - 3, g.x1 + 3, g.z1 + 3, g); }
    o.rect = rect; solidPoly(out, H2);[-1, 1].forEach(function (s) { rect(s * 1.72 - .06, s * 1.72 + .06, -2.8, 5.7, 1); });
    // hueco de la escalera y núcleo del ascensor, vistos desde arriba
    o.solid.push([-1.76, -1.64, -2, 2.3], [1.64, 1.76, -2, 2.3], [-1.76, 1.76, 2.2, 2.3], [-1, 1, -6.2, -4.9]);
    return o;
  })();
  function buildArena(plate, idx, map) {
    var o = AR, at = o.at, H1 = o.H1, H2 = o.H2, rx = o.rx, rz = o.rz, nx = o.nx, nz = o.nz, cx = o.ox, cz = o.oz, F = chunk(cx, cz, 'flat'), C = new Buf(), N = new Buf(), i, j, k, a;
    var wh = lin('#e9e7e0'), cr = lin('#e6dcc4'), dk = lin('#2b2c30'), al = lin('#a9b0b4'), gy = lin('#b9b8b3'), st = lin('#5d5f62'), wd = lin('#8a6444'), one = lin('#ffffff'), te = lin('#a9654e'), RB = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#2c59c9', '#8a2a9a'].map(lin);
    function B(u, y, b, L, h, D, c, t) { var p = at(u, b); F.box(p[0], y, p[1], L, h, D, rx, rz, c, t); }
    function NB(u, y, b, L, h, D, c) { var p = at(u, b); N.box(p[0], y, p[1], L, h, D, rx, rz, c); }
    function quad(M, p, y0, q, y1, qx, qz, t, c) { var v = [[p, y0, 0, 1], [q, y0, 1, 1], [q, y1, 1, 0], [p, y1, 0, 0]].map(function (m) { return M.v(m[0][0], m[1], m[0][1], qx, .15, qz, c || one, t ? (t[0] + m[2] * t[2]) / 1024 : .999, t ? 1 - (t[1] + m[3] * t[3]) / 1024 : .001); }); M.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); }
    function Q(u0, u1, y0, y1, b, t, M) { quad(M || C, at(u0, b), y0, at(u1, b), y1, nx, nz, t); }
    function seg(p, q, y, h, th, c) { var l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < .02) return; F.box((p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2, l + th * .4, h, th, (q[0] - p[0]) / l, (q[1] - p[1]) / l, c); }
    function lid(P, y, c, holes, down) { var U = F.p.length / 3, I = F.i.length, f = [].concat.apply([], P); tri(F, f, y, function () { return [0, 0]; }, c, (holes || []).map(function (h) { return [].concat.apply([], h); })); if (down) { for (var m = U; m < F.p.length / 3; m++) F.n[m * 3 + 1] = -1; for (m = I; m < F.i.length; m += 3) { var t = F.i[m]; F.i[m] = F.i[m + 1]; F.i[m + 1] = t; } } }
    function cyl(u, b, y, r, h, c, r2, n) { var g = new T.CylinderGeometry(r2 === undefined ? r : r2, r, h, n || 14), m = new T.Matrix4(), p = at(u, b); m.setPosition(p[0], y + h / 2, p[1]); F.add(g, m, c); }
    function bar(p, y0, q, y1, th, c) { var l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ex = (q[1] - p[1]) / l * th / 2, ez = -(q[0] - p[0]) / l * th / 2;[1, -1].forEach(function (s) { var v = [[p[0] + ex * s, y0 - th, p[1] + ez * s], [q[0] + ex * s, y1 - th, q[1] + ez * s], [q[0] + ex * s, y1, q[1] + ez * s], [p[0] + ex * s, y0, p[1] + ez * s]].map(function (m) { return F.v(m[0], m[1], m[2], ex * s / th * 2, .2, ez * s / th * 2, c); }); if (s > 0) F.i.push(v[0], v[2], v[1], v[0], v[3], v[2]); else F.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); }); }
    function flag(p, y, qx, qz, L, h) { for (var m = 0; m < 6; m++) quad(N, [p[0] - qz * L / 2, p[1] + qx * L / 2], y - (m + 1) * h / 6, [p[0] + qz * L / 2, p[1] - qx * L / 2], y - m * h / 6, qx, qz, null, RB[m]); }
    var WIN = [0, 0, 400, 240], SHOP = [400, 0, 260, 240], DOOR = [660, 0, 140, 240], SHUT = [800, 0, 220, 240], CEN = [0, 250, 1024, 110], ARE = [0, 370, 420, 120], DIV = [430, 370, 590, 120], MAL = [0, 500, 700, 150], MFA = [0, 660, 620, 230], AZA = [710, 500, 310, 80], BOT = [640, 660, 120, 230], MEN = [780, 660, 200, 230], PIZ = [710, 590, 310, 60];
    // pavimento de la plaza
    lid([[25, -3], [25, 12.4], [2, 13.2], [-7, 11], [-13.5, 5], [-20, -1], [-20, -3.2]].map(function (p) { return at(p[0], p[1]); }), .1, lin('#c9c0b0')); for (i = 0; i < 12; i++) B(-7 + i * 2.7, .06, 5.2, .75, .055, 11.5, lin('#b98b7a'));
    // muros exteriores: planta baja, junta y planta alta
    for (i = 0; i < o.out.length - 1; i++) { seg(o.out[i], o.out[i + 1], 0, H2 + .35, .25, wh); seg(o.out[i], o.out[i + 1], H1 - .12, .1, .31, gy); }
    var L0 = o.out[0], R1 = o.out[o.out.length - 1]; seg(L0, at(-5.95, -2.8), 0, H2 + .35, .25, wh); seg(R1, at(5.95, -2.6), 0, H2 + .35, .25, wh); seg(at(-6, -2.8), at(6, -2.6), 0, H1 - .4, .25, wh);
    var ro = o.room, pw = [at(-5.95, -2.8), at(-4.9, -4.7), at(ro[0], -4.7), at(ro[0], ro[2]), at(ro[1], ro[2]), at(ro[1], -4.7), at(4.9, -4.7), at(5.95, -2.6)]; for (i = 0; i < pw.length - 1; i++) seg(pw[i], pw[i + 1], H1, H2 - H1 + .35, .22, wh);
    lid(o.out, H2, te, [[at(ro[0], -3.5), at(ro[0], ro[2]), at(ro[1], ro[2]), at(ro[1], -3.5)]]); lid([at(ro[0], ro[2]), at(ro[1], ro[2]), at(ro[1], -2.4), at(ro[0], -2.4)], H1 - .004, lin('#bfc3c2'));
    for (i = 0; i < 14; i++) { var ru = i % 2 ? 9 + (i * 7 % 10) : -8 - (i * 5 % 8), rb = -8 - i * 1.7; B(ru, H2, rb, 1, .9, .7, al); }
    for (i = 1; i < 9; i++) B((ro[0] + ro[1]) / 2, H1, ro[3] - i * 3, ro[1] - ro[0], .006, .05, gy);
    // rotonda: forjado con hueco, columnas, barandilla y visera
    var cir = [], ce = []; for (i = 0; i < 36; i++) { a = i / 36 * 6.2832; cir.push(at(Math.sin(a) * o.R0, Math.cos(a) * o.R0)); } var hole = [at(-1.6, -2), at(1.6, -2), at(1.6, 2.2), at(-1.6, 2.2)]; lid(cir, H1, lin('#c7b9a4'), [hole]); lid(cir, H1 - .42, cr, [hole], true);
    for (i = 0; i < 36; i++) seg(cir[i], cir[(i + 1) % 36], H1 - .42, .43, .08, cr); for (i = 0; i < 4; i++) seg(hole[i], hole[(i + 1) % 4], H1 - .42, .42, .06, cr);
    for (i = 0; i < 9; i++) { a = (-100 + i * 25) / 57.3; if (Math.abs(a) < .06) continue; cyl(Math.sin(a) * 6.05, Math.cos(a) * 6.05, 0, .27, 7.4, cr); if (Math.cos(a) * 6.05 > -2) { var cp0 = at(Math.sin(a) * 6.05, Math.cos(a) * 6.05); trunk(cp0[0], cp0[1], .27); } }
    cyl(0, 0, 7.35, 7.15, .62, cr, 7.25, 40); cyl(0, 0, 7.97, 6.9, .08, te, 6.9, 40);
    for (i = 0; i < 30; i++) { a = (-112 + i * 224 / 30) / 57.3; var a2 = a + 224 / 30 / 57.3, p = at(Math.sin(a) * 6.6, Math.cos(a) * 6.6), q = at(Math.sin(a2) * 6.6, Math.cos(a2) * 6.6);[.3, .55, .8, 1.05].forEach(function (y) { seg(p, q, H1 + y - .04, y > 1 ? .06 : .03, y > 1 ? .07 : .03, dk); }); F.box(p[0], H1, p[1], .05, 1.05, .05, 1, 0, dk); }
    [[-1.7, -2, -1.7, 2.25], [1.7, -2, 1.7, 2.25], [-1.7, 2.25, 1.7, 2.25]].forEach(function (s) { [.45, 1].forEach(function (y) { seg(at(s[0], s[1]), at(s[2], s[3]), H1 + y, .05, .05, dk); }); for (var m = 0; m <= 5; m++) B(lerp(s[0], s[2], m / 5), H1, lerp(s[1], s[3], m / 5), .04, 1, .04, dk); });
    B(0, H1, -5.5, 1.9, 3.4, 1.2, cr); Q(-.5, .5, H1 + .05, H1 + 2.2, -4.88, DOOR);
    // escalera
    for (i = 0; i < 22; i++) { var y1 = (i + 1) * H1 / 22, bb = o.S0 - (i + .5) * 8 / 22; B(0, Math.max(0, y1 - .5), bb, 3.2, Math.min(.5, y1), 8 / 22 + .01, st, lin('#7b7d7f')); } B(0, 0, -.9, 3.1, 1.5, 2, wh);
    [-1.66, 1.66].forEach(function (u) { bar(at(u, 6), 1, at(u, -2), H1 + 1, .06, dk); bar(at(u, 6), .55, at(u, -2), H1 + .55, .035, dk); for (var m = 0; m <= 8; m++) B(u, m * .5, 6 - m, .045, 1, .045, dk); bar(at(u, 6), .2, at(u, -2), H1 + .05, .3, wh); });
    // letras de la visera
    function arc(a0, a1, y0, y1, R, t, n) { for (var m = 0; m < n; m++) { var f0 = m / n, f1 = (m + 1) / n, b0 = lerp(a0, a1, f0) / 57.3, b1 = lerp(a0, a1, f1) / 57.3, bm = (b0 + b1) / 2; quad(C, at(Math.sin(b0) * R, Math.cos(b0) * R), y0, at(Math.sin(b1) * R, Math.cos(b1) * R), y1, nx * Math.cos(bm) + rx * Math.sin(bm), nz * Math.cos(bm) + rz * Math.sin(bm), [t[0] + t[2] * f0, t[1], t[2] / n, t[3]]); } }
    arc(-40, 40, 7.95, 8.95, 7.2, CEN, 18); arc(-88, -58, 7.95, 9, 7.2, ARE, 8); arc(58, 88, 7.95, 9, 7.2, ARE, 8);
    // huecos de las alas
    [[9.2, 12], [13, 15.8], [16.8, 19.6]].forEach(function (w) { Q(w[0], w[1], 5.1, 6.85, -2.17, WIN); });[[-10.9, -8.1], [-14.6, -11.8], [-18.2, -15.4]].forEach(function (w) { Q(w[0], w[1], 5.1, 6.85, -2.93, WIN); });
    Q(8.5, 10.9, .3, 2.9, -2.17, SHUT); Q(11.5, 13.1, .1, 2.8, -2.17, DOOR); Q(13.9, 16, .7, 2.8, -2.17, SHOP); Q(16.6, 19.8, .1, 2.8, -2.15, SHOP); Q(-10.4, -7.9, .5, 2.8, -2.93, SHOP); Q(-12.4, -11, .1, 2.7, -2.93, DOOR); Q(-15.4, -13.2, .5, 2.8, -2.93, SHOP); Q(-5.2, -3.4, .1, 2.6, -2.5, DOOR); Q(3.2, 5.2, .1, 2.6, -2.45, SHUT);
    for (i = 0; i < o.out.length - 1; i++) { var P0 = o.out[i], P1 = o.out[i + 1], l = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), dx = (P1[0] - P0[0]) / l, dz = (P1[1] - P0[1]) / l, qx = -dz, qz = dx, m0 = o.loc((P0[0] + P1[0]) / 2, (P0[1] + P1[1]) / 2); if (l < 5 || m0[1] > -4) continue; var tx = (P0[0] + P1[0]) / 2 + qx; if (W.inPoly([].concat.apply([], o.out), tx, (P0[1] + P1[1]) / 2 + qz)) { qx = -qx; qz = -qz; } for (k = 0; k < Math.floor(l / 4.4); k++) { var s0 = (k + .5) * l / Math.floor(l / 4.4), e = [P0[0] + dx * s0 + qx * .14, P0[1] + dz * s0 + qz * .14]; quad(C, [e[0] - dx * 1.3, e[1] - dz * 1.3], 5.1, [e[0] + dx * 1.3, e[1] + dz * 1.3], 6.8, qx, qz, WIN); quad(C, [e[0] - dx * 1.2, e[1] - dz * 1.2], .3, [e[0] + dx * 1.2, e[1] + dz * 1.2], 2.9, qx, qz, k % 2 ? SHUT : SHOP); } }
    // locales cerrados del patio
    for (i = 0; i < 6; i++) { b0 = -7 - i * 4.2; quad(C, at(ro[1] - .13, b0), H1 + .05, at(ro[1] - .13, b0 - 3), H1 + 2.7, -rx, -rz, i % 3 === 1 ? SHOP : SHUT); if (i > 2) quad(C, at(ro[0] + .13, b0 - 3), H1 + .05, at(ro[0] + .13, b0), H1 + 2.7, rx, rz, SHUT); } var b0; Q(-3.8, -.8, H1 + .05, H1 + 2.7, ro[2] + .13, SHUT); Q(1.5, 4.5, H1 + .05, H1 + 2.7, ro[2] + .13, SHUT);
    function table(u, y, b, hi) { cyl(u, b, y, .05, hi ? 1.05 : .7, dk); cyl(u, b, y + (hi ? 1.05 : .7), hi ? .34 : .45, .05, hi ? wd : lin('#e9e4da')); for (var m = 0; m < 3; m++) { var g = m * 2.1 + u; if (hi) cyl(u + Math.cos(g) * .75, b + Math.sin(g) * .75, y, .16, .72, dk); else { B(u + Math.cos(g) * .85, y + .02, b + Math.sin(g) * .85, .42, .44, .42, lin('#3d4f66')); } } }
    // Mala Pécora, primera planta a la izquierda
    quad(C, at(ro[0] + .14, -6.4), H1 + .02, at(ro[0] + .14, -15.4), H1 + 3.0, rx, rz, MFA); quad(N, at(ro[0] + .2, -7.9), H1 + 2.72, at(ro[0] + .2, -13.9), H1 + 3.75, rx, rz, MAL);
    for (i = 0; i < 6; i++) { var by = -6.6 - i * 1.45, v = [[ro[0] + .15, by, 2.75], [ro[0] + .15, by - 1.45, 2.75], [ro[0] + 1.5, by - 1.45, 2.35], [ro[0] + 1.5, by, 2.35]].map(function (m) { var p = at(m[0], m[1]); return N.v(p[0], H1 + m[2], p[1], 0, 1, 0, RB[i], .999, .001); }); N.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); }
    B(-3.2, H1, -11, .7, 1.08, 5, lin('#3a2030'), lin('#d9c9b8')); NB(-2.83, H1 + .95, -11, .03, .06, 5, lin('#ff3fa4')); NB(-2.83, H1 + .1, -11, .03, .06, 5, lin('#5ad1ff')); o.solid.push([-3.6, -2.8, -13.6, -8.4]);
    for (i = 0; i < 12; i++) B(-3.35 + (i % 2) * .16, H1 + 1.08, -9.2 - i * .34, .08, .27, .08, [lin('#2f7d45'), lin('#b8792a'), lin('#c9d6df'), lin('#7a2440')][i % 4]);
    // la botella especial, en su peana
    B(2, H1, -26, 2.6, 1.08, .8, lin('#5b3a24'), lin('#d9c9b8')); [-1.2, 1.2].forEach(function (q) { B(2 + q, H1, -26.3, .1, 2.6, .1, lin('#5b3a24')); }); B(2, H1 + 2.55, -26, 3, .1, 1.5, lin('#2f6f5a')); o.solid.push([.6, 3.4, -26.5, -25.5]);
    cyl(2, -26, H1 + 1.08, .2, .1, lin('#d9a93a')); (function () { var p = at(2, -26), g = new T.CylinderGeometry(.11, .12, .42, 12), n2 = new T.CylinderGeometry(.04, .1, .24, 10), m = new T.Matrix4(); m.setPosition(p[0], H1 + 1.4, p[1]); N.add(g, m, lin('#5dff6a')); m.setPosition(p[0], H1 + 1.72, p[1]); N.add(n2, m, lin('#3fcf55')); quad(C, at(1.87, -25.86), H1 + 1.24, at(2.13, -25.86), H1 + 1.58, nx, nz, BOT); W.lamps.push([p[0], p[1], H1 + 1.9]); })();
    // pista de baile, bola y guirnaldas
    for (i = 0; i < 6; i++) for (j = 0; j < 7; j++) NB(.4 + i * 1.02, H1 + .005, -9 - j * 1.02, .98, .03, .98, RB[(i + j) % 6].clone().multiplyScalar(.75)); (function () { var p = at(3, -12), g = new T.SphereGeometry(.4, 12, 9), m = new T.Matrix4(); m.setPosition(p[0], H1 + 3.1, p[1]); F.add(g, m, lin('#dfe6ee')); })(); B(3, H1 + 3.5, -12, .03, .6, .03, dk);
    [-6.5, -10, -13.5, -17, -20.5].forEach(function (b, n) { for (var m = 0; m < 14; m++) { var f = m / 13, u = lerp(ro[0] + .2, ro[1] - .2, f), y = H1 + 3.55 - Math.sin(f * 3.14) * .5; NB(u, y, b, .1, .13, .1, n % 2 ? lin('#ffd98a') : RB[m % 6]); if (m < 13) bar(at(u, b), y + .15, at(lerp(ro[0] + .2, ro[1] - .2, (m + 1) / 13), b), H1 + 3.7 - Math.sin((m + 1) / 13 * 3.14) * .5, .015, dk); } });
    [[-2, -16.5], [1.5, -18.2], [-3.5, -19.5], [5, -18.5], [4.6, 1.2], [-4.6, .4]].forEach(function (t) { table(t[0], H1, t[1], true); o.solid.push([t[0] - .4, t[0] + .4, t[1] - .4, t[1] + .4]); });
    B(6.6, H1, -12, 1.2, .3, 4, dk); B(6.5, H1 + .3, -12, .7, .9, 2, lin('#51284a')); o.solid.push([6, 7.7, -14, -10]);[-14.3, -9.7].forEach(function (b) { B(6.9, H1, b, .7, 1.9, .7, dk); });
    [-56, -30, 30, 56].forEach(function (g) { var t = g / 57.3, p = at(Math.sin(t) * 6.72, Math.cos(t) * 6.72); flag(p, H1 + .98, nx * Math.cos(t) + rx * Math.sin(t), nz * Math.cos(t) + rz * Math.sin(t), 1.7, .95); });
    [[-9, 10.4], [9, 10.4]].forEach(function (g) { cyl(g[0], g[1], 0, .06, 5.6, al); var p = at(g[0] + 1.05, g[1]); flag(p, 5.5, nx, nz, 2, 1.25); p = at(g[0], g[1]); trunk(p[0], p[1], .15); });
    // Divino Beach: pérgola blanca, cristalera y terraza con bobinas de madera
    Q(14.4, 20.4, 3.02, 3.95, -2.1, DIV); Q(19, 21.6, 2.42, 2.9, 2.08, PIZ); B(20.5, 2.72, -.2, 10, .12, 4.4, lin('#f3f2ee')); B(20.5, 2.5, 2, 10, .3, .1, lin('#f3f2ee')); for (i = 0; i < 5; i++) { B(15.6 + i * 2.45, 0, 1.95, .12, 2.7, .12, lin('#f3f2ee')); trunk(at(15.6 + i * 2.45, 1.95)[0], at(15.6 + i * 2.45, 1.95)[1], .12); }
    [[17, -.4], [19.5, .2], [22, -.4], [24.2, .3], [14.5, 4.6], [17.2, 5.6], [20, 4.7], [22.6, 5.8], [15.6, 7.8], [19, 8.3], [22, 8.2]].forEach(function (t, m) { if (m < 4) table(t[0], .1, t[1]); else { cyl(t[0], t[1], .1, .22, .62, wd); cyl(t[0], t[1], .72, .55, .07, wd); for (var g = 0; g < 4; g++) { var h = g * 1.57 + m; B(t[0] + Math.cos(h) * .95, .12, t[1] + Math.sin(h) * .95, .42, .42, .42, lin('#3d4f66')); } } var p = at(t[0], t[1]); trunk(p[0], p[1], .45); if (m > 3 && m % 2) { cyl(t[0], t[1], .7, .03, 1.7, wh); put(umb[m % 4], p[0], p[1], 1, m, 'leaf'); } });
    [[13, 8.6], [24, 9]].forEach(function (t) { cyl(t[0], t[1], .1, .3, .6, wh, .42); var p = at(t[0], t[1]); plant('orange', p[0], p[1], .5, .75, one); trunk(p[0], p[1], .4); });
    // terraza cubierta de la izquierda
    B(-15.6, 2.7, -1.5, 9.6, .12, 3.3, cr); for (i = 0; i < 5; i++) { B(-11 - i * 2.3, 0, .1, .16, 2.7, .16, wh); if (i < 4) { B(-12.15 - i * 2.3, 0, .1, 2.2, 1, .08, lin('#d9b88f')); Q(-13.2 - i * 2.3, -11.1 - i * 2.3, 1.05, 2.4, .12, WIN); } } Q(-14.5, -12, 2.72, 3.3, .14, AZA); o.rect(-20.4, -10.9, -3, .15, 2.8);
    for (i = 0; i < 15; i++) { var pb = at(-12 + i * 1.75, 10 - Math.max(0, -i + 3) * 1.4); F.box(pb[0], 0, pb[1], .12, .95, .12, rx, rz, al); trunk(pb[0], pb[1], .1); }
    [[0, -3], [3, -12], [-1, -18], [0, 9], [20, 5], [-15, 2]].forEach(function (t, m) { var p = at(t[0], t[1]); W.lamps.push([p[0], p[1], m < 3 ? H1 + 2.9 : 2.6]); });
    var tx0 = tex(canvas(1024, 1024, function (g) {
      function sg(x, y, w, h, t, f, c) { g.font = f; g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + w / 2, y + h / 2 + 3, w - 8); }
      function glass(x, y, w, h) { var q = g.createLinearGradient(x, y, x + w, y + h); q.addColorStop(0, '#7f949c'); q.addColorStop(.5, '#465860'); q.addColorStop(1, '#5d717a'); g.fillStyle = q; g.fillRect(x, y, w, h); }
      g.fillStyle = '#b9bfc1'; g.fillRect(0, 0, 400, 240); [8, 138, 268].forEach(function (x) { glass(x, 8, 124, 224); }); g.fillStyle = '#c9ced0'; g.fillRect(400, 0, 260, 240); glass(410, 10, 240, 220); g.fillStyle = 'rgba(200,60,50,.8)'; g.fillRect(430, 60, 200, 16); g.fillStyle = '#d5d8d8'; g.fillRect(660, 0, 140, 240); glass(670, 10, 56, 222); glass(734, 10, 56, 222); g.fillStyle = '#eceae4'; g.fillRect(800, 0, 220, 240); g.fillStyle = 'rgba(70,70,75,.3)'; for (var y = 0; y < 240; y += 12) g.fillRect(800, y, 220, 2);
      sg(0, 250, 1024, 110, 'CENTRE COMERCIAL', '900 100px Rubik,Arial,sans-serif', '#2f6db5'); sg(0, 370, 420, 120, 'ARENA', '900 126px Rubik,Arial,sans-serif', '#c9a02c');
      g.fillStyle = '#eef6f5'; g.fillRect(430, 370, 590, 120); sg(430, 366, 590, 120, 'divino beach', '700 92px Rubik,Arial,sans-serif', '#1c9aa6');
      g.fillStyle = '#1a0f1c'; g.fillRect(0, 500, 700, 150); g.strokeStyle = '#ff3fa4'; g.lineWidth = 6; g.strokeRect(8, 508, 684, 134); g.shadowColor = '#ff3fa4'; g.shadowBlur = 22; sg(0, 500, 700, 150, 'Mala Pécora', 'italic 700 104px Georgia,serif', '#ffd0ea'); g.shadowBlur = 0;
      g.fillStyle = '#241726'; g.fillRect(0, 660, 620, 230); [[20, 150], [370, 230]].forEach(function (w) { var q = g.createLinearGradient(w[0], 690, w[0] + w[1], 860); q.addColorStop(0, '#ff5bb0'); q.addColorStop(.5, '#6a2a78'); q.addColorStop(1, '#2f7fd0'); g.fillStyle = q; g.fillRect(w[0], 690, w[1], 130); g.fillStyle = 'rgba(15,8,20,.55)'; for (var m = 0; m < w[1]; m += 34) g.fillRect(w[0] + m, 760 - (m * 7 % 30), 16, 60 + (m * 7 % 30)); }); g.fillStyle = '#0d070f'; g.fillRect(200, 680, 140, 210); g.fillStyle = 'rgba(255,90,180,.35)'; g.fillRect(214, 694, 112, 196);
      g.fillStyle = '#173f2f'; g.fillRect(710, 500, 310, 80); sg(710, 500, 310, 80, 'Azahara', '600 56px Georgia,serif', '#f5efdc'); g.fillStyle = '#1c9aa6'; g.fillRect(710, 590, 310, 60); sg(710, 590, 310, 60, 'pizza · arroces', '600 40px Rubik,Arial,sans-serif', '#ffffff');
      g.fillStyle = '#f6f0d8'; g.fillRect(640, 660, 120, 230); g.fillStyle = '#17171a'; g.beginPath(); g.arc(700, 750, 36, 0, 7); g.fill(); g.fillRect(680, 770, 40, 34); g.fillStyle = '#f6f0d8'; g.beginPath(); g.arc(686, 750, 10, 0, 7); g.arc(714, 750, 10, 0, 7); g.fill(); [688, 698, 708].forEach(function (x) { g.fillRect(x, 786, 4, 18); }); sg(640, 810, 120, 60, 'ESPECIAL', '700 24px Rubik,Arial,sans-serif', '#a01e1e');
      g.fillStyle = '#ffffff'; g.fillRect(1000, 1000, 24, 24); g.fillRect(0, 1000, 24, 24);
    }));
    [[C, new T.MeshLambertMaterial({ map: tx0, vertexColors: true, side: T.DoubleSide, alphaTest: .5 })], [N, new T.MeshBasicMaterial({ map: tx0, vertexColors: true, side: T.DoubleSide, alphaTest: .5 })]].forEach(function (m, n) { var e = new T.Mesh(m[0].geo(), m[1]); e.matrixAutoUpdate = false; if (!n) e.receiveShadow = true; else W.neon = m[1]; scene.add(e); });
    F = null;
  }
  map.b.forEach(function (b, bi) {
    var P = b[3], n = P.length / 2, fl = b[0], kd = b[1], o = { p: P, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, n: b[2], i: bi, k: kd, fl: fl }, cx = 0, cz = 0, ar = 0, i, j;
    for (i = 0; i < n; i++) { j = (i + 1) % n; var x = P[i * 2], z = P[i * 2 + 1]; cx += x / n; cz += z / n; ar += x * P[j * 2 + 1] - P[j * 2] * z; o.x0 = Math.min(o.x0, x); o.x1 = Math.max(o.x1, x); o.z0 = Math.min(o.z0, z); o.z1 = Math.max(o.z1, z); } ar = Math.abs(ar / 2); if (o.x0 > 178 && o.x1 < 241 && o.z0 > 417 && o.z1 < 478 || o.x0 > -935 && o.x1 < -860 && o.z0 > 50 && o.z1 < 125 || o.x0 > -407 && o.x1 < -342 && o.z0 > -318 && o.z1 < -257) { o.bal = true; o.e = []; o.cx = cx; o.cz = cz; o.area = 0; o.h = 7; o.n = ''; W.blds.push(o); return; }
    var hs = (Math.floor(cx / 13) * 7 + Math.floor(cz / 13) * 13 + 9000) >>> 0, big = kd === 'a', gid = map.g[bi], block = big ? (gid * 2654435 >>> 3) % 9973 : hs + bi, S = big ? FICHA[map.st[gid] || COMUN[block % COMUN.length]] : null, gf = kd === 'i' ? 0 : big ? 3.4 : 3.1, fh = 2.95, H = kd === 'i' ? (fl > 1 ? 8 : 6.4) : gf + (fl - 1) * fh; if (kd === 't') H += (bi * 37 % 10) * .06;
    o.h = H; o.gf = gf; o.fh = fh; o.cx = cx; o.cz = cz; o.area = ar; o.st = block % 7; W.blds.push(o); W.bgrid.put(o.x0 - 3, o.z0 - 3, o.x1 + 3, o.z1 + 3, o);
    o.S = S; o.g = gid; var col = o.col = S ? S.c : pal[kd][block % pal[kd].length], B = chunk(cx, cz, 'fac'), F = chunk(cx, cz, 'flat'), E = [], sd = bi % 97, sea = beachy(cx, cz), chal = kd === 'v' && Math.hypot(cx + 231, cz + 228) < 5, modern = kd === 'v' && hs % 4 === 0 && !chal, brick = (big && S.br) || (kd === 't' && (bi * 7) % 6 === 0);
    for (i = 0; i < n; i++) { j = (i + 1) % n; var ax = P[i * 2], az = P[i * 2 + 1], ex = P[j * 2] - ax, ez = P[j * 2 + 1] - az, L = Math.hypot(ex, ez); if (L < .12) continue; E.push({ l: L, x: ax, z: az, dx: ex / L, dz: ez / L, nx: ez / L, nz: -ex / L, f: b[4][i], i: i }); }
    if (chal) col = o.col = lin('#dda267');
    var mx = 0; E.forEach(function (e) { mx = Math.max(mx, e.l); });
    E.forEach(function (e, ei) {
      var x2 = e.x + e.dx * e.l, z2 = e.z + e.dz * e.l, bw = big ? 3.5 : kd === 't' ? 3.3 : 3.9, bays = Math.floor(e.l / bw + .45), up, gr, u0 = (ei * 5 + bi) % 40, party = e.f === '1', small = e.l < 2.1;
      if (party || small) { up = gr = LAY.plain; bays = Math.max(.1, e.l / 3.4); }
      else if (kd === 'i') { up = LAY.ind; gr = ei % 2 || e.f === '2' ? LAY.indoor : LAY.ind; bw = 4.6; bays = Math.max(1, Math.round(e.l / bw)); }
      else if (kd === 't') { bays = Math.max(1, bays); up = e.f === '2' ? (brick ? LAY.tbrick : LAY.tbal) : LAY.win; gr = e.f === '2' ? LAY.tdoor : LAY.villa; }
      else if (kd === 'v') { bays = Math.max(1, bays); up = modern ? LAY.modern : LAY.villa; gr = modern ? LAY.modern : LAY.vdoor; if (e.l < 3) up = gr = LAY.villa; }
      else { bays = Math.max(1, bays); gab = e.l < 16 && mx > e.l * 1.7 && (block + ei) % 3; up = S.up ? LAY[S.up] : gab ? (S.win ? LAY[S.win] : LAY.gable) : brick ? LAY.brick : e.l > 7 && !gab && (block % 2 || e.f === '2') ? LAY.terr : S.win ? LAY[S.win] : LAY.win; gr = S.gr ? LAY[S.gr] : gab ? LAY.plain : e.f === '2' && (sea < 95 || Math.hypot(cx, cz) < 110) ? LAY.shop : LAY.garage; e.g = gab; }
      e.up = up; var gab = !!e.g;
      if (kd === 'i') { wallq(B, e.x, e.z, x2, z2, 0, 4.2, e.nx, e.nz, col, u0, u0 + bays, 0, 1, gr, sd); wallq(B, e.x, e.z, x2, z2, 4.2, H + .3, e.nx, e.nz, col, u0, u0 + bays, 0, (H - 3.9) / 4.2, LAY.ind, sd); return; }
      wallq(B, e.x, e.z, x2, z2, 0, gf, e.nx, e.nz, col, u0, u0 + bays, 0, 1, gr, sd);
      if (fl > 1) wallq(B, e.x, e.z, x2, z2, gf, H, e.nx, e.nz, col, u0, u0 + bays, 0, fl - 1, up, sd);
      if (big && S.pl && !party) wallq(B, e.x + e.nx * .03, e.z + e.nz * .03, x2 + e.nx * .03, z2 + e.nz * .03, 0, 1.35, e.nx, e.nz, S.pl, 0, e.l / 3.4, 0, .4, LAY.plain, sd);
      if (big && S.tw && !party && !small && e.l > 6.5 && fl > 3 && (gab || mx < e.l * 1.2)) { // torre de escalera saliente
        var tw = 2.9, dp = .55, xm = e.x + e.dx * e.l / 2, zm = e.z + e.dz * e.l / 2; if (!W.blocked(xm + e.nx * 1.3, zm + e.nz * 1.3)) { F.box(xm + e.nx * dp / 2, 0, zm + e.nz * dp / 2, tw, H + 1.5, dp, e.dx, e.dz, S.tw); var fx = xm + e.nx * (dp + .015), fz = zm + e.nz * (dp + .015); wallq(B, fx - e.dx * tw / 2, fz - e.dz * tw / 2, fx + e.dx * tw / 2, fz + e.dz * tw / 2, gf, H, e.nx, e.nz, S.tw, 0, 1, 0, fl - 1, LAY[S.twl], sd); } }
      if (kd === 't' && e.f === '2' && e.l > 2) { F.box(e.x + e.dx * e.l / 2 + e.nx * .04, gf - .12, e.z + e.dz * e.l / 2 + e.nz * .04, e.l, .035, .05, e.dx, e.dz, cWire); if (bi % 3 === 0) F.box(e.x + e.dx * .25 + e.nx * .07, .2, e.z + e.dz * .25 + e.nz * .07, .1, H - .4, .1, e.dx, e.dz, bi % 2 ? cSlab : cTerra); }
    });
    E.sort(function (a, b) { return b.l - a.l; }); o.e = E;
    // cubiertas: teja inclinada donde la foto la muestra; el resto, la propia foto
    var cvx = n <= 6 && !b[7]; if (cvx) for (i = 0; i < n && cvx; i++) { var a = i * 2, c1 = (i + 1) % n * 2, d1 = (i + 2) % n * 2; if ((P[c1] - P[a]) * (P[d1 + 1] - P[c1 + 1]) - (P[c1 + 1] - P[a + 1]) * (P[d1] - P[c1]) < -.8) cvx = false; }
    var rc = new T.Color(b[5]).convertSRGBToLinear(), hip = b[6] && cvx && fl <= 4 && ar < 330 && ar > 22 && b[4].indexOf('1') < 0;
    if (hip) {
      var e0 = E[0], wd = ar / e0.l, rh = clamp(wd * .2, .7, 2.4), rg = Math.max(0, (e0.l - wd) / 2), t0 = [cx - e0.dx * rg, cz - e0.dz * rg], t1 = [cx + e0.dx * rg, cz + e0.dz * rg], TB = chunk(cx, cz, 'tile'), tc = rc.clone().multiplyScalar(clamp(.42 / (rc.r + .02), .9, 1.9));
      for (i = 0; i < n; i++) { j = (i + 1) % n; var f = function (x, z) { var l = Math.hypot(x - cx, z - cz) || 1; return [x + (x - cx) / l * .6, z + (z - cz) / l * .6]; }, A = f(P[i * 2], P[i * 2 + 1]), C = f(P[j * 2], P[j * 2 + 1]), lx = C[0] - A[0], lz = C[1] - A[1], ll = Math.hypot(lx, lz) || 1, onx = lz / ll, onz = -lx / ll, dA = (A[0] - cx) * e0.dx + (A[1] - cz) * e0.dz, dB = (C[0] - cx) * e0.dx + (C[1] - cz) * e0.dz, tA = dA > 0 ? t1 : t0, tB = dB > 0 ? t1 : t0, uu = function (x, z) { return [((x - A[0]) * lx + (z - A[1]) * lz) / ll / 1.6, Math.abs((x - A[0]) * onx + (z - A[1]) * onz) / 1.6]; }; var id = [[A[0], H - .12, A[1]], [C[0], H - .12, C[1]], [tB[0], H + rh, tB[1]], [tA[0], H + rh, tA[1]]].map(function (q) { var w = uu(q[0], q[2]); return TB.v(q[0], q[1], q[2], onx * .42, .9, onz * .42, tc, w[0], w[1]); }); TB.i.push(id[0], id[2], id[1], id[0], id[3], id[2]); F.box((A[0] + C[0]) / 2, H - .3, (A[1] + C[1]) / 2, ll, .2, .1, lx / ll, lz / ll, cSlab); }
      if (bi % 3 === 0) F.box(cx + e0.dx, H + rh * .5, cz + e0.dz, .7, rh * .5 + .8, .6, e0.dx, e0.dz, col);
    } else {
      var tc2 = clamp(Math.floor((cx + 1430) / 600), 0, 3), tr = clamp(Math.floor((cz + 980) / 490), 0, 3), tk = '' + tr + tc2, RB = roofB[tk] || (roofB[tk] = new Buf()); if (ptex[tk]) tri(RB, P, H, function (x, z) { return [(x + 1430 - tc2 * 600) / 600, 1 - (z + 980 - tr * 490) / 490]; }, cPh, b[7]);
      E.forEach(function (e) { if (e.f === '1' && kd !== 'a') return; var red = b[6] && kd === 't' && e.f === '2'; if (red) { var TB = chunk(cx, cz, 'tile'), tc = rc.clone().multiplyScalar(clamp(.42 / (rc.r + .02), .9, 1.9)), x2 = e.x + e.dx * e.l, z2 = e.z + e.dz * e.l, u = e.l / 1.6, id = [[e.x + e.nx * .55, H - .05, e.z + e.nz * .55, 0, 0], [x2 + e.nx * .55, H - .05, z2 + e.nz * .55, u, 0], [x2 - e.nx * 2.2, H + .75, z2 - e.nz * 2.2, u, 1.8], [e.x - e.nx * 2.2, H + .75, e.z - e.nz * 2.2, 0, 1.8]].map(function (q) { return TB.v(q[0], q[1], q[2], e.nx * .3, .95, e.nz * .3, tc, q[3], q[4]); }); TB.i.push(id[0], id[2], id[1], id[0], id[3], id[2]); F.box(e.x + e.dx * e.l / 2 + e.nx * .22, H - .28, e.z + e.dz * e.l / 2 + e.nz * .22, e.l, .22, .5, e.dx, e.dz, cSlab); } else if (kd !== 'i') F.box(e.x + e.dx * e.l / 2 - e.nx * .1, H - .02, e.z + e.dz * e.l / 2 - e.nz * .1, e.l, big ? .95 : .6, .2, e.dx, e.dz, brick ? cSlab : col, cTop); });
      if (big && ar > 90 && W.inPoly(P, cx, cz)) { var e1 = E[0]; F.box(cx, H, cz, 4, 2.7, 3.2, e1.dx, e1.dz, col, cTop); for (k = 0; k < Math.min(7, ar / 60); k++) { var ox = (R() - .5) * e1.l * .7, oz = (R() - .5) * 5, xx = cx + e1.dx * ox + e1.nx * oz, zz = cz + e1.dz * ox + e1.nz * oz; if (W.inPoly(P, xx, zz)) F.box(xx, H, zz, .9, .75 + (k % 3 === 0 ? .7 : 0), .5, e1.dx, e1.dz, k % 3 ? cMetal : cTank); } if (S.perg) for (k = 0; k < 9; k++) { var pq = (k - 4) * 1.5; F.box(cx + e1.dx * pq, H + 2.8, cz + e1.dz * pq, .22, .35, 9, e1.dx, e1.dz, cSlab); if (k % 4 === 0) [1, -1].forEach(function (q) { F.box(cx + e1.dx * pq + e1.nx * q * 4, H, cz + e1.dz * pq + e1.nz * q * 4, .3, 2.8, .3, e1.dx, e1.dz, col); }); }
        F.box(cx + e1.dx * 1.2, H + 2.7, cz + e1.dz * 1.2, .05, 2.6, .05, 1, 0, cMetal); F.box(cx + e1.dx * 1.2, H + 4.9, cz + e1.dz * 1.2, .9, .04, .04, 1, 0, cMetal); }
    }
  });
  progress(.55);

  // --- balcones: los que dibuja el Catastro, planta a planta
  var railCols = [lin('#f2f2ee'), lin('#a3a9ad'), lin('#efeae0'), lin('#33363a')], cGl = lin('#dfeeea');
  function railing(x, z, x2, z2, y, nx, nz, st, col) {
    var L = Math.hypot(x2 - x, z2 - z); if (L < .06) return; var dx = (x2 - x) / L, dz = (z2 - z) / L, F = chunk(x, z, 'flat');
    // canto del forjado, unido al antepecho cuando es macizo
    var y0 = y - .26, y1 = st > 3 && st < 6 ? y + (st === 4 ? .95 : .72) : y + .03;[[0, 1], [.1, -1]].forEach(function (k) { if (k[0] && y1 < y + .1) return; var ox = nx * -k[0], oz = nz * -k[0], yb = k[0] ? y : y0, id = [[x, yb, z], [x2, yb, z2], [x2, y1, z2], [x, y1, z]].map(function (q) { return F.v(q[0] + ox, q[1], q[2] + oz, nx * k[1], 0, nz * k[1], col); }); if (k[1] > 0) F.i.push(id[0], id[2], id[1], id[0], id[3], id[2]); else F.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); });
    if (y1 > y + .1) { var c = [[x, z], [x2, z2], [x2 - nx * .1, z2 - nz * .1], [x - nx * .1, z - nz * .1]].map(function (q) { return F.v(q[0], y1, q[1], 0, 1, 0, col); }); F.i.push(c[0], c[2], c[1], c[0], c[3], c[2]); }
    if (st === 5) { F.box((x + x2) / 2 - nx * .05, y + .92, (z + z2) / 2 - nz * .05, L, .045, .045, dx, dz, railCols[1]); }
    else if (st >= 0 && st < 4 || st === 6) { var B = chunk(x, z, st === 6 ? 'glass' : 'rail'), cc = st === 6 ? cGl : railCols[st], u = L / 1.2, e = [[x, y + .03, z, 0, 0], [x2, y + .03, z2, u, 0], [x2, y + 1.02, z2, u, 1], [x, y + 1.02, z, 0, 1]].map(function (q) { return B.v(q[0] - nx * .06, q[1], q[2] - nz * .06, nx, .2, nz, cc, q[3], q[4]); }); B.i.push(e[0], e[2], e[1], e[0], e[3], e[2]); if (st === 6) { F.box((x + x2) / 2 - nx * .06, y + 1, (z + z2) / 2 - nz * .06, L, .05, .05, dx, dz, railCols[0]); for (var s = 0; s < L; s += 1.5) F.box(x + dx * s - nx * .06, y, z + dz * s - nz * .06, .04, 1, .04, dx, dz, railCols[0]); } }
  }
  // losa de terraza: contorno exterior de pared a pared
  function slabAt(F, pts, y) { [[y + .02, 1, cTerra], [y - .26, -1, cSlab]].forEach(function (k) { var id = pts.map(function (p) { return F.v(p[0], k[0], p[1], 0, k[1], 0, k[2]); }); for (var i = 1; i < id.length - 1; i++) { var a = pts[0], q = pts[i], c = pts[i + 1], cr = (q[0] - a[0]) * (c[1] - a[1]) - (q[1] - a[1]) * (c[0] - a[0]); if ((cr > 0) === (k[1] > 0)) F.i.push(id[0], id[i + 1], id[i]); else F.i.push(id[0], id[i], id[i + 1]); } }); }
  function terrace(o, e, s0, s1, D, y, seedN) {
    var S = o.S, F = chunk(o.cx, o.cz, 'flat'), at = function (s, d) { return [e.x + e.dx * s + e.nx * d, e.z + e.dz * s + e.nz * d]; }, P = [at(s0, 0)], r = S.rnd ? Math.min(D - .1, 1.05) : 0, i, a;
    if (r) { for (i = 0; i <= 4; i++) { a = i / 4 * 1.571; P.push(at(s0 + r - Math.cos(a) * r, D - r + Math.sin(a) * r)); } for (i = 0; i <= 4; i++) { a = i / 4 * 1.571; P.push(at(s1 - r + Math.sin(a) * r, D - r + Math.cos(a) * r)); } } else P.push(at(s0, D), at(s1, D)); P.push(at(s1, 0));
    slabAt(F, P, y); for (i = 1; i < P.length; i++) { var dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l; if (nx * ((P[i][0] + P[i - 1][0]) / 2 - at((s0 + s1) / 2, .2)[0]) + nz * ((P[i][1] + P[i - 1][1]) / 2 - at((s0 + s1) / 2, .2)[1]) < 0) { nx = -nx; nz = -nz; } railing(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], y, nx, nz, S.r, S.b); }
    var n = Math.max(1, Math.round((s1 - s0) / 6.5)); if (!S.rnd) for (i = 0; i <= n; i += 1) { var s = lerp(s0 + .08, s1 - .08, i / n), q = at(s, D * .5); if (i && i < n) F.box(q[0], y, q[1], .12, o.fh - .26, D * .92, e.dx, e.dz, o.col); }
    for (i = 0; i < n; i++) if ((seedN + i * 7) % 6 === 0) { q = at(lerp(s0, s1, (i + .5) / n), D - .15); awning(q[0], q[1], e.dx, e.dz, e.nx, e.nz, (s1 - s0) / n * .86, y + 2.6, awC[(o.g + i) % 5]); }
  }
  function awning(x, z, dx, dz, nx, nz, L, y, c) { var B = chunk(x, z, 'leaf'), a = [[-L / 2, 0, y], [L / 2, 0, y], [L / 2, 1.25, y - .75], [-L / 2, 1.25, y - .75]].map(function (q) { return B.v(x + dx * q[0] + nx * q[1], q[2], z + dz * q[0] + nz * q[1], nx * .4, .9, nz * .4, c); }); B.i.push(a[0], a[2], a[1], a[0], a[3], a[2]); }
  var awC = ['#3f6f8f', '#c98a4a', '#e8e0cc', '#4f7a5a', '#a8483a'].map(lin);
  map.bal.forEach(function (b, bi) {
    var P = b[1], n = P.length / 2, cx = 0, cz = 0, i, j, ar = 0; for (i = 0; i < n; i++) { cx += P[i * 2] / n; cz += P[i * 2 + 1] / n; j = (i + 1) % n; ar += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; } if (ar < 0) { var Q = []; for (i = n - 1; i >= 0; i--) Q.push(P[i * 2], P[i * 2 + 1]); P = Q; }
    var own = W.blds[b[2]]; if (!own) return; own.bal = true; var F = chunk(cx, cz, 'flat'), S = own.S, st = S ? S.r : own.i % 4, bc = S ? S.b : cSlab, top = Math.min(b[0], own.fl - 1);
    var vis = []; for (i = 0; i < n; i++) { j = (i + 1) % n; var ex = P[j * 2] - P[i * 2], ez = P[j * 2 + 1] - P[i * 2 + 1], L = Math.hypot(ex, ez) || 1, nx = ez / L, nz = -ex / L; if (!W.blocked((P[i * 2] + P[j * 2]) / 2 + nx * .75, (P[i * 2 + 1] + P[j * 2 + 1]) / 2 + nz * .75)) vis.push([P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1], nx, nz, L]); }
    for (var f = 0; f < top; f++) { var y = own.gf + f * own.fh; tri(F, P, y + .02, function () { return [0, 0]; }, cTerra); vis.forEach(function (v, vi) { railing(v[0], v[1], v[2], v[3], y, v[4], v[5], st, bc); if (vi === 0 && v[6] > 2 && v[6] < 9 && (bi * 7 + f * 3) % 5 === 0) awning((v[0] + v[2]) / 2 - v[4] * .15, (v[1] + v[3]) / 2 - v[5] * .15, (v[2] - v[0]) / v[6], (v[3] - v[1]) / v[6], v[4], v[5], v[6] * .9, y + 2.6, awC[(own.g + bi) % 5]); }); var U = F.p.length / 3, I = F.i.length; tri(F, P, y - .26, function () { return [0, 0]; }, cSlab); for (var q = U; q < F.p.length / 3; q++) F.n[q * 3 + 1] = -1; for (q = I; q < F.i.length; q += 3) { var tq = F.i[q]; F.i[q] = F.i[q + 1]; F.i[q + 1] = tq; } }
  });
  // terrazas en los bloques sin balcón dibujado: corridas o por viviendas, según la ficha
  W.blds.forEach(function (o) {
    if (o.k !== 'a' || o.bal || o.S.no || o.area < 70 || o.fl < 4) return; var c = 0, S = o.S;
    o.e.forEach(function (e, ei) {
      if (c > 1 || e.l < 6 || e.g || e.f === '1') return; var D = S.rnd ? 1.5 : 1.3, xm = e.x + e.dx * e.l / 2, zm = e.z + e.dz * e.l / 2; if (W.blocked(xm + e.nx * (D + 1.2), zm + e.nz * (D + 1.2)) || W.blocked(xm + e.nx * .6, zm + e.nz * .6)) return; c++;
      var U = [], s; if (S.seg && e.l > 9) { var n = Math.max(1, Math.floor((e.l + 1.6) / 7)), w = e.l / n; for (s = 0; s < n; s++) U.push([s * w + .7, (s + 1) * w - .9]); } else U.push([.15, e.l - .15]);
      for (var f = 0; f < o.fl - 1; f++) U.forEach(function (u, ui) { terrace(o, e, u[0], u[1], D, o.gf + f * o.fh, o.i * 3 + f * 5 + ui); });
      if (S.arc) U.forEach(function (u) { var F = chunk(o.cx, o.cz, 'flat'), m = (u[0] + u[1]) / 2, r = (u[1] - u[0]) / 2; for (var k = 0; k < 8; k++) { var a = (k + .5) / 8 * 3.1416, s = m - Math.cos(a) * r; F.box(e.x + e.dx * s + e.nx * .6, o.h + Math.sin(a) * 1.5 - .25, e.z + e.dz * s + e.nz * .6, r * .42, .4, 1.2, e.dx, e.dz, o.col); } });
    });
  });
  M.glass = mat({ vertexColors: true, side: T.DoubleSide, transparent: true, opacity: .62, depthWrite: false });
  M.rail = mat({ vertexColors: true, side: T.DoubleSide, alphaTest: .4, map: tex(canvas(128, 128, function (g) { g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 10); g.fillRect(0, 112, 128, 8); for (var i = 0; i < 9; i++) g.fillRect(i * 14.2, 0, 5, 120); }), true) });
  M.tile = mat({ vertexColors: true, side: T.DoubleSide, map: tex(canvas(256, 256, function (g) { for (var j = 0; j < 4; j++) for (var i = 0; i < 8; i++) { var q = g.createLinearGradient(i * 32, 0, i * 32 + 32, 0), v = 205 + Math.random() * 50; q.addColorStop(0, 'rgb(95,90,88)'); q.addColorStop(.35, 'rgb(' + v + ',' + v + ',' + v + ')'); q.addColorStop(.7, 'rgb(' + (v - 40) + ',' + (v - 44) + ',' + (v - 46) + ')'); q.addColorStop(1, 'rgb(80,74,72)'); g.fillStyle = q; g.fillRect(i * 32, j * 64, 32, 64); g.fillStyle = 'rgba(30,20,20,.45)'; g.fillRect(i * 32, j * 64 + 58, 32, 6); } }), true) });
  // cubiertas con la foto
  Object.keys(roofB).forEach(function (k) { if (!ptex[k] || !roofB[k].i.length) return; var me = new T.Mesh(roofB[k].geo(), photoMat(ptex[k], '.35')); me.receiveShadow = true; scene.add(me); });

  // --- muros de parcela con seto
  var cCap = lin('#e9dfcc'), hedgeC = lin('#ffffff');
  map.wl.forEach(function (w, wi) {
    var dx = w[2] - w[0], dz = w[3] - w[1], L = Math.hypot(dx, dz); dx /= L; dz /= L; var mx = (w[0] + w[2]) / 2, mz = (w[1] + w[3]) / 2, bad = false; for (var s = 0; s <= L; s += 3) { var x = w[0] + dx * s, z = w[1] + dz * s, nw = W.nearWay(x, z); if (nw && nw.d < nw.w.w / 2 + (nw.w.t ? .3 : .7)) bad = true; if (W.blocked(x, z)) bad = true; } if (bad || W.coastX(mz) - mx < 40 || Math.hypot(mx + 212, mz + 214) < 17 || Math.hypot(mx - 230, mz - 440) < 27 || Math.hypot(mx + 275, mz + 308) < 8 || mx < -385 && mx > -404 && mz > -279 && mz < -259 || mx > -363 && mx < -338 && mz > -319 && mz < -284) return;
    var B = chunk(mx, mz, 'fac'), h = 1.65 + (wi % 4) * .12, nx = dz * .13, nz = -dx * .13, u = L / 3.4, c = pal.v[wi % 9]; wallq(B, w[0] + nx, w[1] + nz, w[2] + nx, w[3] + nz, 0, h, dz, -dx, c, 0, u, 0, 1, LAY.fence, wi % 50); wallq(B, w[2] - nx, w[3] - nz, w[0] - nx, w[1] - nz, 0, h, -dz, dx, c, 0, u, 0, 1, LAY.fence, wi % 50);
    var o = { p: [w[0] + nx, w[1] + nz, w[2] + nx, w[3] + nz, w[2] - nx, w[3] - nz, w[0] - nx, w[1] - nz], h: h, i: -1 }; o.x0 = Math.min(w[0], w[2]) - .2; o.x1 = Math.max(w[0], w[2]) + .2; o.z0 = Math.min(w[1], w[3]) - .2; o.z1 = Math.max(w[1], w[3]) + .2; W.bgrid.put(o.x0 - 3, o.z0 - 3, o.x1 + 3, o.z1 + 3, o); chunk(mx, mz, 'flat').box(mx, h - .02, mz, L, .06, .3, dx, dz, wi % 2 ? cCap : lin('#4b6a3a'));
  });

  // --- piscinas
  var cPool = lin('#4fb9d6'), cEdge = lin('#efe8da');
  map.pools.forEach(function (P) { var n = P.length / 2, cx = 0, cz = 0, i; for (i = 0; i < n; i++) { cx += P[i * 2] / n; cz += P[i * 2 + 1] / n; }[[1.12, .05, cEdge], [1, .09, cPool]].forEach(function (L) { var Q = []; for (i = 0; i < n; i++) Q.push(cx + (P[i * 2] - cx) * L[0], cz + (P[i * 2 + 1] - cz) * L[0]); tri(chunk(cx, cz, L[2] === cPool ? 'water' : 'flat'), Q, L[1] + (campZone(cx, cz) ? .055 : 0), function (x, z) { return [x / 5, z / 5]; }, L[2]); }); });
  M.water = mat({ vertexColors: true, map: tex(canvas(256, 256, function (g) { g.fillStyle = '#d6eef2'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,.55)'; for (var i = 0; i < 90; i++) { g.lineWidth = 1 + Math.random() * 2; g.beginPath(); var x = Math.random() * 256, y = Math.random() * 256; g.moveTo(x, y); g.bezierCurveTo(x + 20, y - 22, x + 40, y + 24, x + 60, y); g.stroke(); } }), true) });

  // --- vegetación y mobiliario
  var lamp = makeLamp(), umb = [['#c9553d', '#efe6d4'], ['#2f7f94', '#efe6d4'], ['#d9a13b', '#f4f0e6'], ['#4d8a68', '#efe6d4']].map(makeUmbrella), mt = new T.Matrix4(), qt = new T.Quaternion(), up = new T.Vector3(0, 1, 0), x, z, w;
  W.lamps = []; W.trunks = new Grid(12);
  function put(g, x, z, s, r, mn, col) { mt.compose(new T.Vector3(x, W.height(x, z), z), qt.setFromAxisAngle(up, r), new T.Vector3(s, s, s)); chunk(x, z, mn || 'flat').add(g, mt, col); }
  function free(x, z, r) { return !W.push(x, z, r).on; }
  function onRoadOther(x, z) { var w = W.nearWay(x, z, true); return w && w.d < w.w.w / 2 + .5; }
  function trunk(x, z, r) { W.trunks.put(x - 1.5, z - 1.5, x + 1.5, z + 1.5, { x: x, z: z, r: r }); }
  function plant(k, x, z, s, sy, c) { var t = chunk(x, z).t; (t[k] || (t[k] = [])).push([x, W.height(x, z), z, s, sy, R() * 6.283, c]); }
  function washAt(x, z, s) { plant('wash', x, z, s, s * (.85 + R() * .3), white); trunk(x, z, .22); }
  function palmAt(x, z, s) { plant('palm', x, z, s, s * (.9 + R() * .35), white); trunk(x, z, .28); }
  map.w.forEach(function (w, wi) {
    var s, p;
    if (w.t === 1) for (s = 6; s < w.len; s += 13)[1, -1].forEach(function (sd) { p = W.wayAt(w, s); x = p.x - p.dz * sd * (w.w / 2 + .9); z = p.z + p.dx * sd * (w.w / 2 + .9); if (free(x, z, 1.2) && !nearCross(x, z, 6) && !onRoadOther(x, z) && W.ground(x, z) !== 3) palmAt(x, z, .9 + R() * .25); });
    if (w.t === 0 && !w.rb && /Nept|de la Mar|Alacant|Corts|Fàtima|Francisco/.test(w.n)) for (s = 9; s < w.len - 8; s += 12) { p = W.wayAt(w, s); var sd = w.o ? -1 : Math.floor(s / 12) % 2 ? 1 : -1; x = p.x - p.dz * sd * (w.w / 2 + 1); z = p.z + p.dx * sd * (w.w / 2 + 1); var nw = W.nearWay(x, z); if (nw && nw.d > nw.w.w / 2 + .8 && free(x, z, 1.1) && !nearCross(x, z, 10)) washAt(x, z, .95 + R() * .2); }
    // seto de la mediana y de los aparcamientos
    if (w.t === 0 && w.o && !w.rb && /Nept|de la Mar|Alacant/.test(w.n)) for (s = 8; s < w.len - 8; s += 4) { p = W.wayAt(w, s); x = p.x + p.dz * (w.w / 2 + 1); z = p.z - p.dx * (w.w / 2 + 1); if (nearCross(x, z, 11) || onRoadOther(x, z) || !free(x, z, .6) || Math.floor(s / 4) % 6 === 5) continue; var hb = chunk(x, z, 'hedge'), hk = hb.p.length / 3; hb.box(x, .05, z, 4.05, .85, 1, p.dx, p.dz, white); for (var hv = hk; hv < hb.p.length / 3; hv++) { var hq = hv - hk, fc = hq >> 2, cn = hq % 4; if (fc < 4) { hb.u[hv * 2] = (cn === 1 || cn === 2 ? (fc % 2 ? .25 : 1) : 0); hb.u[hv * 2 + 1] = cn > 1 ? .22 : 0; } else { hb.u[hv * 2] = cn === 1 || cn === 2 ? 1 : 0; hb.u[hv * 2 + 1] = cn > 1 ? .25 : 0; } } }
    // tapas de registro
    if (w.t === 0) for (s = 17 + wi % 9; s < w.len - 6; s += 41) { p = W.wayAt(w, s); var ms = (wi % 2 ? 1 : -1) * w.w * .22, mx0 = p.x - p.dz * ms, mz0 = p.z + p.dx * ms, MB = chunk(mx0, mz0, 'road'), mc = MB.v(mx0, .1, mz0, 0, 1, 0, cTapa, 0, 0); for (var mk2 = 0; mk2 <= 10; mk2++) { var ma = mk2 * .6283; MB.v(mx0 + Math.cos(ma) * .37, .1, mz0 + Math.sin(ma) * .37, 0, 1, 0, cTapa, ma, 0); if (mk2) MB.i.push(mc, mc + mk2 + 1, mc + mk2); } }
    if (w.t < 2 && !w.rb) for (s = 14; s < w.len - 6; s += 30) { p = W.wayAt(w, s); sd = (wi + Math.floor(s / 30)) % 2 ? 1 : -1; x = p.x - p.dz * sd * (w.w / 2 + .75); z = p.z + p.dx * sd * (w.w / 2 + .75); if (!onRoadOther(x, z) && free(x, z, .3)) { mt.compose(new T.Vector3(x, W.height(x, z), z), qt.setFromAxisAngle(up, Math.atan2(p.dz * sd, -p.dx * sd)), new T.Vector3(1, 1, 1)); chunk(x, z, 'flat').add(lamp, mt); W.lamps.push([x + p.dz * sd * 1.5, z - p.dx * sd * 1.5]); trunk(x, z, .12); } }
    // contenedores de reciclaje
    if (w.t === 0 && !w.rb && w.len > 70 && w.w > 5 && wi % 2) { p = W.wayAt(w, w.len * .37); sd = wi % 4 === 1 ? 1 : -1; ['#5d6266', '#d9b321', '#2f66a8', '#3b7a4d'].forEach(function (c, i) { var s = (i - 1.5) * 2, x = p.x + p.dx * s - p.dz * sd * (w.w / 2 + .95), z = p.z + p.dz * s + p.dx * sd * (w.w / 2 + .95); if (!free(x, z, .7) || nearCross(x, z, 9) || onRoadOther(x, z)) return; var F = chunk(x, z, 'flat'), cc = lin(c); F.box(x, .15, z, 1.55, 1.15, 1, p.dx, p.dz, cc); F.box(x, 1.3, z, 1.3, .22, .8, p.dx, p.dz, cc.clone().multiplyScalar(.85)); F.box(x, 0, z, 1.3, .15, .8, p.dx, p.dz, lin('#222')); F.box(x + p.dz * sd * .5, .95, z - p.dx * sd * .5, .5, .2, .04, p.dx, p.dz, lin('#1d1f21')); var q = { p: [x - .8, z - .8, x + .8, z - .8, x + .8, z + .8, x - .8, z + .8], x0: x - .8, x1: x + .8, z0: z - .8, z1: z + .8, h: 1.5, i: -1 }; W.bgrid.put(x - 3, z - 3, x + 3, z + 3, q); }); }
  });
  // señal de paso de peatones junto a algunos cruces
  map.N.forEach(function (n, i) { var A = W.adj[i]; if (!A || A.length < 3 || A.length > 4 || i % 2) return; var e = A[i % A.length], w = map.w[e.w]; if (!w || w.rb || e.l < 20) return; var b = map.N[e.to], dx = (b[0] - n[0]) / e.l, dz = (b[1] - n[1]) / e.l, o = w.w / 2 + .7, x = n[0] + dx * 11.6 - dz * o, z = n[1] + dz * 11.6 + dx * o; if (onRoadOther(x, z) || !free(x, z, .3)) return; var F = chunk(x, z, 'flat'); F.box(x, 0, z, .07, 2.75, .07, dx, dz, lin('#9aa1a5')); F.box(x, 2.1, z, .05, .62, .62, dx, dz, lin('#1f56a8'));[1, -1].forEach(function (s) { var q = s * .032, v = [[-.24, 2.17], [.24, 2.17], [0, 2.62]].map(function (t) { return F.v(x + dx * q - dz * t[0], t[1], z + dz * q + dx * t[0], dx * s, 0, dz * s, lin('#ffffff')); }); if (s > 0) F.i.push(v[0], v[2], v[1]); else F.i.push(v[0], v[1], v[2]); }); });
  // árboles detectados en la foto aérea, uno a uno
  for (i = 0; i < map.tr.length; i += 4) { x = map.tr[i] / 10; z = map.tr[i + 1] / 10; var r = map.tr[i + 2] / 10, c = map.tr[i + 3]; var rw = W.nearWay(x, z); if (rw && rw.d < rw.w.w / 2 + 1.9 || W.blocked(x, z) || AR.zone(x, z) || campZone(x, z) || W.coastX(z) - x < 34) continue; var cr = (c >> 16) / 255, cg = (c >> 8 & 255) / 255, cb = (c & 255) / 255, l = (cr + cg + cb) / 3 || .3, tint = new T.Color(clamp(.55 + cr / l * .33, .7, 1.05), clamp(.62 + cg / l * .33, .8, 1.1), clamp(.5 + cb / l * .3, .6, 1)).multiplyScalar(clamp(.62 + l * .75, .72, 1.05)); var ca = x > -945 && x < -780 && z > 80 && z < 260 && !W.blocked(x, z), hu = W.ground(x, z) === 2 && Math.abs(x) > 60 && !ca, orch = r < 2.15; if (!orch && hu && R() < .8) { orch = true; r *= .72; } plant(orch ? (hu && r < 2.1 && map.tr[i + 2] < 22 ? 'orange' : 'bush') : 'tree', x, z, orch ? clamp(r, 1.1, 2.1) : r * .95, orch ? clamp(r, 1.1, 1.9) * (.95 + R() * .2) : r * (1.0 + R() * .35), tint); if (!orch || hu && map.tr[i + 2] < 22) trunk(x, z, orch ? .3 : .25); }
  for (i = 0; i < 3800; i++) { z = lerp(B0[2], B0[3], R()); x = W.coastX(z) - 34 - R() * 75; if (W.ground(x, z) === 4 || onRoadOther(x, z)) continue; var pc = W.photo(x, z), lm = (pc[0] + pc[1] + pc[2]) / 3; if (lm > 158 || lm < 60 || Math.abs(pc[0] - pc[2]) > 60) continue; w = W.nearWay(x, z); if (w && w.d < w.w.w / 2 + 1) continue; if (free(x, z, .8) && !AR.zone(x, z) && !campZone(x, z)) plant('tuft', x, z, .9 + R() * .9, .8 + R() * .8, white); }
  // playa
  for (z = B0[2] + 40; z < B0[3] - 30; z += 6.5) for (k = 0; k < 2; k++) { if (R() < .45) continue; var uz = z + R() * 5; x = W.coastX(uz) - 13 - k * 9 - R() * 5; if (W.ground(x, uz) !== 3 || Math.hypot(x + 198, uz + 411) < 19) continue; put(umb[Math.floor(R() * 4)], x, uz, 1, R() * 6, 'leaf'); chunk(x, uz, 'flat').box(x + 1.4, W.height(x, uz) + .01, uz + .6, 1.9, .05, .85, .8, .6, [lin('#c9664d'), lin('#3d8a80'), lin('#d9c06a'), lin('#6d86a8')][Math.floor(R() * 4)]); }
  var cWood = lin('#9c7a56'); for (z = B0[2] + 90; z < B0[3]; z += 118) { var c0 = W.coastX(z); for (k = -62; k < -14; k += 1) { x = c0 + k; if (W.ground(x, z) !== 4 && !W.blocked(x, z) && Math.hypot(x + 198, z + 411) > 15) chunk(x, z, 'flat').box(x, W.height(x, z), z, .92, .1, 1.8, 1, 0, k % 2 ? cWood : lin('#927050')); } }
  for (z = -700; z < 900; z += 260) { x = W.coastX(z) - 24; var Bf = chunk(x, z, 'flat'), h0 = W.height(x, z);[[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { Bf.box(x + q[0], h0, z + q[1], .15, 2.4, .15, 1, 0, cWood); }); Bf.box(x, h0 + 2.4, z, 2.5, .15, 2.5, 1, 0, cSlab); Bf.box(x - 1.1, h0 + 2.55, z, .15, 1.7, 2.5, 1, 0, lin('#b8392c')); Bf.box(x, h0 + 4.25, z, 2.8, .12, 2.8, 1, 0, lin('#b8392c')); trunk(x, z, 1.3); }
  progress(.8);

  // --- locales y rótulos
  // Trangol: pérgola de madera, bombillas y sofás blancos sobre la arena
  var MENU = { 'Chiringuito Trangol': [{ n: 'Kikos', p: 2, h: 40 }, { n: 'Alhambra verde', p: 3, beer: 1 }], 'Casa Carmen': [{ n: 'Tellinas', p: 9, h: 70 }, { n: 'Tercio de Mahou', p: 3, beer: 1 }], 'Mala Pécora': [{ n: 'Cubata', p: 6, hurt: 25 }, { n: 'Chupito', p: 3, hurt: 10 }], 'El 24 horas': [{ n: 'Cerveza', p: 2, beer: 1 }, { n: 'Cubata', p: 5, beer: 2 }], 'El Portal': [{ n: 'Bravas', p: 5, h: 45 }, { n: 'Tercio', p: 3, beer: 1 }], 'Nou Salobre': [{ n: 'Tabla de quesos', p: 8, h: 60 }, { n: 'Copa de vino', p: 3, beer: 1 }], 'Camping L’Aventura': [{ n: 'Sardinas', p: 6, h: 60 }, { n: 'Agua', p: 1, h: 10 }], 'Supermercado Charter': [{ n: 'Bocadillo', p: 3, h: 45 }, { n: 'Café', p: 1, sober: 1 }], 'La Última': [{ n: 'Agua', p: 1, h: 10 }, { n: 'Botella especial', p: 0, kill: 1 }], 'Divino Beach': [{ n: 'Pizza', p: 11, h: 80 }, { n: 'Limonada', p: 3, h: 25 }] };
  // --- Bloque rojo de Roger de Llúria con Piles, medido sobre fotos de calle.
  // Ejes locales: u por Piles (0..51.6), v por Roger de Llúria (0..36.1), con el origen en la esquina de las dos calles.
  // Cada cara se dibuja con f(a, d): a a lo largo, d hacia fuera de la línea de fachada
  (function () {
    var A = [-406.1, -287.8], U = 51.6, V = 36.1, pu = [.8226, -.5686], pv = [.5686, .8226], F = chunk(-374.7, -287.5, 'flat'), C = new Buf(), L = new Buf(), rr = rng(77), i, k;
    var red = lin('#b76960'), redD = lin('#a0544e'), wh = lin('#efeeea'), whd = lin('#d6d4ce'), one = lin('#ffffff'), al = lin('#c9cdd0'), brn = lin('#6b4a35'), ceil = lin('#b9b4aa'), mar = lin('#a3a7ab'), pav = lin('#b06d64'), pave = lin('#d6c6b6'), gls = lin('#c6c8c4'), dk = lin('#2b2c2e');
    var Y0 = 1.5, S1 = 4.6, FH = 2.9, TOP = S1 + 5 * FH;
    function W2(u, v) { return [A[0] + pu[0] * u + pv[0] * v, A[1] + pu[1] * u + pv[1] * v]; }
    function face(fn, d, n) { return { at: fn, dx: d[0], dz: d[1], nx: n[0], nz: n[1] }; }
    var PI = face(function (a, d) { return W2(a, -d); }, pu, [-pv[0], -pv[1]]), JA = face(function (a, d) { return W2(a, V + d); }, pu, pv), LL = face(function (a, d) { return W2(-d, a); }, pv, [-pu[0], -pu[1]]), ES = face(function (a, d) { return W2(U + d, a); }, pv, pu);
    function B(f, a, y, d, l, h, w, c, t) { var p = f.at(a, d); F.box(p[0], y, p[1], l, h, w, f.dx, f.dz, c, t); }
    // caja definida por sus límites: a0..a1, d0..d1
    function X(f, a0, a1, d0, d1, y0, y1, c, t) { B(f, (a0 + a1) / 2, y0, (d0 + d1) / 2, a1 - a0, y1 - y0, d1 - d0, c, t); if (y0 > 2.5) q4(F, [[a0, d0], [a1, d0], [a1, d1], [a0, d1]].map(function (q) { q = f.at(q[0], q[1]); return [q[0], y0, q[1]]; }), [0, -1, 0], c); }
    function q4(M, P, n, c, uv) { // cuadrilátero que siempre mira hacia n
      var a = P[0], b = P[1], e = P[2], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2], s = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
      var id = P.map(function (p, m) { return M.v(p[0], p[1], p[2], n[0], n[1], n[2], c, uv ? uv[m][0] / 1024 : 0, uv ? 1 - uv[m][1] / 1024 : 0); }); if (s > 0) M.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); else M.i.push(id[0], id[2], id[1], id[0], id[3], id[2]);
    }
    function Q(f, a0, a1, y0, y1, d, t, c, M) { var p = f.at(a0, d), q = f.at(a1, d), x0 = t[0] + .5, x1 = t[0] + t[2] - .5, v0 = t[1] + t[3] - .5, v1 = t[1] + .5; if (f.dx * f.nz - f.dz * f.nx > 0) { var s = x0; x0 = x1; x1 = s; } q4(M || C, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], [f.nx, 0, f.nz], c || one, [[x1, v0], [x0, v0], [x0, v1], [x1, v1]]); if (!M && (t === SHH || t === WIN) && rr() < .75) Q(f, a0 + .08, a1 - .08, t === SHH ? y0 : y0, t === SHH ? lerp(y0, y1, .5) : y1 - .06, d + .02, LIT, one, L); }
    // pared lateral, perpendicular a la cara
    function side(f, a, d0, d1, y0, y1, dir, t, c) { var p = f.at(a, d0), q = f.at(a, d1); q4(C, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], [f.dx * dir, 0, f.dz * dir], c || one, [[t[0] + 1, t[1] + t[3] - 1], [t[0] + t[2] - 1, t[1] + t[3] - 1], [t[0] + t[2] - 1, t[1] + 1], [t[0] + 1, t[1] + 1]]); }
    var CON = [0, 0, 512, 128], STU = [512, 0, 256, 256], DOR = [768, 0, 256, 256], LAT = [0, 128, 512, 384], SHU = [512, 256, 160, 160], SHH = [672, 256, 160, 160], WIN = [832, 256, 160, 160], GAR = [0, 512, 256, 192], STR = [256, 512, 512, 64], GRI = [256, 592, 160, 208], MAR = [416, 592, 200, 60], AWN = [416, 660, 256, 40], AWB = [416, 704, 256, 40], SIG = [620, 592, 200, 80], ACU = [832, 416, 128, 100], LIT = [832, 592, 160, 160];

    // estuco rojo sobre un paño: trozos de unos 6 m para que las manchas no se estiren
    function stucco(f, a0, a1, y0, y1, d, c) { var n = Math.max(1, Math.round((a1 - a0) / 6)); for (var m = 0; m < n; m++) Q(f, lerp(a0, a1, m / n), lerp(a0, a1, (m + 1) / n), y0, y1, d, STU, c); }

    // antepecho de hormigón: tramos rectos; el tramo con hueco baja por el centro y lleva la barandilla de barras
    function para(p, q, y, cut, hh) {
      var l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l, nx = p[2], nz = p[3], H1 = hh || .98, H0 = .6, th = .11, e = Math.min(1, l * .17), br = cut ? [[0, H1], [e, H1], [e + .42, H0], [l - e - .42, H0], [l - e, H1], [l, H1]] : [[0, H1], [l, H1]], yb = y - .27, m;
      function pt(s, h, o) { return [p[0] + dx * s - nx * o, h, p[1] + dz * s - nz * o]; }
      function uv(s, h) { return [CON[0] + 2 + (s % 40) / 40 * 508, CON[1] + 126 - (h - yb) / 1.36 * 124]; }
      for (m = 1; m < br.length; m++) { var a = br[m - 1], b = br[m], P = [pt(a[0], yb, 0), pt(b[0], yb, 0), pt(b[0], y + b[1], 0), pt(a[0], y + a[1], 0)]; q4(C, P, [nx, 0, nz], one, [uv(a[0] * 3 + p[0] * 0, yb), uv(b[0] * 3, yb), uv(b[0] * 3, y + b[1]), uv(a[0] * 3, y + a[1])]); q4(F, [pt(a[0], y, th), pt(b[0], y, th), pt(b[0], y + b[1], th), pt(a[0], y + a[1], th)], [-nx, 0, -nz], whd); q4(F, [pt(a[0], y + a[1], 0), pt(b[0], y + b[1], 0), pt(b[0], y + b[1], th), pt(a[0], y + a[1], th)], [0, 1, 0], wh); }
      F.box(p[0] + dx * l / 2 + nx * .025, y - .29, p[1] + dz * l / 2 + nz * .025, l + .03, .2, .05, dx, dz, whd);
      if (cut) { var r0 = e + .12, r1 = l - e - .12, c = pt((r0 + r1) / 2, 0, th / 2);[.7, .81, .94].forEach(function (h, z) { F.box(c[0], y + h, c[2], r1 - r0 - (z < 2 ? .16 : 0), .035, .035, dx, dz, al); }); var np = Math.max(2, Math.round((r1 - r0) / 1.5)); for (m = 0; m <= np; m++) { c = pt(lerp(r0 + .3, r1 - .3, m / np), 0, th / 2); F.box(c[0], y + H0, c[2], .04, .38, .04, dx, dz, al); } }
    }
    // cadena de puntos (a, d) de una cara, con la normal hacia fuera; cuts dice qué tramos llevan hueco
    function chain(f, P, y, cuts, hh) { for (var m = 1; m < P.length; m++) { var a = P[m - 1], b = P[m], l = Math.hypot(b[0] - a[0], b[1] - a[1]), na = -(b[1] - a[1]) / l, nd = (b[0] - a[0]) / l, n = [f.dx * na + f.nx * nd, f.dz * na + f.nz * nd], p = f.at(a[0], a[1]), q = f.at(b[0], b[1]); para([p[0], p[1], n[0], n[1]], [q[0], q[1]], y, cuts.indexOf(m) >= 0, hh); } }
    function slab(f, P, y) { var w = [].concat.apply([], P.map(function (p) { return f.at(p[0], p[1]); })), Pw = P.map(function (p) { return f.at(p[0], p[1]); }); slabAt(F, Pw, y); }
    function awn(f, a0, a1, d, y, t) { Q(f, a0, a1, y - .3, y, d, t); B(f, (a0 + a1) / 2, y - .02, d - .06, a1 - a0, .09, .1, whd); }

    // --- cuerpo
    var WD = -2.1, J = [7.2, 13.4, 19.6, 25.8, 32, 38.2, 44.4];
    X(PI, 0, U, -V - WD, WD, S1 - .3, TOP, red); // plantas altas
    X(PI, .8, U - .8, -V + 2.6, -4.3, 0, S1 - .3, redD); // planta baja, retranqueada
    // remate: losa blanca que vuela sobre las terrazas
    X(PI, -.45, U + .45, -V - .2, .2, TOP, TOP + .3, wh); (function () { var a = [W2(.5, .8), W2(U - .5, .8), W2(U - .5, V - .8), W2(.5, V - .8)]; tri(F, [].concat.apply([], a), TOP + .33, function () { return [0, 0]; }, lin('#8f5a4d')); })();
    [[.5, U - .5, -1, -.8], [.5, U - .5, -V + .8, -V + 1]].forEach(function (r) { X(PI, r[0], r[1], r[2], r[3], TOP + .3, TOP + .62, wh); });[.5, U - .7].forEach(function (a) { X(PI, a, a + .2, -V + .8, -.8, TOP + .3, TOP + .62, wh); });
    [[2, 5, 16.2, 19.4], [U - 5, U - 2, 16.2, 19.4]].forEach(function (r) { X(PI, r[0], r[1], -r[3], -r[2], TOP + .3, TOP + 2.5, red); X(PI, r[0] - .1, r[1] + .1, -r[3] - .1, -r[2] + .1, TOP + 2.5, TOP + 2.66, wh); });
    [[9.7, 14.7, 10.2, 18.2], [24, 29, 9.8, 17.8], [38.9, 43.9, 9.8, 17.8]].forEach(function (r) { X(PI, r[0], r[1], -r[3], -r[2], TOP + .3, TOP + 1.1, wh, dk); }); for (i = 0; i < 9; i++) X(PI, 10 + i * 3.7, 10.9 + i * 3.7, -6 - (i % 3), -5.4 - (i % 3), TOP + .3, TOP + 1.2, i % 2 ? al : whd); B(PI, 6, TOP + 2.6, -18, .05, 2.6, .05, al); B(PI, 6, TOP + 4.9, -18, 1, .04, .04, al); B(PI, 6, TOP + 4.6, -18, .7, .04, .04, al);

    // --- fachadas largas: Piles y jardín
    [PI, JA].forEach(function (f, fi) {
      for (k = 0; k < 5; k++) {
        var y = S1 + k * FH, yc = y + FH - .27; stucco(f, 0, U, y, yc, WD + .015);
        // viviendas de esquina, con el antepecho que dobla hacia la calle
        [0, 1].forEach(function (s) {
          function m(a) { return s ? U - a : a; } var P = [[m(.0), -.1], [m(5.9), -.1], [m(6.35), -.6], [m(6.8), -.6]], S = [[m(.0), WD], [m(.0), -.1], [m(5.9), -.1], [m(6.35), -.6], [m(6.8), -.6], [m(6.8), WD]]; slab(f, S, y); if (s) P.reverse(); chain(f, P, y, [s ? 3 : 1]);
          var w = [m(1.3), m(3.6)].sort(function (a, b) { return a - b; }), w2 = [m(4.5), m(5.9)].sort(function (a, b) { return a - b; }); Q(f, w[0], w[1], y + .02, y + 2.15, WD + .03, rr() < .55 ? SHU : SHH); Q(f, w2[0], w2[1], y + .95, y + 2.15, WD + .03, rr() < .6 ? SHU : SHH);
          if (rr() < .55) { w = [m(1.4), m(5.6)].sort(function (a, b) { return a - b; }); awn(f, w[0], w[1], -.16, yc - .01, rr() < .5 ? AWN : AWB); }
        });
        for (i = 0; i < 6; i++) {
          var a0 = J[i] + .4, a1 = J[i + 1] - .4; P = [[a0, -.6], [a0 + .38, -.6], [a0 + .8, -.1], [a1 - .8, -.1], [a1 - .38, -.6], [a1, -.6]]; slab(f, [[a0, WD]].concat(P, [[a1, WD]]), y); chain(f, P, y, [3]);
          Q(f, a0 + .45, a0 + 2.65, y + .02, y + 2.15, WD + .03, rr() < .6 ? SHU : rr() < .5 ? GRI : SHH); Q(f, a1 - 1.75, a1 - .45, y + .95, y + 2.15, WD + .03, rr() < .65 ? SHU : WIN);
          if (rr() < .6) awn(f, a0 + .95, a1 - .95, -.16, yc - .01, rr() < .5 ? AWN : AWB); else if (rr() < .25) for (var c = 0; c < 6; c++) B(f, a0 + 1.2 + c * .5, yc - .42, -.2, .16, .3, .03, [wh, wh, lin('#4aa3a0'), wh, lin('#c9b8d8'), wh][c]);
        }
        // separadores: cajón rojo a la altura del antepecho y mampara acristalada hasta el techo
        J.forEach(function (a) { X(f, a - .4, a + .4, WD, -.42, y - .29, y + .98, red); X(f, a - .03, a + .03, WD, -.55, y + .98, yc, gls); X(f, a - .05, a + .05, -.6, -.5, y + .98, yc, wh); X(f, a - .05, a + .05, -1.35, -1.27, y + .98, yc, wh); });
      }
      X(f, 0, U, WD, -.2, S1 - .32, S1 - .27, ceil);
      // planta baja: zócalo, terraza corrida con antepecho, pilares y dintel rojos
      var GA = -.8, GW = -2.6, segs = fi ? [[.9, U - .9]] : [[.9, 17.5], [21.7, 29.9], [34.1, U - .9]];
      segs.forEach(function (g, gi) {
        X(f, g[0], g[1], GW - 1.8, GA - .08, 0, Y0 - .28, redD); stucco(f, g[0], g[1], 0, Y0 - .28, GA - .06, lin('#d8c4c0')); if (fi) { X(f, g[0], g[1], GA - .2, GA, Y0 - .3, Y0 + .8, red); X(f, g[0], g[1], GA - .3, GA + .06, Y0 + .8, Y0 + .95, wh); }
        var bays = []; J.forEach(function (a) { if (a > g[0] + 2.5 && a < g[1] - 2.5) bays.push(a); }); bays = [g[0]].concat(bays, [g[1]]);
        if (!fi) for (i = 1; i < bays.length; i++) { chain(f, [[bays[i - 1], GA], [bays[i], GA]], Y0, [1]); var z0 = bays[i - 1] + .45, z1 = bays[i] - .45; Q(f, z0, z1, .82, 1.13, GA - .03, [STR[0], STR[1], Math.min(512, (z1 - z0) / 6 * 512), STR[3]]); }
        stucco(f, g[0], g[1], Y0, S1 - .3, GW, lin('#e6d6d2')); X(f, g[0], g[1], GW - .3, GA, S1 - .75, S1 - .31, red);
        bays.forEach(function (a, m) { var o = m === 0 ? .22 : m === bays.length - 1 ? -.22 : 0; X(f, a + o - .22, a + o + .22, GW, GA - .16, Y0 - .2, S1 - .6, red); });
        for (i = 1; i < bays.length; i++) { var b0 = bays[i - 1], b1 = bays[i]; Q(f, b0 + .8, b0 + 2.9, Y0, Y0 + 2.2, GW + .02, rr() < .5 ? GRI : SHU); if (b1 - b0 > 5) Q(f, b1 - 2.2, b1 - .8, Y0 + .9, Y0 + 2.2, GW + .02, SHU); if (rr() < .65) awn(f, b0 + .5, b1 - .5, GA + .03, S1 - .77, rr() < .5 ? AWN : AWB); }
      });
    });
    // portales de Piles: escalera de mármol, barandilla y puerta de aluminio dorado
    [19.6, 32].forEach(function (a, n) {
      var a0 = a - 2.1, a1 = a + 2.1, m; for (m = 0; m < 9; m++) { X(PI, a0, a1, -4.4, -.75 - m * .3, m / 9 * Y0, (m + 1) / 9 * Y0, m % 2 ? mar : lin('#8b9096'), lin('#b9bcbf')); }
      side(PI, a0, -4.3, -.8, 0, S1 - .3, 1, STU); side(PI, a1, -4.3, -.8, 0, S1 - .3, -1, STU); Q(PI, a0, a1, Y0, S1 - .3, -4.28, STU, lin('#cbb6b2')); Q(PI, a - 1.35, a + 1.35, Y0, Y0 + 2.35, -4.25, DOR); X(PI, a0, a1, -4.3, -.95, S1 - .55, S1 - .3, red); X(PI, a0 - .2, a1 + .2, -1.15, -.8, S1 - .75, S1 - .31, red); Q(PI, a - .3, a + .3, S1 - .62, S1 - .42, -.78, [SIG[0] + 4 + n * 100, SIG[1] + 44, 90, 32]);
      for (m = 0; m < 8; m++) { var s = m / 7; B(PI, a1 - .12, .25 + s * Y0 + .55, -.9 - s * 2.5, .05, .05, .42, dk); if (m % 2) B(PI, a1 - .12, .1 + s * Y0, -.9 - s * 2.5, .04, .75, .04, dk); }
    });

    // --- testeros: Roger de Llúria y el lado del jardín del este
    [LL, ES].forEach(function (f, fi) {
      for (k = 0; k < 5; k++) {
        var y = S1 + k * FH, yc = y + FH - .27; stucco(f, 2.1, 5, y, yc, .015); stucco(f, V - 5, V - 2.1, y, yc, .015); stucco(f, 9, V - 9, y - .02, y + FH, .015);
        [0, 1].forEach(function (s) {
          function m(a) { return s ? V - a : a; } function o(a, b) { a = m(a); b = m(b); return a < b ? [a, b] : [b, a]; } var t;
          // terraza de esquina: el antepecho sigue como banda blanca bajo la ventana
          var P = [[m(.1), .3], [m(5), .3]]; slab(f, [[m(.1), 0], [m(.1), .3], [m(5), .3], [m(5), 0]], y); slab(f, [[m(.1), -.5], [m(.1), .02], [m(2.1), .02], [m(2.1), -.5]], y - .001);
          // el tramo abierto lleva barandilla; el resto es macizo
          var Pa = [[m(.1), .3], [m(2.9), .3]], Pb = [[m(2.9), .3], [m(5), .3]]; if (s) { Pa.reverse(); Pb.reverse(); } chain(f, Pa, y, [1]); chain(f, Pb, y, []);
          t = [[m(.1), -.1], [m(.1), .3]]; var c0 = f.at(m(.1), .1); F.box(c0[0], y - .27, c0[1], .11, 1.25, .42, f.dx, f.dz, wh);
          t = o(3.3, 4.75); Q(f, t[0], t[1], y + 1, y + 2.25, .03, rr() < .8 ? SHU : SHH); X(f, t[0] - .08, t[1] + .08, 0, .07, y + 2.25, y + 2.31, redD);
          t = o(.35, 2.1); X(f, t[0], t[1], -.75, -.3, yc - .34, yc, red); // viga roja en voladizo
          if (rr() < .7) { t = o(1.45, 2.05); X(f, t[0], t[1], -1.3, -.5, y + 1.75, y + 2.3, wh); Q(f, t[0], t[1], y + 1.75, y + 2.3, -.48, ACU); }
          // celosía de la escalera
          t = o(5, 9); X(f, t[0], t[1], -.02, .1, y - .27, y - .02, wh); Q(f, t[0], t[1], y - .02, yc, .06, LAT); X(f, t[0], t[0] + .1, 0, .1, y, yc, wh); X(f, t[1] - .1, t[1], 0, .1, y, yc, wh);
        });
        [10.4, 13.35, 15.65, 20.45, 22.75, 25.7].forEach(function (a) { Q(f, a - .58, a + .58, y + 1.08, y + 2.18, .03, rr() < .86 ? SHU : WIN); X(f, a - .62, a + .62, 0, .06, y + 2.18, y + 2.24, redD); }); X(f, 9.3, V - 9.3, 0, .09, y + 1, y + 1.07, wh);
      }
      // canto blanco del forjado y ménsulas
      X(f, .1, V - .1, -.9, .12, S1 - .3, S1 - .02, wh); X(f, .4, V - .4, -.9, -.02, S1 - .34, S1 - .3, ceil);[2.4, 5.3, 9.1, V - 9.1, V - 5.3, V - 2.4].forEach(function (a) { X(f, a - .18, a + .18, -.8, .0, S1 - .62, S1 - .3, red); });
      // planta baja
      var g = -.8; X(f, .9, V - .9, g - .3, g - .02, 0, S1 - .3, red); stucco(f, 2.4, V - 2.4, 1.6, S1 - .3, g + .005); stucco(f, 1, V - 1, 0, 1.6, g + .005, lin('#dfcfcc'));
      [0, 1].forEach(function (s) {
        function m(a) { return s ? V - a : a; } function o(a, b) { a = m(a); b = m(b); return a < b ? [a, b] : [b, a]; } var t, P = [[m(.8), g + .3], [m(4.9), g + .3]]; if (s) P.reverse();
        if (!s || fi) { chain(f, P, Y0, []); t = o(.8, 4.9); X(f, t[0], t[1], g, g + .2, 0, Y0 - .28, redD); X(f, t[0], t[0] + .12, g, g + .3, Y0 - .27, Y0 + .98, wh); X(f, t[1] - .12, t[1], g, g + .3, Y0 - .27, Y0 + .98, wh); Q(f, t[0] + .5, t[1] - .5, .82, 1.13, g + .22, [STR[0], STR[1], 260, STR[3]]); } else { t = o(.8, 3.2); X(f, t[0], t[1], g, g + .2, Y0 + .8, Y0 + .95, wh); }
        t = o(2.7, 4.5); Q(f, t[0], t[1], Y0 + 1, Y0 + 2.3, g + .03, SHU);
        if (!fi) { // garaje, con jamba blanca y rampa
          t = o(5.5, 8.4); Q(f, t[0], t[1], 0, 2.05, g + .02, [420, 760, 10, 10], dk); Q(f, t[0] + .5, t[1] - .1, 0, 1.95, g + .035, GAR); X(f, t[0] - .02, t[0] + .5, g, g + .06, 0, 2.05, wh); X(f, t[0], t[1], g, g + .08, 2.02, 2.14, redD); Q(f, t[0] + 1.2, t[0] + 1.5, 2.5, 2.95, g + .03, [822, 420, 8, 8]); X(f, t[0], t[1], g, 2.4, .06, .1, lin('#8c4b48')); [t[0], t[1]].forEach(function (a) { X(f, a - .09, a + .09, g, 1.5, .05, .42, redD, wh); });
        } else { t = o(6.2, 7.5); Q(f, t[0], t[1], Y0 + 1, Y0 + 2.2, g + .03, SHU); }
      });
      [[9.9, 11.1, SHU], [20.4, 21.6, SHU], [24.2, 25.4, WIN], [26.6, 27.4, SHU]].forEach(function (w) { Q(f, w[0], w[1], Y0 + 1, Y0 + 2.15, g + .03, w[2]); X(f, w[0] - .06, w[1] + .06, g, g + .08, Y0 + .93, Y0 + 1, redD); });
      [[12.4, 13.7], [22.3, 23.5]].forEach(function (w) { Q(f, w[0], w[1], Y0 + .5, Y0 + 2.55, g + .03, [LAT[0], LAT[1], 168, 266]); });[[9.6, 14], [20.2, 26]].forEach(function (w) { Q(f, w[0], w[1], .82, 1.13, g + .03, [STR[0], STR[1], 360, STR[3]]); });
      // portal: pilar rojo, puerta dorada y escalera de mármol que sale a la acera
      Q(f, 14.9, 17.1, Y0, Y0 + 2.5, g + .035, DOR); X(f, 17.1, 18.8, g, .02, 0, S1 - .3, red); stucco(f, 17.1, 18.8, 0, S1 - .3, .03); for (i = 0; i < 8; i++) X(f, 14.9, 17.1, g, 1.75 - i * .3, i / 8 * Y0, (i + 1) / 8 * Y0, i % 2 ? mar : lin('#8b9096'), lin('#b9bcbf'));
      [14.95, 17.05].forEach(function (a) { for (i = 0; i < 9; i++) { var s = i / 8; B(f, a, s * Y0 * .98 + .84, 1.65 - s * 2.1, .06, .06, .32, brn); B(f, a, s * Y0 * .98 + .5, 1.65 - s * 2.1, .04, .04, .32, brn); if (i % 2 === 0) B(f, a, s * Y0 * .9, 1.65 - s * 2.1, .06, .9, .06, brn); } });
    });

    // --- acera de baldosa y jardineras
    function lid(f, a0, a1, d0, d1, y, c) { var P = [f.at(a0, d0), f.at(a1, d0), f.at(a1, d1), f.at(a0, d1)]; tri(F, [].concat.apply([], P), y, function () { return [0, 0]; }, c); }
    lid(PI, -4, U + 4, -1.2, .55, .075, pav); lid(LL, -.5, V, -1.2, 4, .07, pav); lid(ES, -.5, V, -1.2, 2.2, .07, pav); for (i = 0; i < 13; i++) lid(LL, i * 2.8, i * 2.8 + 1.2, 2.35, 4, .082, pave);
    function bed(f, a0, a1, d0, d1, big) { X(f, a0, a1, d0, d0 + .12, 0, .3, whd); X(f, a0, a1, d1 - .12, d1, 0, .3, whd); X(f, a0, a0 + .12, d0, d1, 0, .3, whd); X(f, a1 - .12, a1, d0, d1, 0, .3, whd); lid(f, a0, a1, d0, d1, .2, lin('#5b4636')); for (var s = a0 + .7; s < a1 - .4; s += 1.15) { var p = f.at(s, (d0 + d1) / 2 + (rr() - .5) * .3), g = .6 + rr() * .3; plant('bush', p[0], p[1], g, (big ? .85 : .6) * (.75 + rr() * .5), one); } }
    [[1.5, 6.4], [9, 14.6], [24, 28.4], [36.6, 42], [45, 50]].forEach(function (b) { bed(PI, b[0], b[1], -.68, .62, 1); });[[.2, 4.6], [9.8, 14], [20, 26.4], [31.5, 35.5]].forEach(function (b, n) { bed(LL, b[0], b[1], .3, 1.7, n % 2); });[[1, 13.6], [20, 34]].forEach(function (b) { bed(ES, b[0], b[1], .2, 1.6, 1); });
    // --- plaza reservada para personas con discapacidad, junto a la acera de Piles, con su señal
    (function () {
      function isa(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(-8, -40, 8, 0, 7); g.fill(); g.beginPath(); g.moveTo(-7, -26); g.lineTo(-4, 6); g.lineTo(20, 6); g.lineTo(30, 32); g.lineTo(39, 28); g.stroke(); g.beginPath(); g.moveTo(-5, -11); g.lineTo(17, -11); g.stroke(); g.lineWidth = 8; g.beginPath(); g.arc(-3, 14, 25, .5, 4.1); g.stroke(); g.restore(); }
      var t = tex(canvas(512, 256, function (g) { g.fillStyle = '#2b62a8'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#f4f4f0'; g.lineWidth = 14; g.strokeRect(9, 9, 494, 238); isa(g, 256, 130, 1.75); g.globalCompositeOperation = 'destination-out'; for (var n = 0; n < 260; n++) { g.fillStyle = 'rgba(0,0,0,' + rr() * .4 + ')'; g.fillRect(rr() * 512, rr() * 256, 2 + rr() * 14, 1 + rr() * 4); } })), t2 = tex(canvas(128, 192, function (g) { g.fillStyle = '#2257a5'; g.fillRect(0, 0, 128, 192); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(5, 5, 118, 182); g.fillStyle = '#fff'; g.font = '700 74px Arial,sans-serif'; g.textAlign = 'center'; g.fillText('P', 64, 74); isa(g, 62, 132, .92); }));
      function hoja(P, n, tx, tr) { var M = new Buf(); q4(M, P, n, one, [[0, 1024], [1024, 1024], [1024, 0], [0, 0]]); var e = new T.Mesh(M.geo(), new T.MeshLambertMaterial({ map: tx, vertexColors: true, transparent: tr, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); e.matrixAutoUpdate = false; e.receiveShadow = true; scene.add(e); }
      // se lee desde la calzada, mirando al edificio
      var c = [PI.at(16.6, 4.95), PI.at(11.4, 4.95), PI.at(11.4, 2.75), PI.at(16.6, 2.75)], y = .085; hoja(c.map(function (p) { return [p[0], y, p[1]]; }), [0, 1, 0], t, true);
      B(PI, 11.1, 0, 2.25, .07, 2.9, .07, al); X(PI, 10.78, 11.42, 2.29, 2.31, 2, 2.96, al); c = [PI.at(11.42, 2.33), PI.at(10.78, 2.33)]; hoja([[c[0][0], 2, c[0][1]], [c[1][0], 2, c[1][1]], [c[1][0], 2.96, c[1][1]], [c[0][0], 2.96, c[0][1]]], [PI.nx, 0, PI.nz], t2, false);
      W.reservada = PI.at(14, 3.85).concat(Math.atan2(PI.dx, PI.dz));
    })();

    // --- pista de tenis del jardín, entre el bloque y el edificio siguiente
    (function () {
      var g0 = lin('#56765b'), rj = lin('#8e5147'), ln = lin('#f1efe8'), po = lin('#7f8a88'), gw = lin('#7fa462'), u0 = -2.6, u1 = 12, v0 = 40.2, v1 = 77, m; function ln2(a, b, c, d) { lid(PI, a, b, -d, -c, .1, ln); }
      lid(PI, u0, u1, -v1, -v0, .08, g0); lid(PI, .1, 8.9, -72.4, -47.8, .09, rj); [.3, 8.6].forEach(function (a) { ln2(a, a + .07, 48.2, 72); }); [48.2, 53.7, 66.5, 71.93].forEach(function (b) { ln2(.3, 8.67, b, b + .07); }); ln2(4.45, 4.52, 53.7, 66.5);
      // red
      X(PI, -.5, -.42, -60.14, -60.06, 0, 1.1, dk); X(PI, 9.4, 9.48, -60.14, -60.06, 0, 1.1, dk); X(PI, -.45, 9.45, -60.12, -60.08, .92, 1, wh); for (m = 0; m < 5; m++) X(PI, -.45, 9.45, -60.11, -60.09, .12 + m * .17, .135 + m * .17, dk); for (m = 0; m < 34; m++) X(PI, -.4 + m * .29, -.385 + m * .29, -60.11, -60.09, .1, .92, dk);
      // tapia verde al fondo y vallado metálico hacia la calle
      X(PI, u1, u1 + .2, -v1, -v0, 0, 1.25, gw, wh); solid([W2(u1, v0), W2(u1 + .2, v0), W2(u1 + .2, v1), W2(u1, v1)], 1.3); var K = new Buf();
      function fence(a, b, c, d) { var l = Math.hypot(b - a, d - c), n = Math.max(1, Math.round(l / 3.1)), p = W2(a, c), q = W2(b, d), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l; for (var i = 0; i <= n; i++) F.box(lerp(p[0], q[0], i / n), 0, lerp(p[1], q[1], i / n), .07, 3, .07, dx, dz, po); [1.5, 2.96].forEach(function (y) { F.box((p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2, l, .05, .05, dx, dz, po); }); q4(K, [[p[0], .05, p[1]], [q[0], .05, q[1]], [q[0], 2.95, q[1]], [p[0], 2.95, p[1]]], [-dz, 0, dx], one, [[0, 0], [l * 1024 / .3, 0], [l * 1024 / .3, 2.9 * 1024 / .3], [0, 2.9 * 1024 / .3]]); solid([[p[0] - dz * .08, p[1] + dx * .08], [q[0] - dz * .08, q[1] + dx * .08], [q[0] + dz * .08, q[1] - dx * .08], [p[0] + dz * .08, p[1] - dx * .08]], 3); }
      fence(u0, u0, v0, 60.6); fence(u0, u0, 62, v1); fence(u0, u1, v0, v0); fence(u0, u1, v1, v1); X(PI, u0 - .04, u0 + .04, -62, -60.6, 2.25, 2.33, po); X(PI, u0 - 1.3, u0, -60.66, -60.58, .1, .16, po, po); X(PI, u0 - 1.3, u0, -60.66, -60.58, 2.14, 2.2, po); X(PI, u0 - 1.34, u0 - 1.28, -60.66, -60.58, .1, 2.2, po); X(PI, u0 - 1.3, u0, -60.66, -60.58, 1.1, 1.16, po);
      var kt = tex(canvas(64, 64, function (g) { g.clearRect(0, 0, 64, 64); g.strokeStyle = 'rgba(120,130,126,.75)'; g.lineWidth = 1.7; [0, 32].forEach(function (o) { g.beginPath(); g.moveTo(o - 32, 0); g.lineTo(o + 32, 64); g.moveTo(o + 32, 0); g.lineTo(o - 32, 64); g.stroke(); g.beginPath(); g.moveTo(o, 0); g.lineTo(o + 64, 64); g.moveTo(o + 64, 0); g.lineTo(o, 64); g.stroke(); }); })); kt.wrapS = kt.wrapT = T.RepeatWrapping; kt.anisotropy = 4;
      var e = new T.Mesh(K.geo(), new T.MeshLambertMaterial({ map: kt, vertexColors: true, side: T.DoubleSide, transparent: true, depthWrite: false })); e.matrixAutoUpdate = false; scene.add(e);
    })();

    W.sinHierba = function (x, z) { x -= A[0]; z -= A[1]; var a = x * pu[0] + z * pu[1], b = x * pv[0] + z * pv[1]; return a > -4 && a < U + 3 && b > -2 && b < 78 && (b < V + 4 || a < 12); };

    // --- choques
    function solid(c, h) { var s = 0; c.forEach(function (q, m) { var w = c[(m + 1) % c.length]; s += q[0] * w[1] - w[0] * q[1]; }); if (s < 0) c.reverse(); var xs = c.map(function (q) { return q[0]; }), zs = c.map(function (q) { return q[1]; }), o = { p: [].concat.apply([], c), x0: Math.min.apply(0, xs), x1: Math.max.apply(0, xs), z0: Math.min.apply(0, zs), z1: Math.max.apply(0, zs), h: h, i: -1 }; W.bgrid.put(o.x0 - 3, o.z0 - 3, o.x1 + 3, o.z1 + 3, o); }
    solid([W2(.5, .8), W2(U - .5, .8), W2(U - .5, V - .7), W2(.5, V - .7)], TOP);[LL, ES].forEach(function (f) { solid([f.at(14.9, -.6), f.at(17.1, -.6), f.at(17.1, 1.75), f.at(14.9, 1.75)], 1.2); solid([f.at(17.1, -.6), f.at(18.8, -.6), f.at(18.8, .02), f.at(17.1, .02)], 4); });

    // --- texturas
    var tx = tex(canvas(1024, 1024, function (g) {
      function R0(t, c) { g.fillStyle = c; g.fillRect(t[0], t[1], t[2], t[3]); } g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024); var x, y, n;
      // hormigón: juntas de encofrado y chorretones
      R0(CON, '#eeece7'); for (n = 0; n < 60; n++) { g.fillStyle = 'rgba(120,112,98,' + rr() * .07 + ')'; g.fillRect(rr() * 500, rr() * 30, 3 + rr() * 9, 30 + rr() * 90); } for (x = 0; x < 512; x += 34) { g.fillStyle = 'rgba(110,104,94,.2)'; g.fillRect(x, 0, 1.5, 100); } g.fillStyle = 'rgba(105,98,88,.35)'; g.fillRect(0, 100, 512, 2); g.fillStyle = 'rgba(150,140,122,.14)'; g.fillRect(0, 103, 512, 25);
      // estuco
      R0(STU, '#bb6d64'); for (n = 0; n < 700; n++) { g.fillStyle = rr() < .5 ? 'rgba(255,190,170,.035)' : 'rgba(60,10,10,.035)'; g.fillRect(512 + rr() * 250, rr() * 250, 2 + rr() * 6, 2 + rr() * 6); } var q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, 'rgba(40,5,5,.22)'); q.addColorStop(.16, 'rgba(40,5,5,0)'); q.addColorStop(.9, 'rgba(40,5,5,0)'); q.addColorStop(1, 'rgba(40,5,5,.12)'); g.fillStyle = q; g.fillRect(512, 0, 256, 256);
      // celosía: rejilla de piezas con aspa calada
      function lattice(t, nx, ny) { R0(t, '#e9e7e1'); var w = t[2] / nx, h = t[3] / ny; g.save(); g.beginPath(); g.rect(t[0], t[1], t[2], t[3]); g.clip(); for (var a = 0; a < nx; a++) for (var b = 0; b < ny; b++) { var cx = t[0] + (a + .5) * w, cy = t[1] + (b + .5) * h; g.save(); g.translate(cx, cy); g.fillStyle = '#6a625d'; for (var m = 0; m < 4; m++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -h * .06); g.lineTo(-w * .22, -h * .38); g.lineTo(w * .22, -h * .38); g.closePath(); g.fill(); } g.fillRect(-w * .1, -h * .1, w * .2, h * .2); g.strokeStyle = '#c9c5bc'; g.lineWidth = 1; g.strokeRect(-w / 2, -h / 2, w, h); g.restore(); } g.restore(); }
      lattice(LAT, 17, 12); lattice(STR, 20, 2);
      // persianas y ventanas
      function shut(t, h) { R0(t, '#dcd7cc'); g.fillStyle = '#6d2a27'; g.fillRect(t[0], t[1], t[2], 5); g.fillStyle = '#f3f1ea'; g.fillRect(t[0] + 5, t[1] + 5, 150, 150); if (h < 1) { g.fillStyle = '#39434a'; g.fillRect(t[0] + 9, t[1] + 9, 142, 142); g.fillStyle = 'rgba(190,210,220,.22)'; g.beginPath(); g.moveTo(t[0] + 20, t[1] + 150); g.lineTo(t[0] + 70, t[1] + 60); g.lineTo(t[0] + 110, t[1] + 60); g.lineTo(t[0] + 60, t[1] + 150); g.fill(); g.fillStyle = '#e8e6df'; g.fillRect(t[0] + 77, t[1] + 9, 6, 142); } var H = 146 * h; if (h > .05) { g.fillStyle = '#e9e5da'; g.fillRect(t[0] + 7, t[1] + 7, 146, H); for (var y = 0; y < H; y += 7) { g.fillStyle = 'rgba(120,110,92,.34)'; g.fillRect(t[0] + 7, t[1] + 7 + y, 146, 1.6); } } g.fillStyle = 'rgba(30,20,20,.28)'; g.fillRect(t[0], t[1], t[2], 12); }
      shut(SHU, 1); shut(SHH, .5); shut(WIN, 0);
      // puerta del portal
      R0(DOR, '#8a6a42');[0, 1, 2].forEach(function (m) { var X0 = 776 + [0, 78, 172][m], w = [70, 86, 70][m]; g.fillStyle = '#2f2a26'; g.fillRect(X0, 8, w, 52); g.fillStyle = '#33383a'; g.fillRect(X0, 68, w, 180); g.fillStyle = 'rgba(200,215,220,.25)'; g.fillRect(X0 + 8, 76, w * .35, 160); }); g.fillStyle = '#b48f5b'; g.fillRect(768, 60, 256, 7); g.fillRect(848, 150, 92, 9); g.fillRect(848, 8, 5, 248); g.fillRect(940, 8, 5, 248);
      // garaje
      R0(GAR, '#6e1f22'); for (x = 0; x < 256; x += 12) { g.fillStyle = 'rgba(20,0,0,.35)'; g.fillRect(x, 512, 4, 192); g.fillStyle = 'rgba(255,170,160,.1)'; g.fillRect(x + 6, 512, 3, 192); } g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 512, 256, 22);
      // reja de tijera
      R0(GRI, '#2c2623'); g.strokeStyle = '#a08a63'; g.lineWidth = 3; for (x = 0; x < 160; x += 20) { g.beginPath(); g.moveTo(256 + x + 10, 592); g.lineTo(256 + x + 10, 800); g.stroke(); } g.lineWidth = 2; for (y = 592; y < 790; y += 40) for (x = 0; x < 160; x += 20) { g.beginPath(); g.moveTo(256 + x, y); g.lineTo(276 + x, y + 38); g.moveTo(276 + x, y); g.lineTo(256 + x, y + 38); g.stroke(); } g.strokeStyle = '#d9d4c8'; g.lineWidth = 8; g.strokeRect(260, 596, 152, 200);
      [[AWN, '#7a4a34'], [AWB, '#a9835c']].forEach(function (a) { R0(a[0], '#efe9dc'); g.fillStyle = a[1]; for (x = 0; x < 256; x += 16) g.fillRect(a[0][0] + x, a[0][1], 8, 40); g.fillStyle = 'rgba(40,30,20,.25)'; g.fillRect(a[0][0], a[0][1], 256, 6); });
      R0([420, 760, 10, 10], '#ffffff');
      // rótulos: calle y números
      R0(SIG, '#f4f4f0'); g.fillStyle = '#2b5a94'; g.fillRect(620, 592, 200, 40); g.fillStyle = '#fff'; g.font = '700 22px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Carrer Piles', 720, 613); g.fillStyle = '#333'; g.font = '700 26px Arial,sans-serif'; g.fillText('3', 669, 652); g.fillText('5', 769, 652);
      q = g.createLinearGradient(0, 592, 0, 752); q.addColorStop(0, '#ffe2a6'); q.addColorStop(1, '#e9ab5c'); R0(LIT, '#000'); g.fillStyle = q; g.fillRect(832, 592, 160, 160); g.fillStyle = 'rgba(120,70,30,.5)'; g.fillRect(908, 592, 7, 160); g.fillRect(842, 592, 16, 160);
      R0(ACU, '#e4e2dc'); g.fillStyle = '#8d908f'; g.beginPath(); g.arc(882, 466, 40, 0, 7); g.fill(); g.strokeStyle = '#d5d5d0'; g.lineWidth = 2; for (n = 8; n < 40; n += 7) { g.beginPath(); g.arc(882, 466, n, 0, 7); g.stroke(); }
    })); tx.anisotropy = 8;
    var e = new T.Mesh(C.geo(), new T.MeshLambertMaterial({ map: tx, vertexColors: true, side: T.DoubleSide })); e.matrixAutoUpdate = false; e.receiveShadow = true; scene.add(e); W.rojo = e;
    e = new T.Mesh(L.geo(), new T.MeshBasicMaterial({ map: tx, transparent: true, side: T.DoubleSide })); e.matrixAutoUpdate = false; e.visible = false; scene.add(e); W.rojoN = e;
  })();

  // --- Nou Salobre (Av. de la Mar, 85) y la fachada de su bloque, sacados de Street View.
  // Ejes: s a lo largo de la fachada (0..36.5, hacia el pueblo), d hacia la calle. Quien mira desde la calle tiene s creciente a su izquierda
  (function () {
    var ux = -.8684, uz = .4959, nx = .4959, nz = .8684, F = chunk(-59, 41, 'flat'), FA = chunk(-59, 41, 'fac'), C = new Buf(), I = new Buf(), rr = rng(85), i, k;
    var oc = FICHA.sal.c, be = FICHA.sal.b, one = lin('#ffffff'), wh = lin('#f1efe8'), al = lin('#c9cdd0'), bk = lin('#222326'), pav = lin('#92574d'), wd = lin('#8a5a35'), wdD = lin('#5a3520'), br = lin('#b9714a'), gf = 3.4, fh = 2.95, H = gf + 4 * fh, S0 = 18.7, S1 = 25.4, D0 = -5;
    function at(s, d) { return [-43 + ux * s + nx * d, 30.4 + uz * s + nz * d]; }
    function B(M, s, y, d, l, h, w, c, t) { var p = at(s, d); M.box(p[0], y, p[1], l, h, w, ux, uz, c, t); }
    function X(M, s0, s1, d0, d1, y0, y1, c, t) { B(M, (s0 + s1) / 2, y0, (d0 + d1) / 2, s1 - s0, y1 - y0, d1 - d0, c, t); }
    function q4(M, P, n, uv, c) { var a = P[0], b = P[1], e = P[2], x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], s = (x[1] * y[2] - x[2] * y[1]) * n[0] + (x[2] * y[0] - x[0] * y[2]) * n[1] + (x[0] * y[1] - x[1] * y[0]) * n[2], id = P.map(function (p, m) { return M.v(p[0], p[1], p[2], n[0], n[1], n[2], c || one, uv ? uv[m][0] / 1024 : 0, uv ? 1 - uv[m][1] / 1024 : 0); }); if (s > 0) M.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); else M.i.push(id[0], id[2], id[1], id[0], id[3], id[2]); }
    // mirando a la calle (g = 1) o hacia dentro (g = -1); t: rectángulo de la textura
    function Q(M, s0, s1, y0, y1, d, t, c, g) { g = g || 1; var p = at(g > 0 ? s1 : s0, d), q = at(g > 0 ? s0 : s1, d), u0 = t[0] + .5, u1 = t[0] + t[2] - .5, v0 = t[1] + t[3] - .5, v1 = t[1] + .5; q4(M, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], [nx * g, 0, nz * g], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], c); }
    // pared lateral en s; g = 1 mira hacia s creciente
    function L(M, s, d0, d1, y0, y1, t, c, g) { var a = at(s, g > 0 ? d0 : d1), b = at(s, g > 0 ? d1 : d0), u0 = t[0] + .5, u1 = t[0] + t[2] - .5, v0 = t[1] + t[3] - .5, v1 = t[1] + .5; q4(M, [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [ux * g, 0, uz * g], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], c); }
    function lid(M, s0, s1, d0, d1, y, c, up, t) { var P = [[s1, d0], [s0, d0], [s0, d1], [s1, d1]].map(function (q) { q = at(q[0], q[1]); return [q[0], y, q[1]]; }); q4(M, P, [0, up || 1, 0], t && [[t[0], t[1]], [t[0] + t[2], t[1]], [t[0] + t[2], t[1] + t[3]], [t[0], t[1] + t[3]]], c); }
    function cyl(M, s, d, y, r, h, c, r2, n) { var p = at(s, d), m = new T.Matrix4(); m.setPosition(p[0], y + h / 2, p[1]); M.add(new T.CylinderGeometry(r2 === undefined ? r : r2, r, h, n || 12), m, c); }
    function solid(s0, s1, d0, d1, h) { var c = [at(s0, d0), at(s1, d0), at(s1, d1), at(s0, d1)], a = 0; c.forEach(function (q, m) { var w = c[(m + 1) % 4]; a += q[0] * w[1] - w[0] * q[1]; }); if (a < 0) c.reverse(); var xs = c.map(function (q) { return q[0]; }), zs = c.map(function (q) { return q[1]; }), o = { p: [].concat.apply([], c), x0: Math.min.apply(0, xs), x1: Math.max.apply(0, xs), z0: Math.min.apply(0, zs), z1: Math.max.apply(0, zs), h: h, i: -1 }; W.bgrid.put(o.x0 - 3, o.z0 - 3, o.x1 + 3, o.z1 + 3, o); }
    var SHU = [0, 0, 160, 160], DOR = [160, 0, 200, 160], PER = [360, 0, 160, 160], POR = [520, 0, 160, 200], GAR = [680, 0, 160, 160], ESC = [840, 0, 184, 160], AWN = [0, 210, 512, 60], TIL = [512, 210, 256, 256], MUR = [0, 280, 512, 220], SAL = [0, 510, 512, 128], MAR = [512, 480, 256, 128], SUE = [768, 210, 256, 256], BOT = [0, 650, 512, 230], PIZ = [512, 620, 200, 260], BRI = [720, 620, 160, 160], CAR = [0, 890, 512, 60], BAR = [890, 620, 128, 128], PUE = [780, 480, 110, 130];

    // --- cuerpo sobre el local: el hueco del bar llega hasta el primer forjado
    var a = at(S0, 0), b = at(S1, 0); wallq(FA, b[0], b[1], a[0], a[1], gf - .3, H, nx, nz, oc, 0, 2, 0, 4, LAY.plain, 7); X(F, S0, S1, D0, -.02, gf - .3, H, oc); lid(F, S0 - .1, S1 + .1, D0 - .1, .05, H + .02, lin('#a5705a'));
    // --- terrazas: losas con la forma real, barandilla blanca de barrotes, vigas ocres inclinadas y bajantes
    var TE = [[[-2.7, .1], [0, 1.8], [2, 1.3], [4, 1.8], [7.5, 1.6], [9, .05]], [[11.8, .1], [14.3, 1.7], [15.6, 1], [17.3, 1.8], [20.7, 1.5], [23.9, .05]], [[26.2, .1], [28.7, 1.6], [30.1, .8], [36.1, 1.4], [37.3, .7], [39.8, 1.7], [41, .3]]];
    function borde(p, q, y, st) { var A1 = at(p[0], p[1]), B1 = at(q[0], q[1]), l = Math.hypot(B1[0] - A1[0], B1[1] - A1[1]), mx = (B1[1] - A1[1]) / l, mz = -(B1[0] - A1[0]) / l; if (mx * nx + mz * nz < 0) { var t = A1; A1 = B1; B1 = t; mx = -mx; mz = -mz; } railing(A1[0], A1[1], B1[0], B1[1], y, mx, mz, st, be); }
    TE.forEach(function (P, n) {
      for (k = 0; k < 5; k++) { var y = gf + k * fh; slabAt(F, P.map(function (p) { return at(p[0], p[1]); }), y); for (i = 1; i < P.length; i++) borde(P[i - 1], P[i], y, k < 4 ? 0 : -1); }
      var m = P[0][0] < 0 ? [.3, 3.9, 7.2] : n === 1 ? [14.2, 17.4, 20.8] : [28.7, 32.4, 36]; m.forEach(function (s) { for (k = 0; k < 5; k++) { var y = gf + k * fh; B(F, s, y - .62, .55, .34, .42, 1.1, oc); B(F, s, y - .86, .2, .34, .28, .4, oc); if (k < 4 && s > 1) X(F, s - .06, s + .06, 0, 1.15, y, y + .02, oc); } cyl(F, s + 1.7, 1.12, gf, .035, H - gf, wh, .035, 6); });
    });
    // ventanas y puertas de las terrazas
    for (k = 0; k < 4; k++) [1.6, 5.8, 13.4, 16.1, 19.2, 22.2, 28.2, 31, 34.2].forEach(function (s, n) { var y = gf + k * fh + .03, w = n % 2 ? 1.15 : .75; if (n % 2) Q(C, s - w, s + w, y, y + 2.15, .035, (k * 5 + n * 3) % 4 ? DOR : PER); else Q(C, s - w, s + w, y + .95, y + 2.15, .035, (k + n) % 3 ? PER : SHU); if ((k * 7 + n * 3) % 5 === 0) { B(F, s + 1.2, y + 1.7, .2, .8, .55, .36, wh); } });
    [[10.4, 1.1], [24.9, .6]].forEach(function (g) { for (k = 0; k < 4; k++) Q(C, g[0] - .5, g[0] + .5, gf + k * fh + 1, gf + k * fh + 2.1, .035, SHU); });

    // --- planta baja de los vecinos: garaje, carnicería, portal y tienda
    X(F, 0, S0, 0, .06, gf - .62, gf - .28, be); X(F, S1, 36.5, 0, .06, gf - .62, gf - .28, be);
    Q(C, 11, 13.8, .02, 2.45, .03, GAR); Q(C, 15, 17.9, .02, 2.35, .03, SHU, lin('#c9c9c6')); Q(C, 14.7, 18.2, 2.4, 2.86, .05, CAR); X(F, 14, 14.9, .02, .4, 0, .3, wh); X(F, 18, 18.6, .02, .35, 0, .3, wh);
    Q(C, 1, 3.6, .02, 2.35, .03, SHU, lin('#d8d8d4')); Q(C, 4.4, 6, .02, 2.3, .03, POR); Q(C, 6.8, 9.6, .02, 2.35, .03, SHU, lin('#c4c4c0'));
    X(F, S1, S1 + .75, 0, .12, 0, gf - .3, br); Q(C, S1, S1 + .75, 0, gf - .3, .13, BRI); Q(C, 26.4, 28.5, .02, 2.5, .03, POR); X(F, 28.5, 29.3, 0, .12, 0, gf - .3, br); Q(C, 28.5, 29.3, 0, gf - .3, .13, BRI);
    Q(C, 29.5, 31.9, .02, 2.4, .03, SHU, lin('#e6e2d4')); Q(C, 32.2, 35, .35, 2.45, .03, DOR, lin('#d9cfc6')); [[29.4, 32], [32.1, 35.1]].forEach(function (w) { X(F, w[0], w[1], 0, .7, 2.62, 2.7, bk); X(F, w[0], w[1], .66, .7, 2.38, 2.66, bk); });
    // baldosa roja con juntas, bolardos
    for (i = 0; i < 37; i++) X(F, i - .02, i + .02, 0, 2.7, .07, .082, lin('#c08a80')); for (i = 1; i < 3; i++) X(F, -1, 37, i * .92 - .02, i * .92 + .02, .07, .082, lin('#c08a80'));
    lid(F, -1, 37, 0, 2.75, .075, pav); for (i = 0; i < 5; i++) { cyl(F, 27.4 + i * 1.9, 2.6, 0, .09, .75, bk, .075, 8); cyl(F, 27.4 + i * 1.9, 2.6, .75, .06, .1, bk, .09, 8); }

    // --- frente del Nou Salobre: azulejo terracota, hueco de la persiana abierto, ventana grabada y puerta de madera
    function til(s0, s1, y0, y1, d) { d = d || .06; Q(C, s0, s1, y0, y1, d, [TIL[0], TIL[1], Math.min(256, (s1 - s0) / 2.4 * 256), Math.min(256, (y1 - y0) / 2.4 * 256)]); Q(I, s0, s1, y0, y1, -.12, [900, 900, 4, 4], lin('#e9e4da'), -1); }
    [[24.75, 25.4, 0, 3.1], [21.5, 22.2, 0, 3.1], [20.2, 21.5, 0, .95], [19.95, 20.2, 0, 3.1], [18.7, 19, 0, 3.1], [20.2, 21.5, 2.55, 3.1], [19, 19.95, 2.3, 3.1], [22.2, 24.75, 2.62, 3.1]].forEach(function (r) { til(r[0], r[1], r[2], r[3]); });
    [24.75, 22.2].forEach(function (s, n) { L(C, s, -.12, .06, 0, 2.62, [TIL[0], TIL[1], 20, 256], one, n ? 1 : -1); }); X(F, 22.2, 24.75, -.12, .05, 2.42, 2.66, bk); X(F, 22.2, 22.26, -.1, .04, 0, 2.5, lin('#4a4c50')); X(F, 24.69, 24.75, -.1, .04, 0, 2.5, lin('#4a4c50'));
    X(F, 20.15, 21.55, -.1, .09, .9, .97, wdD); X(F, 20.15, 21.55, -.1, .09, 2.52, 2.58, wdD); X(F, 20.15, 20.22, -.1, .09, .9, 2.58, wdD); X(F, 21.48, 21.55, -.1, .09, .9, 2.58, wdD); Q(C, 20.22, 21.48, .97, 2.52, .0, [ESC[0], ESC[1], ESC[2], 159]); Q(C, 19, 19.95, 0, 2.3, .03, PUE); X(F, 18.95, 19, 0, .09, 0, 2.35, wdD); X(F, 19.95, 20, 0, .09, 0, 2.35, wdD); X(F, 18.95, 20, 0, .09, 2.3, 2.36, wdD);
    // toldos negros con el nombre
    [[22.05, 25.3], [18.8, 21.95]].forEach(function (w) { var p = at(w[0], .05), q = at(w[1], .05), r = at(w[1], .72), s = at(w[0], .72); q4(C, [[p[0], 3.08, p[1]], [q[0], 3.08, q[1]], [r[0], 2.86, r[1]], [s[0], 2.86, s[1]]], [nx * .3, .95, nz * .3], [[4, 214], [500, 214], [500, 218], [4, 218]]); q4(C, [[p[0], 3.06, p[1]], [q[0], 3.06, q[1]], [r[0], 2.84, r[1]], [s[0], 2.84, s[1]]], [0, -1, 0], [[4, 214], [500, 214], [500, 218], [4, 218]]); Q(C, w[0], w[1], 2.56, 2.86, .72, AWN); });
    // pizarra, barril y mesas altas con taburetes
    Q(C, 21.58, 22.12, 1.1, 1.85, .075, PIZ); var pb = at(22.3, .95); (function () { [[0, .27, .33, .3], [.3, .33, .35, .3], [.6, .35, .28, .32]].forEach(function (r) { var g = new T.CylinderGeometry(r[2], r[1], r[3], 16, 1, true), m = new T.Matrix4(); m.setPosition(pb[0], r[0] + r[3] / 2 + .07, pb[1]); F.add(g, m, lin('#a8683a')); }); [.1, .33, .65, .9].forEach(function (y, n) { cyl(F, 22.3, .95, y + .02, [.3, .345, .35, .305][n], .05, lin('#6d7072'), undefined, 16); }); cyl(F, 22.3, .95, .98, .4, .04, lin('#c9c3b4'), .4, 18); })();
    function alta(M, s, d, l, w, c, pc) { X(M, s - l / 2, s + l / 2, d - w / 2, d + w / 2, 1.05, 1.1, c); [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { B(M, s + a * (l / 2 - .06), .07, d + b * (w / 2 - .06), .05, .98, .05, pc); }); X(M, s + a * (l / 2 - .06) - .02, s + a * (l / 2 - .06) + .02, d - w / 2 + .06, d + w / 2 - .06, .3, .34, pc); }); }
    function tabu(M, s, d, c, sc) { cyl(M, s, d, .74, .17, .05, sc, .17, 12); [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { B(M, s + a * .14, .07, d + b * .14, .03, .68, .03, c); }); }); X(M, s - .15, s + .15, d - .15, d - .13, .33, .36, c); X(M, s - .15, s + .15, d + .13, d + .15, .33, .36, c); X(M, s - .15, s + .15, d + .15, d + .17, .98, 1.02, c); }
    [21.1, 19.95].forEach(function (s) { alta(F, s, 1.05, 1.1, .62, lin('#b9b6ae'), bk); }); [[21.45, 1.65], [20.75, 1.65], [20.2, 1.65], [19.6, 1.65]].forEach(function (q) { tabu(F, q[0], q[1], bk, bk); }); solid(19.35, 21.7, .7, 1.75, 1.1); solid(22, 22.6, .65, 1.25, 1);

    // --- interior: suelo de madera, mural, mostrador de mármol y mesas de madera con cristal
    var wa = lin('#f0ece4'), h = 3.02, s0 = S0 + .08, s1 = S1 - .08, d0 = D0 + .1, d1 = -.12, WHI = [900, 900, 4, 4];
    lid(I, s0, s1, d0, .06, .08, one, 1, SUE); lid(I, s0, s1, d0, d1, h, lin('#e4dfd5'), -1, WHI); Q(I, s0, s1, 0, h, d0, WHI, wa); L(I, s1, d0, d1, 0, h, WHI, lin('#e6e1d8'), -1); L(I, s0, d0, d1, 0, h, WHI, lin('#e2ddd3'), 1);
    Q(I, 21.3, 25.1, 1.35, 2.9, d0 + .02, MUR); [22, 23.4, 24.8].forEach(function (s) { X(I, s - .03, s + .03, d0, d0 + .22, 1.02, 1.12, wd); }); X(I, 21.6, 25.1, d0, d0 + .3, 1.12, 1.17, wd); [21.9, 22.3, 22.6, 23.1, 24, 24.4].forEach(function (s, n) { cyl(I, s, d0 + .15, 1.17, n % 2 ? .07 : .09, .09, n % 3 ? wh : lin('#c9b79a'), .11, 10); });
    // estantería de vinos detrás del mostrador
    L(I, s0 + .02, -4.4, -1.7, .95, 2.85, BOT, one, 1); [.95, 1.42, 1.9, 2.38, 2.85].forEach(function (y) { X(I, s0, s0 + .24, -4.4, -1.7, y - .02, y + .03, wd); }); X(I, s0, s0 + .45, -4.4, -1.7, .07, .93, wdD);
    // mostrador: frente de mármol con el nombre y encimera negra
    X(I, 20.15, 20.6, -4.4, -1.6, .08, 1.08, lin('#e9e7e2')); L(I, 20.615, -4.4, -1.6, .1, 1.08, SAL, one, 1); Q(I, 20.15, 20.6, .1, 1.08, -1.585, [MAR[0], MAR[1], 60, 128]); X(I, 20.08, 20.68, -4.45, -1.52, 1.08, 1.13, bk); X(I, 20.12, 20.6, -4.2, -3.2, 1.13, 1.5, lin('#cfdcdd'), lin('#e8eeee')); [-4, -3.7, -3.4].forEach(function (d) { cyl(I, 20.36, d, 1.18, .1, .07, lin(['#c96a3a', '#d9b45a', '#7f9a4e'][Math.round((d + 4) / .3)]), .12, 10); }); cyl(I, 20.3, -2.7, 1.13, .035, .38, al, .035, 8); X(I, 20.2, 20.4, -2.95, -2.45, 1.5, 1.57, al); cyl(I, 20.42, -2.55, 1.5, .018, .16, bk, .018, 6); cyl(I, 20.42, -2.85, 1.5, .018, .16, lin('#b9402f'), .018, 6); cyl(I, 20.36, -2.05, 1.13, .035, .24, lin('#2f4a34'), .014, 8); cyl(I, 20.45, -1.85, 1.13, .035, .24, lin('#4a1f2a'), .014, 8);
    // mesas altas de madera, taburetes, barril de cerveza y extintor
    alta(I, 23, -3.1, 1.6, .75, lin('#8fb0b5'), wdD); X(I, 22.2, 23.8, -3.48, -2.72, .97, 1.05, wdD); alta(I, 24.75, -1.6, .7, 1.5, wd, wd); X(I, 24.4, 25.1, -2.35, -.85, .99, 1.05, wd); [[22.6, -2.45], [23.4, -2.45], [22.6, -3.75], [23.4, -3.75], [24.15, -1.3]].forEach(function (q) { tabu(I, q[0], q[1], wdD, wd); });
    cyl(I, 23, -3.1, 1.1, .06, .16, lin('#2a2b2e'), .06, 10); [24.6, 24.85, 24.7].forEach(function (s, n) { cyl(I, s, -1.9 + n * .16, 1.1, .037, .26, lin(['#20352a', '#3a1720', '#20352a'][n]), .014, 8); }); cyl(I, 21.35, -4.6, .08, .2, .58, al, .2, 14); cyl(I, 21.35, -4.6, .66, .15, .05, lin('#8d9194'), .15, 14); cyl(I, 21, -4.78, .7, .07, .42, lin('#b8261d'), .06, 10);
    [[22.4, -1.6], [22.4, -4.2], [24.3, -3]].forEach(function (q) { cyl(I, q[0], q[1], 2.45, .008, .57, bk, .008, 5); cyl(I, q[0], q[1], 2.28, .16, .18, bk, .05, 12); cyl(I, q[0], q[1], 2.25, .07, .05, lin('#fff0c8'), .07, 8); });
    solid(20.1, 20.65, -4.45, -1.55, 1.1); solid(S0, S0 + .5, -4.4, -1.7, 2.8); solid(22.2, 23.8, -3.5, -2.7, 1.1); solid(24.4, 25.4, -2.4, -.85, 1.1); solid(18.7, 22.2, -.1, .06, 3.1); solid(24.75, 25.4, -.1, .06, 3.1); solid(20.9, 21.6, -5.6, -4.4, .7);
    W.salobre = { at: at, iv: at(19.6, -2.9), h: Math.atan2(ux, uz) };
    // la cámara no sube por encima del techo del local
    var cH = W.camHit; W.camHit = function (x, z, y, py) { var s = (x + 43) * ux + (z - 30.4) * uz, d = (x + 43) * nx + (z - 30.4) * nz; var i = s > S0 && s < S1 && d > D0 && d < -.1, pu = d >= -.1 && d < 3 && s > 22.25 && s < 24.7 && y < 2.45; if (W.salobre.en) return !i && !pu || i && y > 2.75 || cH(x, z, y, py); return i && d < -.6 || cH(x, z, y, py); };
    W.salobre.dentro = function (x, z) { var s = (x + 43) * ux + (z - 30.4) * uz, d = (x + 43) * nx + (z - 30.4) * nz; return s > S0 && s < S1 && d > D0 && d < 0; };

    var tx = tex(canvas(1024, 1024, function (g) {
      g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024); var x, y, n; function R0(t, c) { g.fillStyle = c; g.fillRect(t[0], t[1], t[2], t[3]); } function clip(t, f) { g.save(); g.beginPath(); g.rect(t[0], t[1], t[2], t[3]); g.clip(); g.translate(t[0], t[1]); f(t[2], t[3]); g.restore(); } var SC = 'italic 600 34px "Segoe Script","Bradley Hand","Snell Roundhand","Brush Script MT",cursive';
      R0(SHU, '#e8e4d9'); for (y = 0; y < 160; y += 8) { g.fillStyle = 'rgba(90,84,72,.34)'; g.fillRect(0, y, 160, 2); }
      clip(DOR, function (w, h) { g.fillStyle = '#efece4'; g.fillRect(0, 0, w, h); g.fillStyle = '#5f6d72'; g.fillRect(7, 7, 88, 150); g.fillStyle = '#39454b'; g.fillRect(105, 7, 88, 150); g.fillStyle = 'rgba(170,60,50,.55)'; g.fillRect(9, 7, 26, 150); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(50, 7, 22, 150); g.fillRect(140, 7, 14, 150); });
      clip(PER, function (w, h) { g.fillStyle = '#efece4'; g.fillRect(0, 0, w, h); g.fillStyle = '#46545a'; g.fillRect(7, 7, 146, 146); g.fillStyle = '#e6e2d6'; g.fillRect(7, 7, 146, 96); for (y = 7; y < 103; y += 7) { g.fillStyle = 'rgba(100,92,78,.35)'; g.fillRect(7, y, 146, 1.6); } });
      clip(POR, function (w, h) { g.fillStyle = '#6b4a2c'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f3a3f'; g.fillRect(8, 8, 40, 60); g.fillRect(56, 8, 60, 60); g.fillRect(124, 8, 30, 60); g.fillRect(8, 76, 40, 118); g.fillRect(56, 76, 60, 118); g.fillRect(124, 76, 30, 118); g.fillStyle = 'rgba(200,215,220,.2)'; g.fillRect(64, 84, 20, 100); g.fillStyle = '#c9a15a'; g.fillRect(58, 128, 4, 24); });
      clip(GAR, function (w, h) { g.fillStyle = '#8a4f22'; g.fillRect(0, 0, w, h); for (y = 0; y < 160; y += 32) { g.fillStyle = 'rgba(30,10,0,.4)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(30,10,0,.15)'; g.fillRect(0, y + 11, w, 1); g.fillRect(0, y + 21, w, 1); } });
      clip(ESC, function (w, h) { var q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#4c5b58'); q.addColorStop(.45, '#7d8b86'); q.addColorStop(1, '#5a6864'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(225,232,226,.4)'; g.fillRect(0, 88, w, 72); g.fillStyle = '#1f2826'; g.font = SC; g.fillText('Salobre', 24, 134); });
      clip(AWN, function (w, h) { g.fillStyle = '#1d1d20'; g.fillRect(0, 0, w, h); g.fillStyle = '#eceae4'; g.font = SC; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('Salobre', 80, 32); g.fillText('Salobre', 432, 32); g.font = SC.replace('34', '20'); g.fillText('Vino y Gourmet', 256, 32); });
      clip(TIL, function (w, h) { g.fillStyle = '#5d3123'; g.fillRect(0, 0, w, h); for (y = 0; y < 8; y++) for (x = 0; x < 8; x++) { var v = rr(); g.fillStyle = 'rgb(' + (158 + v * 34 | 0) + ',' + (88 + v * 26 | 0) + ',' + (60 + v * 20 | 0) + ')'; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); g.fillStyle = 'rgba(255,220,190,.1)'; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 4); } });
      // mural marino abstracto, de creación propia
      clip(MUR, function (w, h) { var q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#dfe7e6'); q.addColorStop(1, '#f1ead9'); g.fillStyle = q; g.fillRect(0, 0, w, h); [['#3f8fa6', 60, 30, 0], ['#7fb8bf', 88, 26, 1.2], ['#d9a24a', 116, 30, 2.1], ['#f3ead6', 134, 22, .4], ['#2f6f8a', 150, 28, 2.9], ['#c9853a', 178, 18, 1.7], ['#e9dcc0', 192, 22, 3.3]].forEach(function (c) { g.fillStyle = c[0]; g.beginPath(); g.moveTo(0, h); for (x = 0; x <= w; x += 8) g.lineTo(x, c[1] + Math.sin(x / 70 + c[3]) * c[2] + Math.sin(x / 23 + c[3] * 2) * 5); g.lineTo(w, h); g.fill(); }); for (n = 0; n < 240; n++) { g.fillStyle = rr() < .5 ? 'rgba(255,255,255,.12)' : 'rgba(30,60,70,.07)'; g.fillRect(rr() * w, rr() * h, 10 + rr() * 50, 1.5); } });
      function marmol(t) { clip(t, function (w, h) { g.fillStyle = '#efeeeb'; g.fillRect(0, 0, w, h); for (n = 0; n < 15; n++) { g.strokeStyle = 'rgba(130,134,140,' + (.12 + rr() * .3) + ')'; g.lineWidth = .7 + rr() * 2; g.beginPath(); var a = rr() * w, b = rr() * h; g.moveTo(a, b); for (var m = 0; m < 7; m++) { a += 12 + rr() * 26; b += (rr() - .4) * 30; g.lineTo(a, b); } g.stroke(); } }); } marmol(SAL); marmol(MAR);
      g.fillStyle = '#2b2b2d'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '500 52px Georgia,"Times New Roman",serif'; 'SALOBRE'.split('').forEach(function (c, m) { g.fillText(c, 100 + m * 52, 560); }); g.font = '500 17px Georgia,serif'; g.fillText('V I N O T E C A   &   G O U R M E T', 256, 604);
      clip(SUE, function (w, h) { for (y = 0; y < 12; y++) { var v = rr() * 26; g.fillStyle = 'rgb(' + (128 + v | 0) + ',' + (88 + v | 0) + ',' + (62 + v * .7 | 0) + ')'; g.fillRect(0, y * 21.4, w, 21); g.fillStyle = 'rgba(40,20,10,.5)'; g.fillRect(0, y * 21.4, w, 1.4); g.fillRect((y * 97) % 256, y * 21.4, 1.4, 21); for (n = 0; n < 6; n++) { g.fillStyle = 'rgba(50,28,14,.13)'; g.fillRect(rr() * w, y * 21.4 + rr() * 19, 30 + rr() * 60, 1); } } });
      clip(BOT, function (w, h) { g.fillStyle = '#4a2f1e'; g.fillRect(0, 0, w, h); for (y = 0; y < 4; y++) for (x = 0; x < 30; x++) { if (rr() < .08) continue; var c = ['#1d2f24', '#2b1418', '#3a4a2a', '#c9b06a', '#1c1f24'][Math.floor(rr() * 5)], X0 = 6 + x * 16.8, Y0 = y * 57.5 + 8; g.fillStyle = c; g.fillRect(X0, Y0 + 17, 11, 31); g.fillRect(X0 + 3.6, Y0 + 4, 4, 15); g.fillStyle = ['#efe8d6', '#d9c9a0', '#b8342a', '#e9e4da'][Math.floor(rr() * 4)]; g.fillRect(X0 + 1, Y0 + 28, 9, 12); g.fillStyle = ['#8c1f24', '#c9a24a', '#222'][Math.floor(rr() * 3)]; g.fillRect(X0 + 3.6, Y0 + 4, 4, 5); } });
      clip(PIZ, function (w, h) { g.fillStyle = '#7a5230'; g.fillRect(0, 0, w, h); g.fillStyle = '#26292b'; g.fillRect(9, 9, w - 18, h - 18); g.fillStyle = '#f2efe6'; g.textAlign = 'center'; g.font = '700 30px Georgia,serif'; g.fillText('NOU', w / 2, 48); g.fillText('SALOBRE', w / 2, 84); g.font = '500 19px Georgia,serif'; g.fillText('Vinos y tapas', w / 2, 132); g.fillStyle = '#ffd98a'; g.fillText('Haz tu tapa.', w / 2, 178); g.fillText('Si gusta,', w / 2, 202); g.fillText('cerveza gratis', w / 2, 226); });
      clip(BRI, function (w, h) { g.fillStyle = '#d2b79c'; g.fillRect(0, 0, w, h); for (y = 0; y < 14; y++) for (x = -1; x < 4; x++) { var v = rr() * 30; g.fillStyle = 'rgb(' + (176 + v | 0) + ',' + (98 + v | 0) + ',' + (62 + v * .7 | 0) + ')'; g.fillRect(x * 42 + (y % 2) * 21, y * 11.5, 39.5, 9.6); } });
      clip(CAR, function (w, h) { g.fillStyle = '#f2ede2'; g.fillRect(0, 0, w, h); g.fillStyle = '#b9302a'; g.fillRect(0, 0, w, 7); g.fillRect(0, h - 7, w, 7); g.textAlign = 'center'; g.font = '900 36px Arial,sans-serif'; g.fillText('CARNICERÍA', w / 2, h / 2 + 2); });
      clip(PUE, function (w, h) { g.fillStyle = '#4a2817'; g.fillRect(0, 0, w, h); g.fillStyle = '#2d1a10'; g.fillRect(14, 10, w - 28, 52); g.fillRect(14, 70, w - 28, 52); g.fillStyle = '#6f7b7a'; g.fillRect(18, 14, w - 36, 44); g.fillStyle = '#4b5a58'; g.fillRect(18, 74, w - 36, 44); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(28, 14, 14, 44); });
    })); tx.anisotropy = 8;
    // interior con la luz puesta: cada cara lleva su sombreado
    for (i = 0; i < I.p.length / 3; i++) { var ny = I.n[i * 3 + 1], q = ny > .5 ? 1 : ny < -.5 ? .82 : .78 + .14 * Math.abs(I.n[i * 3] * nx + I.n[i * 3 + 2] * nz); I.c[i * 3] *= q; I.c[i * 3 + 1] *= q; I.c[i * 3 + 2] *= q; }
    [[C, new T.MeshLambertMaterial({ map: tx, vertexColors: true, side: T.DoubleSide })], [I, new T.MeshBasicMaterial({ map: tx, vertexColors: true, side: T.DoubleSide, color: 0xe6dccb })]].forEach(function (m, n) { var e = new T.Mesh(m[0].geo(), m[1]); e.matrixAutoUpdate = false; e.receiveShadow = !n; scene.add(e); });
  })();

  // --- El Portal (Av. Neptú, 2): esquina del edificio con el bar abierto, terraza y césped, según Street View.
  // Ejes desde la esquina: s hacia el interior por Av. Neptú, t hacia el interior por el lado de la plaza. Fuera es negativo
  (function () {
    var KX = -16.9, KZ = 16.6, ax = -.505, az = -.863, bx = .863, bz = -.505, F = chunk(-20, 12, 'flat'), FA = chunk(-20, 12, 'fac'), C = new Buf(), I = new Buf(), rr = rng(202), i, k;
    var cr = FICHA.art.c, cb = lin('#ece6da'), wh = lin('#f6f5f1'), one = lin('#ffffff'), bk = lin('#26282b'), al = lin('#d4d8da'), gl = lin('#cfe2da'), be = lin('#b89c78'), beL = lin('#cfb896'), gr = lin('#3b7434'), wd = lin('#7a4a2a'), wdL = lin('#a8703f'), gf = 3.4, fh = 2.95, H = gf + 4 * fh, S1 = 10.3, T1 = 8, G = .6, WHI = [900, 900, 4, 4];
    function at(s, t) { return [KX + ax * s + bx * t, KZ + az * s + bz * t]; }
    function X(M, s0, s1, t0, t1, y0, y1, c, t) { var p = at((s0 + s1) / 2, (t0 + t1) / 2); M.box(p[0], y0, p[1], s1 - s0, y1 - y0, t1 - t0, ax, az, c, t); }
    function q4(M, P, n, uv, c) { var a = P[0], b = P[1], e = P[2], x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], s = (x[1] * y[2] - x[2] * y[1]) * n[0] + (x[2] * y[0] - x[0] * y[2]) * n[1] + (x[0] * y[1] - x[1] * y[0]) * n[2], id = P.map(function (p, m) { return M.v(p[0], p[1], p[2], n[0], n[1], n[2], c || one, uv ? uv[m][0] / 1024 : 0, uv ? 1 - uv[m][1] / 1024 : 0); }); if (s > 0) M.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); else M.i.push(id[0], id[2], id[1], id[0], id[3], id[2]); }
    // cara n (paralela a Neptú, o = t) o p (paralela a la plaza, o = s); g = 1 mira hacia la calle
    function Q(M, f, a0, a1, y0, y1, o, t, c, g) { g = g || 1; var N = f === 'n', l = (N ? g > 0 : g < 0) ? a1 : a0, r = l === a0 ? a1 : a0, p = N ? at(l, o) : at(o, l), q = N ? at(r, o) : at(o, r), u0 = t[0] + .5, u1 = t[0] + t[2] - .5, v0 = t[1] + t[3] - .5, v1 = t[1] + .5; q4(M, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], N ? [-bx * g, 0, -bz * g] : [-ax * g, 0, -az * g], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], c); }
    function lid(M, s0, s1, t0, t1, y, c, up, t) { q4(M, [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].map(function (q) { q = at(q[0], q[1]); return [q[0], y, q[1]]; }), [0, up || 1, 0], t && [[t[0], t[1]], [t[0] + t[2], t[1]], [t[0] + t[2], t[1] + t[3]], [t[0], t[1] + t[3]]], c); }
    function cyl(M, s, t, y, r, h, c, r2, n) { var p = at(s, t), m = new T.Matrix4(); m.setPosition(p[0], y + h / 2, p[1]); M.add(new T.CylinderGeometry(r2 === undefined ? r : r2, r, h, n || 12), m, c); }
    function solid(s0, s1, t0, t1, h) { var c = [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)], a = 0; c.forEach(function (q, m) { var w = c[(m + 1) % 4]; a += q[0] * w[1] - w[0] * q[1]; }); if (a < 0) c.reverse(); var xs = c.map(function (q) { return q[0]; }), zs = c.map(function (q) { return q[1]; }), o = { p: [].concat.apply([], c), x0: Math.min.apply(0, xs), x1: Math.max.apply(0, xs), z0: Math.min.apply(0, zs), z1: Math.max.apply(0, zs), h: h, i: -1 }; W.bgrid.put(o.x0 - 3, o.z0 - 3, o.x1 + 3, o.z1 + 3, o); }
    var SIG = [0, 0, 512, 200], SHU = [512, 0, 200, 160], DOR = [768, 0, 200, 200], BLO = [0, 210, 512, 128], BOT = [0, 350, 512, 230], FLO = [0, 600, 256, 256], DIA = [512, 260, 128, 128], PIZ = [650, 260, 110, 180], TEL = [512, 460, 256, 150], FUT = [280, 600, 220, 130], CAR = [780, 270, 120, 170], MAC = [300, 760, 200, 150];

    // --- pisos: cuerpo, esquina retranqueada con terraza y remate
    X(F, 3.4, S1, 0, T1, gf - .3, H, cr); X(F, 0, 3.4, 4, T1, gf - .3, H, cr); X(F, 1.5, 3.4, 1.5, 4, gf - .3, H, cr); lid(F, 0, S1, 0, T1, gf - .31, cb, -1);
    X(F, -.95, S1, -.95, T1, H, H + .22, wh); lid(F, -.7, S1, -.7, T1, H + .24, lin('#a5705a')); X(F, 3.4, S1, -.08, 0, gf - .3, gf + .24, cb); X(F, -.08, 0, 4, T1, gf - .3, gf + .24, cb);
    function canto(P, y) { for (var m = 1; m < P.length; m++) { var a = P[m - 1], b = P[m], s0 = Math.min(a[0], b[0]), s1 = Math.max(a[0], b[0]), t0 = Math.min(a[1], b[1]), t1 = Math.max(a[1], b[1]), th = .05, H2 = s1 - s0 < .01, e = function (w, y0, y1, c) { X(F, H2 ? s0 - w : s0 - w, H2 ? s0 + w : s1 + w, H2 ? t0 - w : t0 - w, H2 ? t1 + w : t0 + w, y0, y1, c); }; e(.07, y - .32, y + .22, cb); e(.02, y + .24, y + .82, gl); e(.03, y + .84, y + .87, wh); e(.03, y + .96, y + .99, wh); e(.035, y + 1.08, y + 1.12, wh); var L = Math.max(s1 - s0, t1 - t0), n = Math.max(1, Math.round(L / 1.3)); for (var j = 0; j <= n; j++) X(F, lerp(s0, s1, j / n) - .025, lerp(s0, s1, j / n) + .025, lerp(t0, t1, j / n) - .025, lerp(t0, t1, j / n) + .025, y + .2, y + 1.1, wh); } }
    for (k = 0; k < 4; k++) {
      var y = gf + k * fh, E = [[3.4, 0], [3.4, -.9], [-.9, -.9], [-.9, 4], [0, 4]]; slabAt(F, [[3.4, 1.5]].concat(E, [[1.5, 4], [1.5, 1.5]]).map(function (p) { return at(p[0], p[1]); }), y); canto(E, y);
      var E2 = [[0, 6.9], [-.9, 6.9], [-.9, 10.6], [0, 10.6]]; slabAt(F, E2.map(function (p) { return at(p[0], p[1]); }), y); canto(E2, y);
      Q(C, 'n', 1.9, 3.3, y + .03, y + 2.15, 1.48, DOR); Q(C, 'p', 2, 3.8, y + .03, y + 2.15, 1.48, DOR); Q(C, 'p', 7.4, 10, y + .03, y + 2.15, -.03, DOR);
      Q(C, 'n', 3.9, 5.2, y + 1, y + 2.2, -.02, SHU); Q(C, 'n', 7.9, 9.4, y + 1, y + 2.2, -.02, SHU); Q(C, 'p', 4.4, 6.4, y + .95, y + 2.2, -.02, SHU); X(F, 3.8, 5.3, -.14, -.02, y + 2.24, y + 2.36, wh); X(F, 7.8, 9.5, -.14, -.02, y + 2.24, y + 2.36, wh);
      if (k % 2) X(F, .4, .75, -.6, -.35, y + .5, y + 2.3, lin('#2456a6'));
    }
    // --- planta baja: muros blancos con huecos de verdad
    var wt = lin('#f1efe9');
    function muro(f, a0, a1, y0, y1) { if (f === 'n') X(F, a0, a1, G, G + .15, y0, y1, wt); else X(F, G, G + .15, a0, a1, y0, y1, wt); Q(I, f, a0, a1, y0, y1, G + .165, WHI, lin('#d8c8b2'), -1); }
    function vent(f, a0, a1, y0, y1, n) { function b(p, q, u, v) { if (f === 'n') X(F, p, q, G - .02, G + .13, u, v, wh); else X(F, G - .02, G + .13, p, q, u, v, wh); } b(a0, a1, y0, y0 + .07); b(a0, a1, y1 - .07, y1); for (var m = 0; m <= n; m++) { var a = lerp(a0 + .035, a1 - .035, m / n); b(a - .035, a + .035, y0, y1); } }
    [[G, 1.2], [3.7, 4.5], [7.3, 7.9], [9.9, S1]].forEach(function (r) { muro('n', r[0], r[1], 0, 3.1); }); [[1.2, 3.7], [7.9, 9.9]].forEach(function (r) { muro('n', r[0], r[1], 0, 1.05); muro('n', r[0], r[1], 2.42, 3.1); vent('n', r[0], r[1], 1.05, 2.42, 4); X(F, r[0], r[1], G - .05, G, .92, 1.05, lin('#a9a7a2')); }); muro('n', 5.9, 7.3, 0, 1.05); muro('n', 4.5, 7.3, 2.42, 3.1); vent('n', 5.9, 7.3, 1.05, 2.42, 2);
    vent('n', 4.5, 5.9, .08, 2.42, 2); X(F, 4.5, 5.9, G + .02, G + .08, .1, 1, wh); // puerta de Neptú, cerrada
    muro('p', G, 3, 0, 3.1); muro('p', 3, 4.7, 2.42, 3.1); muro('p', 4.7, 5.5, 0, 3.1); muro('p', 5.5, 7.4, 0, 1.05); muro('p', 5.5, 7.4, 2.42, 3.1); vent('p', 5.5, 7.4, 1.05, 2.42, 4); muro('p', 7.4, T1, 0, 3.1);
    [[3, 1], [4.7, -1]].forEach(function (d) { X(F, G - .72, G, d[0] - .03, d[0] + .03, .1, 2.4, wh); X(F, G - .62, G - .1, d[0] - .035, d[0] + .035, 1.05, 2.3, lin('#4a5a62')); }); // hojas abiertas
    Q(C, 'p', .85, 2.85, 1.35, 2.13, G - .012, SIG); Q(C, 'p', 4.82, 5.38, .5, 1.42, G - .015, PIZ);[1.7, 2.1, 2.5].forEach(function (y) { X(F, G - .16, G, 4.76, 5.44, y, y + .13, wh); for (var m = 0; m < 5; m++) cyl(F, G - .1, 4.84 + m * .13, y + .1, .05, .12, lin(m % 2 ? '#4d8a3a' : '#7fae4a'), .07, 6); });
    // toldos recogidos y escalones
    [[.5, 4.2], [4.4, 10]].forEach(function (r) { X(F, r[0], r[1], .3, G, 2.62, 2.86, lin('#33363a')); X(F, r[0], r[1], .27, .3, 2.5, 2.66, lin('#1f2124')); }); X(F, -.15, G, 2.7, 5, .07, .13, wdL); X(F, -.5, -.15, 2.7, 5, .07, .1, wd); X(F, 4.3, 6.1, .15, G, .07, .12, lin('#b98a72'));

    // --- terraza de baldosa, césped artificial, mesas y bolardos
    lid(F, -4.6, S1, -3.1, G, .075, be); lid(F, -4.6, G, G, 4.3, .075, be); for (i = 0; i < 25; i++) X(F, -4.6 + i * .62 - .012, -4.6 + i * .62 + .012, -3.1, i < 9 ? 4.3 : G, .07, .081, beL); for (i = 0; i < 12; i++) X(F, -4.6, i * .62 - 3.1 < G ? S1 : G, i * .62 - 3.1 - .012, i * .62 - 3.1 + .012, .07, .081, beL);
    lid(F, -4.6, G, 4.3, 13.5, .08, gr);
    function silla(s, t, h) { var c = Math.cos(h), n = Math.sin(h), p = at(s, t), dx = ax * c + bx * n, dz = az * c + bz * n, q = lin('#2f3236'); F.box(p[0], .5, p[1], .44, .05, .44, dx, dz, q); F.box(p[0] - dz * .22, .55, p[1] + dx * .22, .42, .42, .05, dx, dz, q);[-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { F.box(p[0] + dx * .18 * a - dz * .18 * b, .07, p[1] + dz * .18 * a + dx * .18 * b, .04, .44, .04, dx, dz, q); }); F.box(p[0] + dx * .21 * a, .7, p[1] + dz * .21 * a, .04, .04, .4, dx, dz, q); }); }
    var MES = [[2.3, -1.5], [8.7, -1.5], [-2.1, -1.4], [-2.6, 1.5], [-2.7, 6], [-2.2, 12]]; MES.forEach(function (m, n) { X(F, m[0] - .38, m[0] + .38, m[1] - .38, m[1] + .38, .76, .8, wh); [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { X(F, m[0] + a * .33 - .02, m[0] + a * .33 + .02, m[1] + b * .33 - .02, m[1] + b * .33 + .02, .07, .76, al); }); }); silla(m[0], m[1] + .72, 0); silla(m[0], m[1] - .72, Math.PI); if (n % 2) silla(m[0] - .72, m[1], Math.PI / 2 * 3); else silla(m[0] + .72, m[1], Math.PI / 2); solid(m[0] - .4, m[0] + .4, m[1] - .4, m[1] + .4, .8); });
    [[-5.3, -2.6], [-5.4, .8], [-5.4, 4.2], [-5.4, 7.6]].forEach(function (b) { cyl(F, b[0], b[1], 0, .17, .62, lin('#7d756a'), .16, 10); cyl(F, b[0], b[1], .62, .165, .08, lin('#8b8377'), .1, 10); solid(b[0] - .15, b[0] + .15, b[1] - .15, b[1] + .15, .7); });
    var sh = W.sinHierba; W.sinHierba = function (x, z) { var u = x - KX, v = z - KZ, s = u * ax + v * az, t = u * bx + v * bz; return s > -5.2 && s < S1 && t > -3.6 && t < 14 && (s < G + .2 || t < T1) || sh(x, z); };

    // --- interior
    var c0 = .08, hh = 3.04; lid(I, G, S1, G, T1, c0, one, 1, FLO); lid(I, G, S1, G, T1, hh, lin('#4a2f2c'), -1, WHI); Q(I, 'n', G, S1, 0, hh, T1 - .06, WHI, lin('#8e3f38')); Q(I, 'p', G, T1, 0, hh, 9.98, WHI, lin('#c9b49a'));
    // barra con bloques de vidrio iluminados y botellero
    X(I, 3, 9.4, 6.5, 6.95, .08, 1.06, wd); Q(I, 'n', 3.05, 9.35, .16, .96, 6.485, BLO); Q(I, 'p', 6.5, 6.95, .16, .96, 2.985, [0, 210, 60, 128]); X(I, 2.9, 9.5, 6.38, 7.02, 1.06, 1.12, wdL); Q(I, 'n', 3.4, 9, 1.05, 2.6, T1 - .1, BOT); X(I, 3.3, 9.1, T1 - .3, T1 - .06, .98, 1.03, wdL); X(I, 3.3, 9.1, T1 - .3, T1 - .06, 2.6, 2.66, wdL);
    cyl(I, 6.2, 6.7, 1.12, .04, .4, al, .04, 8); X(I, 5.95, 6.45, 6.63, 6.77, 1.5, 1.58, al); [6.05, 6.35].forEach(function (s, n) { cyl(I, s, 6.62, 1.55, .02, .18, lin(n ? '#c22a2a' : '#d8a52a'), .02, 6); }); X(I, 7.6, 8.4, 6.5, 6.85, 1.12, 1.45, lin('#c9d6d8')); [3.8, 5, 6.9, 8.6].forEach(function (s) { cyl(I, s, 5.95, .72, .18, .06, lin('#a32f2a'), .18, 14); cyl(I, s, 5.95, .08, .03, .64, al, .03, 8); cyl(I, s, 5.95, .08, .17, .03, al, .15, 12); });
    // tele, diana, carteles, tragaperras y mesitas
    Q(I, 'p', 3.6, 5.6, 1.5, 2.6, 9.92, TEL); Q(I, 'p', 1.6, 2.4, 1.35, 2.15, 9.93, DIA); Q(I, 'n', 1, 1.75, 1.3, 2.36, T1 - .09, CAR); X(I, 1, 1.7, 7.1, 7.9, .08, 1.75, lin('#33246b')); Q(I, 'p', 7.15, 7.85, .85, 1.7, 1.0, MAC, one); Q(I, 'n', 1.05, 1.65, .85, 1.7, 7.09, MAC);
    [[8.8, 2.2], [2, 5.7]].forEach(function (m) { cyl(I, m[0], m[1], 1, .33, .05, wdL, .33, 18); cyl(I, m[0], m[1], .08, .04, .92, bk, .04, 8); cyl(I, m[0], m[1], .08, .24, .04, bk, .2, 14); cyl(I, m[0] + .1, m[1], 1.05, .035, .2, lin('#7a4a1c'), .013, 8); cyl(I, m[0] - .1, m[1] + .08, 1.05, .035, .2, lin('#2f6a34'), .013, 8); solid(m[0] - .3, m[0] + .3, m[1] - .3, m[1] + .3, 1.1); });
    [[3.2, 5.9], [5.2, 3.2], [7.6, 5.9], [8.6, 2.4]].forEach(function (q) { cyl(I, q[0], q[1], 2.55, .008, .5, bk, .008, 5); cyl(I, q[0], q[1], 2.35, .2, .2, lin('#b8322a'), .06, 14); cyl(I, q[0], q[1], 2.31, .1, .06, lin('#ffe9b8'), .1, 10); });
    // futbolín
    var fs = 5.2, ft = 3.2; X(I, fs - .8, fs + .8, ft - .45, ft + .45, .62, .8, wd); lid(I, fs - .72, fs + .72, ft - .37, ft + .37, .815, one, 1, FUT); [-1, 1].forEach(function (a) { X(I, fs - .8, fs + .8, ft + a * .41 - .04, ft + a * .41 + .04, .8, .95, wdL); X(I, fs + a * .76 - .04, fs + a * .76 + .04, ft - .45, ft + .45, .8, .95, wdL); [-1, 1].forEach(function (b) { X(I, fs + a * .7 - .05, fs + a * .7 + .05, ft + b * .36 - .05, ft + b * .36 + .05, .08, .62, wd); }); });
    [[-.63, 1, 0], [-.45, 2, 0], [-.27, 3, 1], [-.09, 4, 0], [.09, 4, 1], [.27, 3, 0], [.45, 2, 1], [.63, 1, 1]].forEach(function (r) { var o = r[2] ? 1 : -1, c = lin(r[2] ? '#2a5db0' : '#c9302c'); X(I, fs + r[0] - .009, fs + r[0] + .009, ft - (o < 0 ? .78 : .5), ft + (o > 0 ? .78 : .5), .905, .923, al); X(I, fs + r[0] - .02, fs + r[0] + .02, ft + o * .72 - .07, ft + o * .72 + .07, .894, .934, bk); for (var m = 0; m < r[1]; m++) { var u = ft + (m - (r[1] - 1) / 2) * (r[1] === 4 ? .17 : .22); X(I, fs + r[0] - .02, fs + r[0] + .02, u - .03, u + .03, .83, .95, c); X(I, fs + r[0] - .02, fs + r[0] + .02, u - .018, u + .018, .95, .99, lin('#e8bf98')); } }); cyl(I, fs + .05, ft + .06, .82, .017, .034, wh, .017, 8);
    solid(fs - .8, fs + .8, ft - .45, ft + .45, 1); solid(2.9, 9.5, 6.4, T1, 1.2); solid(.95, 1.75, 7, T1, 1.8);
    solid(9.95, 10.45, G, T1, 3.1); solid(G, S1, G, G + .15, 3.1); solid(G, G + .15, G, 3, 3.1); solid(G, G + .15, 4.7, T1, 3.1); solid(G - .7, G, 2.96, 3.04, 2.4); solid(G - .7, G, 4.66, 4.74, 2.4);
    W.portal = { at: at, fu: at(fs, ft), te: [at(4.6, 4.15), at(5.75, 4.2), at(6.75, 3.1), at(8.3, 2.7)], ju: at(2.9, 3.6), jh: Math.atan2(ax, az), jy: Math.atan2(-ax * .45 - bx * .8, -az * .45 - bz * .8) };
    var cH = W.camHit; W.camHit = function (x, z, y, py) { var u = x - KX, v = z - KZ, s = u * ax + v * az, t = u * bx + v * bz; var d = s > G + .15 && s < 9.95 && t > G + .15 && t < 7.95, pu = t > 3.05 && t < 4.6 && s > -2.6 && s <= G + .15 && y < 2.4; if (W.portal.en) return !d && !pu || d && y > 2.8 || cH(x, z, y, py); return d && s > 1.2 || cH(x, z, y, py); };
    W.portal.dentro = function (x, z) { var u = x - KX, v = z - KZ, s = u * ax + v * az, t = u * bx + v * bz; return s > G && s < S1 && t > G && t < T1; };

    var tx = tex(canvas(1024, 1024, function (g) {
      g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024); var x, y, n; function clip(t, f) { g.save(); g.beginPath(); g.rect(t[0], t[1], t[2], t[3]); g.clip(); g.translate(t[0], t[1]); f(t[2], t[3]); g.restore(); }
      clip(SIG, function (w, h) { g.fillStyle = '#f1efe9'; g.fillRect(0, 0, w, h); g.textBaseline = 'alphabetic'; function L(c, f, X0, Y0, r, q) { g.save(); g.translate(X0, Y0); g.rotate(r || 0); g.fillStyle = q; g.font = f; g.fillText(c, 0, 0); g.restore(); } L('el', 'italic 400 104px "Snell Roundhand","Segoe Script",cursive,Georgia', 14, 166, -.1, '#3b3a3c'); L('P', '900 150px Georgia,serif', 140, 146, 0, '#1f3f66'); g.fillStyle = '#d8322c'; g.fillRect(222, 70, 74, 84); L('o', '900 88px Arial,sans-serif', 235, 140, 0, '#fffaf0'); L('R', '700 104px "Courier New",monospace', 296, 146, -.04, '#7f9470'); L('t', '900 150px Georgia,serif', 350, 146, .05, '#e2992c'); L('A', '900 84px Arial,sans-serif', 398, 146, 0, '#2e8a55'); L('l', 'italic 700 118px Georgia,serif', 460, 150, 0, '#c33a4c'); });
      clip(SHU, function (w, h) { g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h); g.fillStyle = '#e4ddcc'; g.fillRect(6, 6, 91, h - 12); g.fillRect(103, 6, 91, h - 12); for (y = 6; y < h - 8; y += 7) { g.fillStyle = 'rgba(110,100,80,.3)'; g.fillRect(6, y, 188, 1.6); } });
      clip(DOR, function (w, h) { g.fillStyle = '#f7f6f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#54656d'; g.fillRect(8, 8, 88, h - 14); g.fillStyle = '#3f4d55'; g.fillRect(105, 8, 88, h - 14); g.fillStyle = 'rgba(255,255,255,.17)'; g.fillRect(24, 8, 26, h - 14); g.fillRect(140, 8, 16, h - 14); });
      clip(BLO, function (w, h) { g.fillStyle = '#5b2f1a'; g.fillRect(0, 0, w, h); for (y = 0; y < 3; y++) for (x = 0; x < 12; x++) { var X0 = x * 42.6 + 3, Y0 = y * 42.6 + 3, q = g.createRadialGradient(X0 + 18, Y0 + 18, 3, X0 + 18, Y0 + 18, 27); q.addColorStop(0, '#fff6d8'); q.addColorStop(.6, '#ffc46a'); q.addColorStop(1, '#c4702c'); g.fillStyle = q; g.fillRect(X0, Y0, 37, 37); g.strokeStyle = 'rgba(255,255,255,.5)'; g.strokeRect(X0 + 5, Y0 + 5, 27, 27); } });
      clip(BOT, function (w, h) { var q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#c2382f'); q.addColorStop(1, '#5a1a1c'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (y = 0; y < 3; y++) { g.fillStyle = '#ffd9a0'; g.fillRect(0, y * 76 + 72, w, 5); for (x = 0; x < 26; x++) { if (rr() < .1) continue; var c = ['#1d5a34', '#7a3a14', '#d8c9a0', '#2a4f8a', '#b9c7c9', '#a3231f'][Math.floor(rr() * 6)], X1 = 5 + x * 19.4, bh = 42 + rr() * 16; g.fillStyle = c; g.fillRect(X1, y * 76 + 72 - bh * .68, 13, bh * .68); g.fillRect(X1 + 4, y * 76 + 72 - bh, 5, bh * .4); g.fillStyle = 'rgba(255,245,225,.85)'; g.fillRect(X1 + 1.5, y * 76 + 72 - bh * .42, 10, 11); } } });
      clip(FLO, function (w, h) { for (y = 0; y < 8; y++) for (x = 0; x < 8; x++) { var v = rr() * 14; g.fillStyle = 'rgb(' + (92 + v | 0) + ',' + (62 + v | 0) + ',' + (48 + v | 0) + ')'; g.fillRect(x * 32, y * 32, 31, 31); g.fillStyle = '#33241c'; g.fillRect(x * 32 + 31, y * 32, 1, 32); g.fillRect(x * 32, y * 32 + 31, 32, 1); } });
      clip(DIA, function (w, h) { g.fillStyle = '#c9b49a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1c1e'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); for (n = 0; n < 20; n++) { g.fillStyle = n % 2 ? '#ead9b4' : '#26262a'; g.beginPath(); g.moveTo(64, 64); g.arc(64, 64, 48, n * .314, n * .314 + .314); g.fill(); } g.lineWidth = 4; [47, 28].forEach(function (r) { for (n = 0; n < 20; n++) { g.strokeStyle = n % 2 ? '#2e8a4a' : '#c22f2a'; g.beginPath(); g.arc(64, 64, r, n * .314, n * .314 + .314); g.stroke(); } }); g.fillStyle = '#2e8a4a'; g.beginPath(); g.arc(64, 64, 6, 0, 7); g.fill(); g.fillStyle = '#c22f2a'; g.beginPath(); g.arc(64, 64, 3, 0, 7); g.fill(); });
      clip(PIZ, function (w, h) { g.fillStyle = '#e8b02a'; g.fillRect(0, 0, w, h); g.fillStyle = '#25282a'; g.fillRect(7, 7, w - 14, h - 14); g.textAlign = 'center'; g.fillStyle = '#fff6df'; g.font = '700 21px Georgia,serif'; g.fillText('HOY', w / 2, 36); g.font = '500 14px Georgia,serif'; ['Bravas', 'Tercios', 'y bofetones'].forEach(function (s, m) { g.fillText(s, w / 2, 62 + m * 20); }); g.fillStyle = '#ffb03a'; g.font = '700 16px Georgia,serif'; g.fillText('CRAZY', w / 2, 132); g.fillText('FUTBOLÍN', w / 2, 152); });
      clip(TEL, function (w, h) { g.fillStyle = '#111'; g.fillRect(0, 0, w, h); g.fillStyle = '#3f9a4a'; g.fillRect(7, 7, w - 14, h - 14); for (x = 0; x < 6; x++) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(7 + x * 48, 7, 24, h - 14); } g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.strokeRect(20, 20, w - 40, h - 40); g.beginPath(); g.moveTo(w / 2, 20); g.lineTo(w / 2, h - 20); g.arc(w / 2, h / 2, 20, 0, 7); g.stroke(); for (n = 0; n < 16; n++) { g.fillStyle = n % 2 ? '#e8e8ee' : '#d8322c'; g.fillRect(26 + rr() * (w - 52), 26 + rr() * (h - 56), 5, 9); } });
      clip(FUT, function (w, h) { g.fillStyle = '#2f8a45'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2f5ee'; g.lineWidth = 2.5; g.strokeRect(5, 5, w - 10, h - 10); g.beginPath(); g.moveTo(w / 2, 5); g.lineTo(w / 2, h - 5); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, 20, 0, 7); g.stroke(); g.strokeRect(5, 36, 28, h - 72); g.strokeRect(w - 33, 36, 28, h - 72); });
      clip(CAR, function (w, h) { g.fillStyle = '#f0c63a'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.fillStyle = '#b3261f'; g.font = '900 25px Arial,sans-serif'; g.fillText('GRAN', w / 2, 38); g.fillText('TORNEO', w / 2, 66); g.fillStyle = '#1d2b44'; g.font = '700 14px Arial,sans-serif'; g.fillText('de futbolín', w / 2, 90); g.fillText('Trae casco', w / 2, 128); g.fillText('y dentista', w / 2, 146); });
      clip(MAC, function (w, h) { g.fillStyle = '#1b1240'; g.fillRect(0, 0, w, h); ['#ff4f6a', '#ffd23f', '#49d6ff'].forEach(function (c, m) { g.fillStyle = '#fff'; g.fillRect(16 + m * 58, 40, 50, 62); g.fillStyle = c; g.beginPath(); g.arc(41 + m * 58, 71, 18, 0, 7); g.fill(); }); g.fillStyle = '#ffd23f'; g.fillRect(16, 12, 168, 16); for (n = 0; n < 9; n++) { g.fillStyle = n % 2 ? '#ff4f6a' : '#49d6ff'; g.beginPath(); g.arc(20 + n * 20, 122, 6, 0, 7); g.fill(); } });
    })); tx.anisotropy = 8;
    for (i = 0; i < I.p.length / 3; i++) { var ny = I.n[i * 3 + 1], q = ny > .5 ? 1 : ny < -.5 ? .82 : .8 + .14 * Math.abs(I.n[i * 3] * bx + I.n[i * 3 + 2] * bz); I.c[i * 3] *= q; I.c[i * 3 + 1] *= q; I.c[i * 3 + 2] *= q; }
    [[C, new T.MeshLambertMaterial({ map: tx, vertexColors: true, side: T.DoubleSide })], [I, new T.MeshBasicMaterial({ map: tx, vertexColors: true, side: T.DoubleSide, color: 0xf0d2b8 })]].forEach(function (m, n) { var e = new T.Mesh(m[0].geo(), m[1]); e.matrixAutoUpdate = false; e.receiveShadow = !n; scene.add(e); });
  })();

  // --- Plaça de la Barca: fuente con una barca de trencadís. Diseño propio del juego, no copia la escultura real.
  // Ejes: s a lo largo del paseo, o hacia el mar
  (function () {
    var X0 = 45.5, Z0 = -9, ax = .538, az = .843, nx = .843, nz = -.538, F = chunk(X0, Z0, 'flat'), C = new Buf(), rr = rng(1492), i, j, k, one = lin('#ffffff');
    function at(s, o) { return [X0 + ax * s + nx * o, Z0 + az * s + nz * o]; }
    var HUL = [0, 0, 1024, 256], VEL = [0, 256, 640, 640], VAS = [0, 900, 1024, 120], PAL = [650, 260, 120, 500], BAN = [780, 260, 240, 120], CUB = [780, 390, 240, 240], NAR = [780, 640, 240, 60];
    // malla de n × m puntos con la textura estirada encima
    function malla(n, m, f, t, rep) { var b = C.p.length / 3; for (var u = 0; u <= n; u++) for (var v = 0; v <= m; v++) { var q = f(u / n, v / m), U = rep ? (u / n * rep) : u / n; C.v(q[0], q[1], q[2], 0, 1, 0, one, (t[0] + 2 + U * (t[2] - 4)) / 1024, 1 - (t[1] + 2 + (1 - v / m) * (t[3] - 4)) / 1024); } for (u = 0; u < n; u++) for (v = 0; v < m; v++) { var a = b + u * (m + 1) + v; C.i.push(a, a + m + 1, a + m + 2, a, a + m + 2, a + 1); } }
    function P3(s, y, o) { var p = at(s, o); return [p[0], y, p[1]]; }
    // vaso ovalado: cara exterior, borde ancho y cara interior
    var RA = 3.9, RB = 2.35; function ova(t, e) { return [Math.cos(t * 6.2832) * (RA + e), Math.sin(t * 6.2832) * (RB + e)]; }
    malla(48, 1, function (u, v) { var q = ova(u, .06 - v * .06); return P3(q[0], .02 + v * .6, q[1]); }, VAS); trozos(16, 3, function (u, v) { var q = ova(u, -v * .34); return P3(q[0], .62, q[1]); }); malla(48, 1, function (u, v) { var q = ova(u, -.34); return P3(q[0], .62 - v * .4, q[1]); }, VAS);
    function trozos(n, m, f) { for (var a = 0; a < n; a++) (function (a) { malla(m, 1, function (u, v) { return f((a + u) / n, v); }, NAR); })(a); }
    // casco: del borde a la quilla, con las puntas levantadas
    var LH = 2.75; function bor(x) { return 1.28 + .62 * Math.pow(Math.abs(x), 2.4); } function anc(x) { return 1.02 * Math.pow(1 - Math.pow(Math.abs(x), 2.3), .75); }
    [1, -1].forEach(function (g) { malla(28, 7, function (u, v) { var x = u * 2 - 1, w = Math.sqrt(v), y = lerp(.28, bor(x), v), e = 1 - .14 * (1 - v); return P3(x * LH * e, y, g * anc(x) * (.25 + .75 * w)); }, HUL); });
    malla(20, 2, function (u, v) { var x = (u * 2 - 1) * .95; return P3(x * LH, bor(x) - .22, (v * 2 - 1) * anc(x) * .95); }, CUB);
    [1, -1].forEach(function (g) { trozos(7, 4, function (u, v) { var x = u * 2 - 1; return P3(x * LH, bor(x) + .05, g * (anc(x) + .07 - v * .2)); }); trozos(7, 4, function (u, v) { var x = u * 2 - 1; return P3(x * LH, bor(x) - .07 + v * .12, g * (anc(x) + .07)); }); });
    // roda y codaste
    [1, -1].forEach(function (g) { malla(8, 1, function (u, v) { var a = u * 6.2832; return P3(g * (LH + .02) + Math.cos(a) * .09, 1.1 + v * 1.12, Math.sin(a) * .09); }, [PAL[0], PAL[1], 90, 120]); });
    // palo, entena y vela latina hinchada
    function tubo(p, q, r0, r1, t) { var d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(d[0], d[1], d[2]), D = new T.Vector3(d[0] / l, d[1] / l, d[2] / l), A1 = new T.Vector3(nx, 0, nz), B1 = new T.Vector3().crossVectors(D, A1).normalize(); A1.crossVectors(B1, D).normalize(); malla(10, 1, function (u, v) { var a = u * 6.2832, r = lerp(r0, r1, v), c = Math.cos(a) * r, s = Math.sin(a) * r; return [p[0] + d[0] * v + A1.x * c + B1.x * s, p[1] + d[1] * v + A1.y * c + B1.y * s, p[2] + d[2] * v + A1.z * c + B1.z * s]; }, t); }
    tubo(P3(-.15, 1.05, 0), P3(.1, 5.15, 0), .15, .1, PAL); var V0 = [-2.5, 2.05], V1 = [1.55, 6.35], V2 = [2.2, 2.15]; tubo(P3(V0[0] - .12, V0[1] - .12, .14), P3(V1[0] + .1, V1[1] + .1, .14), .07, .055, PAL);
    malla(16, 16, function (u, v) { // u por la entena, v del puño a la entena
      var a = [lerp(V0[0], V1[0], u), lerp(V0[1], V1[1], u)], s = lerp(V2[0], a[0], v), y = lerp(V2[1], a[1], v), h = Math.sin(v * 3.1416) * Math.sin(Math.min(1, u * .9 + .08) * 3.1416) * .55; return P3(s, y, .2 + h); }, VEL);
    var bol = at(.1, 0); F.add(new T.SphereGeometry(.13, 10, 8), new T.Matrix4().makeTranslation(bol[0], 5.25, bol[1]), lin('#e8902c'));
    // bancos de trencadís y pavimento
    [-6.1, 6.1].forEach(function (s) { [[.3, 1], [-.3, -1]].forEach(function (q) { malla(1, 1, function (u, v) { return P3(s + q[0], .05 + v * .42, (u * 2 - 1) * 1.1); }, BAN); }); [1.1, -1.1].forEach(function (o) { malla(1, 1, function (u, v) { return P3(s + (u * 2 - 1) * .3, .05 + v * .42, o); }, NAR); }); malla(1, 1, function (u, v) { return P3(s + (v * 2 - 1) * .3, .47, (u * 2 - 1) * 1.1); }, BAN); });
    function disco(ea, eb, y, c) { var P = []; for (var m = 0; m < 40; m++) { var t = m / 40 * 6.2832, q = at(Math.cos(t) * ea, Math.sin(t) * eb); P.push(q[0], q[1]); } tri(F, P, y, function () { return [0, 0]; }, c); }
    disco(7.4, 4.9, .05, lin('#b77a6c')); disco(7.1, 4.6, .06, lin('#cdbfa6')); disco(5.1, 3.5, .068, lin('#b77a6c')); disco(4.85, 3.25, .076, lin('#d8ccb4'));
    // agua
    var ag = new Buf(), id = [], c0 = at(0, 0), aq = lin('#3aa6bf'); id.push(ag.v(c0[0], .5, c0[1], 0, 1, 0, aq)); for (k = 0; k <= 40; k++) { var e = ova(k / 40, -.33), p = at(e[0], e[1]); id.push(ag.v(p[0], .5, p[1], 0, 1, 0, aq)); if (k) ag.i.push(id[0], id[k + 1], id[k]); }
    var am = new T.Mesh(ag.geo(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); am.receiveShadow = true; am.matrixAutoUpdate = false; scene.add(am);
    // chorros: arcos desde el borde hacia el casco
    var NJ = 12, NP = 13, pos = new Float32Array(NJ * NP * 3), jg = new T.BufferGeometry(); jg.setAttribute('position', new T.BufferAttribute(pos, 3)); jg.boundingSphere = new T.Sphere(new T.Vector3(X0, 1, Z0), 6); var jt = new T.Points(jg, new T.PointsMaterial({ color: 0xeefaff, size: .13, map: tex(canvas(32, 32, function (g) { var q = g.createRadialGradient(16, 16, 1, 16, 16, 15); q.addColorStop(0, '#fff'); q.addColorStop(.55, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); })), transparent: true, opacity: .8, depthWrite: false })); scene.add(jt);
    // choques
    function solid(ra, rb, h) { var c = [], s = 0; for (var m = 0; m < 14; m++) { var t = m / 14 * 6.2832; c.push(at(Math.cos(t) * ra, Math.sin(t) * rb)); } c.forEach(function (q, m) { var w = c[(m + 1) % 14]; s += q[0] * w[1] - w[0] * q[1]; }); if (s < 0) c.reverse(); put(c, h); }
    function put(c, h) { var xs = c.map(function (q) { return q[0]; }), zs = c.map(function (q) { return q[1]; }), o = { p: [].concat.apply([], c), x0: Math.min.apply(0, xs), x1: Math.max.apply(0, xs), z0: Math.min.apply(0, zs), z1: Math.max.apply(0, zs), h: h, i: -1 }; W.bgrid.put(o.x0 - 3, o.z0 - 3, o.x1 + 3, o.z1 + 3, o); }
    solid(RA + .05, RB + .05, .62); [-6.1, 6.1].forEach(function (s) { var c = [at(s - .3, -1.1), at(s + .3, -1.1), at(s + .3, 1.1), at(s - .3, 1.1)], a = 0; c.forEach(function (q, m) { var w = c[(m + 1) % 4]; a += q[0] * w[1] - w[0] * q[1]; }); if (a < 0) c.reverse(); put(c, .47); });
    var sh = W.sinHierba; W.sinHierba = function (x, z) { return Math.hypot(x - X0, z - Z0) < 8 || sh(x, z); };

    // --- texturas de trencadís: rejilla deformada de trozos de azulejo con junta clara
    var tx = tex(canvas(1024, 1024, function (g) {
      g.fillStyle = '#eee9dc'; g.fillRect(0, 0, 1024, 1024);
      function mos(t, cel, col) { var nx2 = Math.ceil(t[2] / cel), ny = Math.ceil(t[3] / cel), J = [], x, y; for (y = 0; y <= ny; y++) for (x = 0; x <= nx2; x++) J.push([(x + (x && x < nx2 ? (rr() - .5) * .75 : 0)) * t[2] / nx2, (y + (y && y < ny ? (rr() - .5) * .75 : 0)) * t[3] / ny]); g.save(); g.beginPath(); g.rect(t[0], t[1], t[2], t[3]); g.clip(); g.fillStyle = '#e6e0d2'; g.fillRect(t[0], t[1], t[2], t[3]);
        for (y = 0; y < ny; y++) for (x = 0; x < nx2; x++) { var q = [J[y * (nx2 + 1) + x], J[y * (nx2 + 1) + x + 1], J[(y + 1) * (nx2 + 1) + x + 1], J[(y + 1) * (nx2 + 1) + x]], cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, tr = rr() < .4 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2, 3]]; tr.forEach(function (T3) { var mx = 0, my = 0; T3.forEach(function (n) { mx += q[n][0] / T3.length; my += q[n][1] / T3.length; }); var c = col(mx / t[2], my / t[3]); if (Array.isArray(c)) c = c[Math.floor(rr() * c.length)]; g.fillStyle = c; g.beginPath(); T3.forEach(function (n, a) { var X1 = t[0] + mx + (q[n][0] - mx) * .88, Y1 = t[1] + my + (q[n][1] - my) * .88; if (a) g.lineTo(X1, Y1); else g.moveTo(X1, Y1); }); g.closePath(); g.fill(); if (rr() < .3) { g.fillStyle = 'rgba(255,255,255,.16)'; g.fill(); } }); } g.restore(); }
      var COB = ['#1f4fa3', '#2a62bd', '#183f86'], TUR = ['#2fa5b5', '#4bbcc4', '#23889c'], BLA = ['#fbfaf4', '#f1ede0', '#ffffff'], NAA = ['#ef8a26', '#f59c33', '#de7418'], VER = ['#3f8f45', '#5aa651', '#2f7438'], AMA = ['#f5cf55', '#f8dc7e', '#efc03c'];
      mos(HUL, 17, function (u, v) { var x = Math.abs(u * 2 - 1); if (Math.hypot((x - .8) * 5.4, (v - .3) * 1.35) < .1) return '#1b2430'; if (Math.hypot((x - .8) * 5.4, (v - .3) * 1.35) < .24) return BLA; if (v < .13) return BLA; if (v < .3) return COB; if (v < .52) return Math.abs((u * 14 % 1) - .5) * .36 + .3 > v ? AMA : TUR; if (v < .64) return BLA; return COB; });
      // vela: olas abajo, rama de naranjo en medio y cielo cálido
      var N2 = [[.3, .56], [.44, .43], [.55, .6], [.66, .37], [.78, .52], [.62, .22], [.83, .3], [.9, .66], [.4, .7]], HO = [[.37, .5], [.5, .51], [.6, .48], [.72, .45], [.7, .29], [.86, .42], [.48, .66], [.86, .59], [.57, .33]];
      mos(VEL, 19, function (u, v) { var o = N2.some(function (p) { return Math.hypot(u - p[0], v - p[1]) < .058; }); if (o) return NAA; if (HO.some(function (p, m) { var dx = u - p[0], dy = v - p[1], a = m * 1.1, X2 = dx * Math.cos(a) + dy * Math.sin(a), Y2 = -dx * Math.sin(a) + dy * Math.cos(a); return Math.hypot(X2 / .075, Y2 / .032) < 1; })) return VER; var w = v + Math.sin(u * 15) * .035; if (w > .9) return COB; if (w > .82) return TUR; if (w > .78) return BLA; return v < .2 ? ['#cfe6ea', '#e4f0ee', '#b9dbe2'] : v < .5 ? BLA : ['#fdf0c9', '#fbe6ae', '#fffaf0']; });
      mos(VAS, 15, function (u, v) { var w = v + Math.sin(u * 75) * .16; return v < .12 || v > .9 ? COB : w < .42 ? BLA : w < .6 ? TUR : ['#2a62bd', '#2fa5b5', '#1f4fa3']; });
      mos(PAL, 15, function (u, v) { return Math.floor(v * 16 + u * 2) % 4 === 0 ? NAA : Math.floor(v * 16 + u * 2) % 4 === 2 ? COB : BLA; });
      mos(BAN, 15, function (u, v) { return Math.hypot((u * 4 % 1) - .5, v - .5) < .24 ? NAA : Math.hypot((u * 4 % 1) - .5, v - .5) < .36 ? VER : BLA; });
      mos(CUB, 17, function () { return ['#c98f52', '#b87d42', '#d6a066']; }); mos(NAR, 13, function () { return NAA; });
    })); tx.anisotropy = 8;
    var ge = C.geo(); ge.computeVertexNormals(); var mt = new T.MeshLambertMaterial({ map: tx, side: T.DoubleSide, vertexColors: true, emissive: 0xffe2b0, emissiveMap: tx, emissiveIntensity: 0 }), me = new T.Mesh(ge, mt); me.castShadow = me.receiveShadow = true; me.matrixAutoUpdate = false; scene.add(me);
    W.barca = { x: X0, z: Z0, at: at, tick: function (t, night) { mt.emissiveIntensity = night * .42; for (var j = 0; j < NJ; j++) { var u = (j + .5) / NJ, a = ova(u, -.36), b = [a[0] * .8, a[1] * .52]; for (var m = 0; m < NP; m++) { var f = (m / NP + t * 1.15 + j * .37) % 1, q = at(lerp(a[0], b[0], f), lerp(a[1], b[1], f)), n = (j * NP + m) * 3; pos[n] = q[0]; pos[n + 1] = .52 + 4 * f * (1 - f) * .62; pos[n + 2] = q[1]; } } jg.attributes.position.needsUpdate = true; } };
  })();

  // --- Bar No Bar (Av. Neptú × Carrer Piles): bloque de la esquina con el bajo que parece un bar, según Street View.
  // Ejes desde la esquina: s hacia el interior por Carrer Piles, t hacia el interior por Av. Neptú. Fuera es negativo
  (function () {
    var KX = -303.7, KZ = -358.1, ax = -.823, az = .568, bx = .568, bz = .823, F = chunk(-309, -350, 'flat'), C = new Buf(), I = new Buf(), rr = rng(77), i, k;
    var cr = lin('#efede6'), wt = lin('#fbfaf5'), one = lin('#ffffff'), gy = lin('#9d9fa1'), wh = lin('#f4f4f1'), te = lin('#a8522f'), al = lin('#c3c8cb'), blu = lin('#a9bccd'), bk = lin('#2b2a2a'), wd = lin('#5a3520'), wdL = lin('#8a5a34'), gf = 3.6, fh = 2.79, H = gf + 4 * fh, S1 = 17.85, T1 = 12.4, G = 1.3, SR = 8.6, TR = 8, WHI = [900, 900, 4, 4];
    function at(s, t) { return [KX + ax * s + bx * t, KZ + az * s + bz * t]; }
    function X(M, s0, s1, t0, t1, y0, y1, c, t) { var p = at((s0 + s1) / 2, (t0 + t1) / 2); M.box(p[0], y0, p[1], s1 - s0, y1 - y0, t1 - t0, ax, az, c, t); }
    function q4(M, P, n, uv, c) { var a = P[0], b = P[1], e = P[2], x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], s = (x[1] * y[2] - x[2] * y[1]) * n[0] + (x[2] * y[0] - x[0] * y[2]) * n[1] + (x[0] * y[1] - x[1] * y[0]) * n[2], id = P.map(function (p, m) { return M.v(p[0], p[1], p[2], n[0], n[1], n[2], c || one, uv ? uv[m][0] / 1024 : 0, uv ? 1 - uv[m][1] / 1024 : 0); }); if (s > 0) M.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); else M.i.push(id[0], id[2], id[1], id[0], id[3], id[2]); }
    // cara n (paralela a Neptú, o = t) o p (paralela a la plaza, o = s); g = 1 mira hacia la calle
    function Q(M, f, a0, a1, y0, y1, o, t, c, g) { g = g || 1; var N = f === 'n', l = (N ? g < 0 : g > 0) ? a1 : a0, r = l === a0 ? a1 : a0, p = N ? at(l, o) : at(o, l), q = N ? at(r, o) : at(o, r), u0 = t[0] + .5, u1 = t[0] + t[2] - .5, v0 = t[1] + t[3] - .5, v1 = t[1] + .5; q4(M, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], N ? [-bx * g, 0, -bz * g] : [-ax * g, 0, -az * g], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], c); }
    function lid(M, s0, s1, t0, t1, y, c, up, t) { q4(M, [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].map(function (q) { q = at(q[0], q[1]); return [q[0], y, q[1]]; }), [0, up || 1, 0], t && [[t[0], t[1]], [t[0] + t[2], t[1]], [t[0] + t[2], t[1] + t[3]], [t[0], t[1] + t[3]]], c); }
    function cyl(M, s, t, y, r, h, c, r2, n) { var p = at(s, t), m = new T.Matrix4(); m.setPosition(p[0], y + h / 2, p[1]); M.add(new T.CylinderGeometry(r2 === undefined ? r : r2, r, h, n || 12), m, c); }
    function solid(s0, s1, t0, t1, h) { var c = [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)], a = 0; c.forEach(function (q, m) { var w = c[(m + 1) % 4]; a += q[0] * w[1] - w[0] * q[1]; }); if (a < 0) c.reverse(); var xs = c.map(function (q) { return q[0]; }), zs = c.map(function (q) { return q[1]; }), o = { p: [].concat.apply([], c), x0: Math.min.apply(0, xs), x1: Math.max.apply(0, xs), z0: Math.min.apply(0, zs), z1: Math.max.apply(0, zs), h: h, i: -1 }; W.bgrid.put(o.x0 - 3, o.z0 - 3, o.x1 + 3, o.z1 + 3, o); }
    var SHU = [0, 0, 200, 220], WIN = [210, 0, 100, 140], LAT = [320, 0, 160, 200], DOR = [490, 0, 220, 260], JAM = [720, 0, 60, 260], PAV = [0, 270, 512, 512], FLO = [520, 270, 256, 256], PAP = [784, 0, 236, 236], CRO = [784, 250, 160, 160], TEL = [784, 420, 200, 140], CUA = [520, 536, 256, 180], BOR = [784, 570, 220, 170], BOT = [520, 726, 256, 120], SGN = [0, 790, 256, 96], REL = [270, 790, 90, 220], FLR = [370, 790, 128, 128];

    // --- pisos: la esquina vuela sobre el bajo, con franjas grises en las ventanas
    X(F, G, 11.9, 0, T1, gf, H, cr); X(F, 11.9, 16.4, 1.2, T1, gf, H, cr); X(F, 16.4, S1, 0, T1 + .9, gf, H, cr); X(F, 0, G, 0, 2.4, gf, H, cr); X(F, 0, G, 9.1, T1, gf, H, cr); lid(F, 0, S1, 0, T1, gf, lin('#cfcec8'), -1);
    // antepecho gris de la cubierta, cubierta y casetón
    [[-.42, -.2, -.2, T1], [-.42, S1, -.2, 0], [0, S1, T1 - .2, T1], [S1 - .2, S1, 0, T1]].forEach(function (b, n) { X(F, b[0], b[1], b[2], b[3], n < 2 ? H - .05 : H, n < 2 ? H + 1.05 : H + .7, n < 2 ? gy : cr); }); lid(F, -.42, S1, -.2, 0, H - .06, gy, -1); lid(F, -.42, 0, 0, T1, H - .06, gy, -1); lid(F, -.2, S1, 0, T1, H + .04, lin('#a5705a')); X(F, 8.7, 12, 1, 6, H, H + 2.7, cr); X(F, 8.5, 12.2, .8, 6.2, H + 2.7, H + 2.85, wh);
    function franja(f, a0, a1, o) { X.apply(null, f === 'n' ? [F, a0, a1, o - .03, o + .1, gf + .02, H, gy] : [F, o - .03, o + .1, a0, a1, gf + .02, H, gy]); for (var m = 0; m < 4; m++) { var y = gf + m * fh; Q(C, f, a0 + .02, a1 - .02, y + .95, y + 2.12, o - .045, SHU); if (f === 'n') X(F, a0 - .05, a1 + .05, o - .1, o, y + .88, y + .95, wh); else X(F, o - .1, o, a0 - .05, a1 + .05, y + .88, y + .95, wh); } }
    franja('n', 5.4, 6.7, 0); franja('n', 16.7, 17.6, 0); franja('p', .95, 2.05, 0); franja('p', 9.3, 10.4, 0);
    function baranda(P, y) { for (var m = 1; m < P.length; m++) { var a = P[m - 1], b = P[m], s0 = Math.min(a[0], b[0]), s1 = Math.max(a[0], b[0]), t0 = Math.min(a[1], b[1]), t1 = Math.max(a[1], b[1]), L = Math.max(s1 - s0, t1 - t0), n = Math.round(L / .17), e = function (w, u, v, c) { X(F, s0 - w, s1 + w, t0 - w, t1 + w, u, v, c); }; e(.07, y - .3, y + .12, wh); e(.025, y + .22, y + .26, blu); e(.03, y + 1.02, y + 1.07, blu); for (var j = 0; j <= n; j++) { var s = lerp(s0, s1, j / n), t = lerp(t0, t1, j / n), w = j % 8 ? .011 : .024; X(F, s - w, s + w, t - w, t + w, y + .1, y + 1.04, blu); } } }
    for (k = 0; k < 4; k++) {
      var y = gf + k * fh;
      slabAt(F, [[G, 2.4], [-.32, 2.4], [-.32, 9.1], [G, 9.1]].map(function (p) { return at(p[0], p[1]); }), y); baranda([[0, 2.42], [-.32, 2.42], [-.32, 9.08], [0, 9.08]], y); X(F, -.3, -.24, 5.6, 5.66, y, y + 1.7, blu); X(F, -.3, G, 5.55, 5.72, y + fh - .52, y + fh - .26, wh);
      [[2.7, 4.6], [6.4, 8.6]].forEach(function (d) { Q(C, 'p', d[0], d[1], y + .03, y + 2.12, G - .02, SHU); }); cyl(F, .5, 4, y + fh - .34, .16, .07, lin('#e8dfc8'), .1, 12); cyl(F, .5, 7.4, y + fh - .34, .16, .07, lin('#e8dfc8'), .1, 12);
      slabAt(F, [[11.9, 1.2], [11.9, -.85], [16.4, -.85], [16.4, 1.2]].map(function (p) { return at(p[0], p[1]); }), y); baranda([[11.93, 0], [11.93, -.85], [16.37, -.85], [16.37, 0]], y); Q(C, 'n', 13.4, 15.8, y + .03, y + 2.12, 1.18, SHU);
      [[7.8, 9], [9.55, 10.45], [10.75, 11.55]].forEach(function (d) { Q(C, 'n', d[0], d[1], y + .3, y + 2.2, -.012, [LAT[0], LAT[1], (d[1] - d[0]) / 1.2 * 160, 200]); }); Q(C, 'n', 3.9, 4.4, y + 1.2, y + 1.95, -.03, WIN); X(F, 3.82, 4.48, -.05, 0, y + 1.13, y + 1.2, wh);
      if (k === 0) X(F, .75, 1.2, 2.5, 3.3, y + .9, y + 1.6, lin('#5d6266')); if (k === 1) X(F, 12.2, 12.55, .3, 1.1, y + .3, y + .95, wh);
    }
    // vigas que asoman bajo el vuelo, cables y bajante
    [.6, 2.4, 5.6, 9, 11.6].forEach(function (t) { X(F, .2, G, t - .12, t + .12, gf - .3, gf, wh); }); X(F, -.02, .12, 0, T1, gf - .16, gf, wh);
    function cable(f, a0, a1, o, y) { for (var m = 0; m < 14; m++) { var u = m / 14, v = (m + 1) / 14, yy = y - Math.sin((u + v) / 2 * 3.1416) * .16; for (var j = 0; j < 2; j++) { var p0 = lerp(a0, a1, u), p1 = lerp(a0, a1, v) + .02; if (f === 'n') X(F, p0, p1, o - .03, o, yy + j * .06, yy + j * .06 + .025, bk); else X(F, o - .03, o, p0, p1, yy + j * .06, yy + j * .06 + .025, bk); } } }
    [[.1, 2.3], [2.5, 5.5], [5.7, 8.9], [9.1, 11.5]].forEach(function (c) { cable('p', c[0], c[1], G, gf - .28); }); [[1.3, 4.6], [4.6, 7.6], [7.6, 11.8]].forEach(function (c) { cable('n', c[0], c[1], 0, gf - .1); }); X(F, 5, 5.2, -.13, 0, gf + .15, gf + .5, lin('#c9c6ba')); X(F, 3.05, 3.4, -.13, 0, gf - .02, gf + .1, lin('#c9c6ba'));
    cyl(F, 9.3, -.13, gf + .2, .1, H - gf - .2, lin('#b9b6ac'), .1, 10); X(F, 9.2, 12.6, -.22, -.03, gf + .05, gf + .24, lin('#b9b6ac')); X(F, 12.5, 12.7, -.22, -.03, gf - .5, gf + .24, lin('#b9b6ac'));

    // --- bajo: muros blancos con huecos de verdad en puertas y ventanas
    var c0 = .12, hh = 3.02;
    function papel(f, a0, a1, y0, y1, o, g) { for (var a = a0; a < a1 - .01; a += 1.5) for (var y = y0; y < y1 - .01; y += 1.45) { var u = Math.min(1.5, a1 - a), v = Math.min(1.45, y1 - y); Q(I, f, a, a + u, y, y + v, o, [PAP[0], PAP[1] + 236 * (1 - v / 1.45), 236 * u / 1.5, 236 * v / 1.45], one, g); } }
    function muro(f, a0, a1, y0, y1, solo) { if (f === 'n') X(F, a0, a1, 0, .15, y0, y1, wt); else X(F, G, G + .15, a0, a1, y0, y1, wt); if (!solo) if (y0 < hh) papel(f, Math.max(a0, f === 'n' ? G : 0), Math.min(a1, f === 'n' ? SR : TR), Math.max(c0, y0), Math.min(y1, hh), (f === 'n' ? 0 : G) + .165, -1); }
    function hueco(f, L, a, b, w0, w1) { muro(f, L, a, 0, gf); muro(f, a, b, 0, w0); muro(f, a, b, w1, gf); }
    hueco('p', 0, .65, 1.8, 1.1, 2.35); muro('p', 1.8, 3.5, 0, gf); muro('p', 3.5, 5.1, 2.75, gf); muro('p', 5.1, T1, 0, gf); muro('n', G, 2.4, 0, gf); hueco('n', 3.9, 6.3, 7.5, 1.1, 2.4); muro('n', 2.4, 3.9, 2.75, gf); muro('n', 7.5, S1, 0, gf);
    function reja(f, a0, a1, y0, y1, n, o) { function b(p, q, u, v) { if (f === 'n') X(F, p, q, o - .05, o - .02, u, v, al); else X(F, o - .05, o - .02, p, q, u, v, al); } [y0, (y0 + y1) / 2, y1 - .04].forEach(function (y) { b(a0, a1, y, y + .04); }); for (var m = 0; m <= n; m++) { var a = lerp(a0 + .02, a1 - .02, m / n); b(a - .014, a + .014, y0, y1); } }
    reja('p', .65, 1.8, 1.1, 2.35, 9, G); reja('n', 6.3, 7.5, 1.1, 2.4, 10, 0); Q(C, 'p', 9.7, 10.85, 1.1, 2.35, G - .012, SHU); reja('p', 9.7, 10.85, 1.1, 2.35, 9, G - .02);[[6.1, 6.6], [7.55, 8.05]].forEach(function (v) { X(F, G - .015, G, v[0], v[1], 2.16, 2.4, bk); X(F, G - .03, G, v[0], v[1], 2.26, 2.29, al); });
    Q(C, 'n', 13, 13.9, .35, 2.2, -.012, WIN); Q(C, 'n', 14.6, 16.2, 1.2, 2.3, -.012, SHU); Q(C, 'n', 12.2, 12.7, 2.2, 2.8, -.012, SHU);
    // puertas: jambas de azulejo marrón, montante y hojas abiertas hacia dentro
    [['p', 3.5, 5.1, G], ['n', 2.4, 3.9, 0]].forEach(function (d) {
      var f = d[0], o = d[3]; function B(M, a0, a1, o0, o1, y0, y1, c) { if (f === 'n') X(M, a0, a1, o0, o1, y0, y1, c); else X(M, o0, o1, a0, a1, y0, y1, c); }
      [[d[1], d[1] + .16], [d[2] - .16, d[2]]].forEach(function (j) { B(F, j[0], j[1], o, o + .15, 0, 2.75, lin('#5b4632')); Q(C, f, j[0], j[1], .12, 2.75, o - .012, JAM); }); B(F, d[1] + .16, d[2] - .16, o + .04, o + .1, 2.2, 2.28, wh); B(F, d[1] + .16, d[2] - .16, o + .04, o + .1, 2.68, 2.75, wh); for (var m = 0; m < 3; m++) B(F, d[1] + .16, d[2] - .16, o + .05, o + .08, 2.36 + m * .1, 2.4 + m * .1, al);
      [d[1] + .18, d[2] - .18].forEach(function (a) { var g = f === 'n' ? 'p' : 'n', w = (d[2] - d[1] - .36) / 2; Q(C, g, o + .16, o + .16 + w, .14, 2.2, a, DOR); });
      B(F, d[1] - .15, d[2] + .3, o - .85, o, .02, .15, lin('#8d6f62')); B(F, d[1] - .18, d[2] + .33, o - .88, o - .85, .02, .13, te); B(F, d[1] - .18, d[1] - .15, o - .88, o, .02, .13, te); B(F, d[2] + .3, d[2] + .33, o - .88, o, .02, .13, te);
    });
    // zócalo de barro, portalito con letrero, papelera y pavimento de trozos de mármol
    [[.0, 3.3], [5.45, T1]].forEach(function (r) { X(F, G - .03, G, r[0], r[1], 0, .17, te); }); [[G - .03, 2.2], [4.25, 11.2]].forEach(function (r) { X(F, r[0], r[1], -.03, 0, 0, .17, te); });
    Q(C, 'p', 2.05, 3.25, 2.42, 2.87, G - .05, SGN); X(F, G - .045, G, 2.03, 3.27, 2.4, 2.89, wd);
    cyl(F, 4.75, -.55, .09, .3, .8, lin('#4d555c'), .35, 16); cyl(F, 4.75, -.55, .86, .37, .05, lin('#3f464c'), .37, 16); solid(4.45, 5.05, -.85, -.25, .9);
    for (i = 0; i < 4; i++) for (k = -1; k < 5; k++) { var q0 = -1.5 + i * 3.2, q1 = Math.min(11.2, q0 + 3.2), r0 = k * 3.2 + .8, r1 = r0 + 3.2; if (r1 > 11.9) r1 = 11.9; if (r0 >= 11.9 || q0 > G - .1 && r0 >= 0) continue; if (q0 > G - .1) r1 = Math.min(r1, 0); if (i === 0 || r1 <= .81) lid(C, q0, i === 0 && r0 >= 0 ? Math.min(q1, G) : q1, r0, r1, .085, one, 1, [PAV[0], PAV[1], PAV[2] * Math.min(1, (q1 - q0) / 3.2), PAV[3] * (r1 - r0) / 3.2]); }
    X(F, -1.6, -1.5, -2.45, 11.9, 0, .1, lin('#b9b2a8')); X(F, -1.6, 11.2, -2.5, -2.4, 0, .1, lin('#b9b2a8')); X(F, -1.5, G, 11.75, 11.95, 0, .95, wt); X(F, -1.55, G, 11.72, 11.98, .95, 1.02, wh); solid(-1.5, G, 11.75, 11.95, 1);

    function mosaico(s0, s1, t0, t1, y, T0, L) { for (var a = s0; a < s1 - .01; a += L) for (var b = t0; b < t1 - .01; b += L) { var u = Math.min(L, s1 - a), v = Math.min(L, t1 - b); lid(I, a, a + u, b, b + v, y, one, 1, [T0[0], T0[1], T0[2] * u / L, T0[3] * v / L]); } }
    // --- interior: el salón de la ancianita
    var W0 = G + .15; mosaico(G, SR, 0, TR, c0, FLO, 2.1); lid(I, G, SR, 0, TR, hh, lin('#f2ecdd'), -1, WHI); papel('n', G, SR, c0, hh, TR - .02, 1); papel('p', 0, TR, c0, hh, SR - .02, 1);
    [[G, SR, TR - .05, TR - .02], [G + .16, 2.4, .165, .19], [3.9, SR, .165, .19]].forEach(function (r) { X(I, r[0], r[1], r[2], r[3], c0, .26, wd); }); X(I, SR - .05, SR - .02, 0, TR, c0, .26, wd);
    function tex1(f, a0, a1, y0, y1, o, t, m) { Q(I, f, a0, a1, y0, y1, o, t, one); if (m) { if (f === 'n') X(I, a0 - .05, a1 + .05, o + .003, o + .03, y0 - .05, y1 + .05, m); else X(I, o + .003, o + .03, a0 - .05, a1 + .05, y0 - .05, y1 + .05, m); } }
    // mueble con la tele de tubo, tapete y cuadro bordado frente a la puerta
    X(I, 7.95, 8.55, 2.9, 5.7, c0, .82, wd); X(I, 7.9, 8.55, 2.85, 5.75, .82, .87, wdL); for (i = 0; i < 4; i++) { X(I, 7.93, 7.95, 2.97 + i * .68, 3.56 + i * .68, .2, .76, wdL); X(I, 7.9, 7.93, 3.24 + i * .68, 3.29 + i * .68, .46, .52, lin('#d1a94a')); }
    X(I, 8, 8.5, 3.85, 4.75, .89, 1.55, lin('#3a2a20')); tex1('p', 3.93, 4.55, .97, 1.47, 7.99, TEL); X(I, 7.97, 8, 4.6, 4.7, 1.3, 1.36, al); X(I, 7.97, 8, 4.6, 4.7, 1.15, 1.21, al); lid(I, 7.92, 8.5, 3.7, 4.9, .885, one, 1, CRO); lid(I, 8, 8.5, 3.95, 4.65, 1.565, one, 1, CRO); Q(I, 'p', 3.95, 4.65, 1.36, 1.565, 7.985, [CRO[0], CRO[1], 160, 50]); cyl(I, 8.25, 4.62, 1.56, .07, .18, lin('#c96b86'), .1, 10); for (i = 0; i < 7; i++) cyl(I, 8.25 + Math.cos(i) * .08, 4.62 + Math.sin(i) * .08, 1.74 + i % 3 * .05, .05, .07, lin(['#e0486a', '#f2c84b', '#f3efe6'][i % 3]), .03, 7);
    tex1('p', 3.55, 5.05, 1.9, 2.75, SR - .06, BOR, lin('#b98a3c'));
    // aparador con las botellas de anís (y las fotos de los nietos)
    X(I, 3, 5.9, 7.45, 7.95, c0, .95, wd); X(I, 2.95, 5.95, 7.4, 7.95, .95, 1, wdL); for (i = 0; i < 4; i++) X(I, 3.06 + i * .71, 3.7 + i * .71, 7.43, 7.45, .22, .88, wdL); Q(I, 'n', 3.1, 5, 1, 1.75, 7.75, BOT); tex1('n', 3.1, 5.8, 1.92, 2.8, TR - .06, CUA); cyl(I, 5.5, 7.65, 1, .1, .22, lin('#e9e4d6'), .13, 12); cyl(I, 5.5, 7.65, 1.2, .13, .04, lin('#4c8a4a'), .02, 8);
    // reloj de péndulo, mesa camilla, sillas, sillón y lámpara
    X(I, 1.55, 2.05, 7.55, 7.95, c0, 2.4, wd); tex1('n', 1.6, 2, .3, 2.3, 7.54, REL);
    cyl(I, 4.9, 5.6, c0, .82, .66, lin('#7d2b36'), .7, 24); cyl(I, 4.9, 5.6, .78, .72, .03, lin('#f3ecda'), .72, 24); var M4 = []; for (i = 0; i < 24; i++) M4.push(i / 24 * 6.2832); M4.forEach(function (a, n) { var b = M4[(n + 1) % 24], c = Math.cos(a), d = Math.sin(a), e = Math.cos(b), f = Math.sin(b), Z = function (x, y) { return [CRO[0] + 80 + x * 76, CRO[1] + 80 + y * 76]; }, P = [[0, 0], [c, d], [e, f], [e, f]].map(function (q) { q = at(4.9 + q[0] * .72, 5.6 + q[1] * .72); return [q[0], .815, q[1]]; }); q4(I, P, [0, 1, 0], [Z(0, 0), Z(c, d), Z(e, f), Z(e, f)], one); });
    cyl(I, 4.9, 5.6, .815, .1, .07, lin('#5f86a8'), .19, 14); [['#e08a2a', .07, 0], ['#d9a42e', -.06, .05], ['#c2412f', 0, -.08]].forEach(function (f) { var p = at(4.9 + f[1], 5.6 + f[2]), m = new T.Matrix4(); m.setPosition(p[0], .92, p[1]); I.add(new T.SphereGeometry(.06, 8, 6), m, lin(f[0])); });
    [[4.9, 6.75, 1], [6.05, 5.6, 0]].forEach(function (c) { var s = c[0], t = c[1]; X(I, s - .22, s + .22, t - .22, t + .22, .52, .58, lin('#c9a45a')); [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { X(I, s + a * .19 - .02, s + a * .19 + .02, t + b * .19 - .02, t + b * .19 + .02, c0, .52, wd); }); }); if (c[2]) { X(I, s - .22, s + .22, t + .18, t + .22, .58, 1.1, wd); } else X(I, s + .18, s + .22, t - .22, t + .22, .58, 1.1, wd); solid(s - .22, s + .22, t - .22, t + .22, 1); });
    var so = lin('#8c5b3c'); X(I, 5.6, 6.45, 1.35, 2.25, c0, .5, so); X(I, 5.55, 5.8, 1.3, 2.3, .3, 1.15, so); [1.25, 2.2].forEach(function (t) { X(I, 5.55, 6.45, t, t + .16, c0, .72, so); }); Q(I, 'p', 1.45, 2.15, .75, 1.17, 5.81, CRO, one, -1); lid(I, 5.55, 5.82, 1.45, 2.15, 1.16, one, 1, CRO); solid(5.5, 6.5, 1.2, 2.4, 1);
    cyl(I, 4.9, 4.2, 2.6, .01, .42, bk, .01, 5); cyl(I, 4.9, 4.2, 2.36, .3, .26, lin('#e8c98a'), .1, 16); cyl(I, 4.9, 4.2, 2.33, .16, .05, lin('#fff1c4'), .16, 14); lid(I, 3, 7.4, 2.9, 4.6, c0 + .012, one, 1, [FLR[0], FLR[1], 128, 128]); cyl(I, 8.1, .75, c0, .2, .35, lin('#a8522f'), .26, 14); for (i = 0; i < 9; i++) { var pa = at(8.1 + Math.cos(i * .7) * .14, .75 + Math.sin(i * .7) * .14); I.box(pa[0], .45, pa[1], .05, .7 + i % 3 * .2, .18, Math.cos(i), Math.sin(i), lin(i % 2 ? '#3f7a3c' : '#5a9447')); }
    // choques
    solid(4.2, 5.6, 4.9, 6.3, 1); solid(7.9, SR, 2.85, 5.75, 1.2); solid(2.95, 5.95, 7.4, TR, 1.2); solid(1.5, 2.1, 7.5, TR, 2.4); solid(SR, S1, 0, T1, H); solid(G, SR, TR, T1, H); solid(7.8, 8.4, .4, 1.1, 1);
    solid(G, G + .15, 0, 3.6, gf); solid(G, G + .15, 5, TR, gf); solid(G, 2.5, 0, .15, gf); solid(3.8, SR, 0, .15, gf); [3.68, 4.92].forEach(function (t) { solid(G + .15, G + .8, t - .02, t + .02, 2.2); }); [2.58, 3.72].forEach(function (s) { solid(s - .02, s + .02, .15, .75, 2.2); });

    function loc(x, z) { var u = x - KX, v = z - KZ; return [u * ax + v * az, u * bx + v * bz]; }
    W.nobar = { x: at(-2, 4.3)[0], z: at(-2, 4.3)[1], at: at, loc: loc, ho: at(6.9, 4.3), hh: Math.atan2(-ax, -az), en: false };
    // salidas: de cada puerta a la calle
    W.nobar.pu = [{ d: at(G - .2, 4.3), f: at(-4.3, 4.3) }, { d: at(3.15, -.2), f: at(3.15, -3) }];
    W.nobar.dentro = function (x, z) { var p = loc(x, z); return p[0] > G && p[0] < SR && p[1] > 0 && p[1] < TR; };
    var cH = W.camHit; W.camHit = function (x, z, y, py) { var p = loc(x, z), s = p[0], t = p[1]; if (s < -7 || s > 19 || t < -7 || t > 14) return cH(x, z, y, py); var d = s > G + .2 && s < SR - .1 && t > .2 && t < TR - .1; if (W.nobar.en) return !d || y > 2.85; return d || s > -.45 && s < S1 && t > -.1 && t < T1 && y > 3.2 && y < H + 1 || cH(x, z, y, py); };
    var sh = W.sinHierba; W.sinHierba = function (x, z) { var p = loc(x, z); return p[0] > -2 && p[0] < 18 && p[1] > -3 && p[1] < 13 && (p[0] < G + .3 || p[1] < .3) || sh(x, z); };

    var tx = tex(canvas(1024, 1024, function (g) {
      g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024); var x, y, n; function clip(t, f) { g.save(); g.beginPath(); g.rect(t[0], t[1], t[2], t[3]); g.clip(); g.translate(t[0], t[1]); f(t[2], t[3]); g.restore(); }
      clip(SHU, function (w, h) { g.fillStyle = '#eeeeea'; g.fillRect(0, 0, w, h); for (y = 4; y < h; y += 8) { g.fillStyle = 'rgba(90,95,100,.32)'; g.fillRect(6, y, w - 12, 2); } g.strokeStyle = '#fafaf8'; g.lineWidth = 9; g.strokeRect(2, 2, w - 4, h - 4); });
      clip(WIN, function (w, h) { g.fillStyle = '#f7f7f5'; g.fillRect(0, 0, w, h); var q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#5f7f9f'); q.addColorStop(1, '#2d3c4a'); g.fillStyle = q; g.fillRect(14, 14, w - 28, h - 28); });
      clip(LAT, function (w, h) { g.fillStyle = '#d5d5d0'; g.fillRect(0, 0, w, h); for (y = 0; y < 14; y++) for (x = 0; x < 10; x++) { g.save(); g.translate(x * 16 + 8, y * 14.3 + 7); g.fillStyle = '#4a4b4a'; for (n = 0; n < 4; n++) { g.rotate(1.5708); g.beginPath(); g.ellipse(2.7, 2.7, 4.3, 2.1, .785, 0, 7); g.fill(); } g.restore(); } });
      clip(DOR, function (w, h) { g.fillStyle = '#e6e8e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2f33'; for (x = 0; x < 6; x++) g.fillRect(20 + x * 32, 14, 17, h - 74); g.strokeStyle = '#b7bcbe'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#26282a'; g.fillRect(w - 16, h * .5, 9, 22); });
      clip(JAM, function (w, h) { for (y = 0; y < 9; y++) for (x = 0; x < 2; x++) { g.fillStyle = ['#5a3d26', '#6d4a2c', '#4a3524'][Math.floor(rr() * 3)]; g.fillRect(x * 30, y * 29, 29, 28); g.strokeStyle = '#a07c4a'; g.lineWidth = 2; g.beginPath(); g.arc(x * 30 + (y % 2 ? 0 : 30), y * 29 + 14, 13, 0, 7); g.stroke(); } });
      clip(PAV, function (w, h) { // trozos de mármol: celdas de Voronoi que casan por los bordes
        g.fillStyle = '#cbbfb2'; g.fillRect(0, 0, w, h); var N = 15, c = w / N, S = [], co = ['#8d7a66', '#a89880', '#75624f', '#b8ab9a', '#9a9a98', '#6e5c4e', '#c4b8a6', '#83796f', '#3a3f4a', '#ab8f72', '#5d5349']; for (y = 0; y < N; y++) for (x = 0; x < N; x++) S.push([(x + .1 + rr() * .8) * c, (y + .1 + rr() * .8) * c, co[Math.floor(rr() * co.length)], .8 + rr() * .6]);
        for (y = 0; y < N; y++) for (x = 0; x < N; x++) { var s = S[y * N + x], P = [[-60, -60], [60, -60], [60, 60], [-60, 60]]; for (var j = -2; j < 3; j++) for (var i = -2; i < 3; i++) { if (!i && !j) continue; var X1 = x + i, Y1 = y + j, o = S[(Y1 + N) % N * N + (X1 + N) % N], dx = o[0] + (X1 < 0 ? -w : X1 >= N ? w : 0) - s[0], dy = o[1] + (Y1 < 0 ? -h : Y1 >= N ? h : 0) - s[1], l = Math.hypot(dx, dy), m = l / 2 - 1.7, R = []; dx /= l; dy /= l; P.forEach(function (a, e) { var b = P[(e + 1) % P.length], da = a[0] * dx + a[1] * dy - m, db = b[0] * dx + b[1] * dy - m; if (da <= 0) R.push(a); if (da * db < 0) { var t = da / (da - db); R.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); P = R; } if (P.length < 3) continue; [-w, 0, w].forEach(function (ox) { [-h, 0, h].forEach(function (oy) { g.fillStyle = s[2]; g.beginPath(); P.forEach(function (a) { g.lineTo(s[0] + a[0] + ox, s[1] + a[1] + oy); }); g.fill(); }); }); }
      });
      clip(FLO, function (w, h) { for (y = 0; y < 8; y++) for (x = 0; x < 8; x++) { g.save(); g.translate(x * 32 + 16, y * 32 + 16); g.fillStyle = '#e4d6ba'; g.fillRect(-16, -16, 32, 32); g.fillStyle = '#9c3f34'; for (n = 0; n < 4; n++) { g.rotate(1.5708); g.beginPath(); g.moveTo(16, 16); g.arc(16, 16, 11, 3.1416, 4.7124); g.fill(); } g.fillStyle = '#4d6b7d'; g.rotate(.785); g.fillRect(-6, -6, 12, 12); g.restore(); g.fillStyle = 'rgba(60,40,30,.25)'; g.fillRect(x * 32, y * 32, 32, 1); g.fillRect(x * 32, y * 32, 1, 32); } });
      clip(PAP, function (w, h) { g.fillStyle = '#ead9b6'; g.fillRect(0, 0, w, h); for (x = 0; x < 12; x++) { g.fillStyle = 'rgba(190,140,90,.2)'; g.fillRect(x * 20, 0, 9, h); for (y = 0; y < 10; y++) { var a = x * 20 + 14, b = y * 24 + (x % 2 ? 12 : 0); g.fillStyle = '#b8574f'; g.beginPath(); g.arc(a, b, 3.2, 0, 7); g.fill(); g.fillStyle = '#6f8a55'; g.fillRect(a - 1, b + 3, 2, 6); g.fillRect(a - 4, b + 6, 8, 2); } } });
      clip(CRO, function (w, h) { g.fillStyle = '#8a4a4a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f8f3e6'; g.fillRect(4, 4, w - 8, h - 8); g.fillStyle = 'rgba(125,60,66,.55)'; for (n = 1; n < 7; n++) for (x = 0; x < n * 7; x++) { var a = x / (n * 7) * 6.2832; g.beginPath(); g.arc(80 + Math.cos(a) * n * 11, 80 + Math.sin(a) * n * 11, 2.6, 0, 7); g.fill(); } });
      clip(TEL, function (w, h) { g.fillStyle = '#7fb4d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9b36a'; g.fillRect(0, 84, w, h); g.fillStyle = '#e9e1d0'; g.fillRect(20, 40, 60, 52); g.fillStyle = '#a84a35'; g.fillRect(14, 32, 72, 12); g.fillStyle = '#d43a5a'; g.fillRect(120, 58, 22, 50); g.fillStyle = '#e8b48f'; g.beginPath(); g.arc(131, 48, 11, 0, 7); g.fill(); g.fillStyle = '#26303c'; g.fillRect(154, 54, 22, 54); g.beginPath(); g.arc(165, 44, 11, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '900 15px Arial,sans-serif'; g.fillText('CAPÍTULO 3.412', 34, 130); g.fillStyle = 'rgba(255,255,255,.12)'; for (y = 0; y < h; y += 4) g.fillRect(0, y, w, 1); });
      clip(CUA, function (w, h) { g.drawImage(g.canvas, PAP[0], PAP[1], 236, 166, 0, 0, w, h); [[6, 20, 70, 90], [88, 8, 60, 76], [92, 96, 90, 70], [190, 24, 60, 80], [16, 122, 60, 48]].forEach(function (r, m) { g.fillStyle = m % 2 ? '#c8a04a' : '#4a2c1a'; g.fillRect(r[0] - 5, r[1] - 5, r[2] + 10, r[3] + 10); g.fillStyle = m % 2 ? '#cdbf9f' : '#b9c6c4'; g.fillRect(r[0], r[1], r[2], r[3]); for (n = 0; n < 1 + m % 3; n++) { var cx = r[0] + r[2] * (n + 1) / (2 + m % 3), cy = r[1] + r[3] * .45; g.fillStyle = ['#4b3a55', '#35506a', '#7a3030'][n]; g.beginPath(); g.ellipse(cx, r[1] + r[3], 14, r[3] * .42, 0, 0, 7); g.fill(); g.fillStyle = '#e0b08c'; g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill(); g.fillStyle = '#4a3323'; g.beginPath(); g.arc(cx, cy - 3, 8, 3.1, 6.3); g.fill(); } }); });
      clip(BOR, function (w, h) { g.fillStyle = '#f7f0dd'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c23a4a'; g.lineWidth = 3; g.setLineDash([5, 4]); g.strokeRect(10, 10, w - 20, h - 20); g.setLineDash([]); g.textAlign = 'center'; g.fillStyle = '#28527a'; g.font = '700 25px Georgia,serif'; g.fillText('HOGAR', w / 2, 48); g.fillText('DULCE HOGAR', w / 2, 78); g.fillStyle = '#b3263a'; g.font = 'italic 700 21px Georgia,serif'; g.fillText('(que no es un bar)', w / 2, 112); for (n = 0; n < 9; n++) { g.fillStyle = n % 2 ? '#d9506a' : '#e6a93a'; g.beginPath(); g.arc(30 + n * 20, 140, 5.5, 0, 7); g.fill(); g.fillStyle = '#5b8a4a'; g.fillRect(29 + n * 20, 145, 2, 8); } });
      clip(BOT, function (w, h) { g.fillStyle = '#4a2c1a'; g.fillRect(0, 0, w, h); for (x = 0; x < 11; x++) { var c = ['#dfe9ea', '#8a4a1c', '#dfe9ea', '#2e5a3a'][Math.floor(rr() * 4)], X1 = 8 + x * 22.5; g.fillStyle = c; g.fillRect(X1, 48, 15, 68); g.fillRect(X1 + 5, 24, 5, 26); g.fillStyle = '#c33'; g.fillRect(X1 + 4, 20, 7, 6); g.fillStyle = '#fff3d6'; g.fillRect(X1 + 1.5, 72, 12, 24); g.fillStyle = '#b3263a'; g.fillRect(X1 + 3, 80, 9, 4); } });
      clip(SGN, function (w, h) { g.fillStyle = '#f3e7c8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a3a1c'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#7a2a1c'; g.font = '400 42px Shrikhand,Georgia,serif'; g.fillText('Bar No Bar', w / 2, h / 2 + 2); });
      clip(REL, function (w, h) { g.fillStyle = '#6b3f22'; g.fillRect(0, 0, w, h); g.fillStyle = '#f5ecd4'; g.beginPath(); g.arc(45, 48, 34, 0, 7); g.fill(); g.strokeStyle = '#c8a04a'; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#222'; g.lineWidth = 3; g.beginPath(); g.moveTo(45, 24); g.lineTo(45, 48); g.lineTo(60, 56); g.stroke(); g.fillStyle = '#2e1a0e'; g.fillRect(18, 96, 54, 112); g.fillStyle = '#d8b04a'; g.fillRect(43, 96, 4, 74); g.beginPath(); g.arc(45, 176, 14, 0, 7); g.fill(); });
      clip(FLR, function (w, h) { g.fillStyle = '#6d2430'; g.fillRect(0, 0, w, h); [['#d9b56a', 6, 4], ['#28405e', 14, 7], ['#d9b56a', 26, 3]].forEach(function (r) { g.strokeStyle = r[0]; g.lineWidth = r[2]; g.strokeRect(r[1], r[1], w - r[1] * 2, h - r[1] * 2); }); g.fillStyle = '#d9b56a'; g.beginPath(); g.ellipse(64, 64, 26, 18, 0, 0, 7); g.fill(); g.fillStyle = '#28405e'; g.beginPath(); g.ellipse(64, 64, 18, 11, 0, 0, 7); g.fill(); });
    })); tx.anisotropy = 8;
    for (i = 0; i < I.p.length / 3; i++) { var ny = I.n[i * 3 + 1], q = ny > .5 ? 1 : ny < -.5 ? .84 : .8 + .14 * Math.abs(I.n[i * 3] * bx + I.n[i * 3 + 2] * bz); I.c[i * 3] *= q; I.c[i * 3 + 1] *= q; I.c[i * 3 + 2] *= q; }
    [[C, new T.MeshLambertMaterial({ map: tx, vertexColors: true, side: T.DoubleSide })], [I, new T.MeshBasicMaterial({ map: tx, vertexColors: true, side: T.DoubleSide, color: 0xf4dfc0 })]].forEach(function (m, n) { var e = new T.Mesh(m[0].geo(), m[1]); e.matrixAutoUpdate = false; e.receiveShadow = !n; scene.add(e); });
  })();

  // --- El 24 horas (Passeig Marítim): extremo de la casa baja del paseo, según las fotos del local.
  // Ejes desde la esquina: s a lo largo de la fachada, t hacia el interior; el paseo y el mar quedan en t negativo
  (function () {
    var KX = -45.7, KZ = -165.1, ax = .533, az = .846, bx = -.846, bz = .533, F = chunk(-45, -160, 'flat'), C = new Buf(), I = new Buf(), E = new Buf(), rr = rng(24), i, k;
    var wt = lin('#fbfaf6'), one = lin('#ffffff'), bk = lin('#2a2b2e'), gr = lin('#45484d'), wd = lin('#5c3a24'), wdL = lin('#8f5f3a'), blu = lin('#22386f'), al = lin('#c9ced1'), ye = lin('#f0c62e'), H = 3.5, S1 = 8.1, T1 = 8.3, c0 = .1, hh = 3.1, WHI = [900, 900, 4, 4];
    function at(s, t) { return [KX + ax * s + bx * t, KZ + az * s + bz * t]; }
    function X(M, s0, s1, t0, t1, y0, y1, c, t) { var p = at((s0 + s1) / 2, (t0 + t1) / 2); M.box(p[0], y0, p[1], s1 - s0, y1 - y0, t1 - t0, ax, az, c, t); }
    function q4(M, P, n, uv, c) { var a = P[0], b = P[1], e = P[2], x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], s = (x[1] * y[2] - x[2] * y[1]) * n[0] + (x[2] * y[0] - x[0] * y[2]) * n[1] + (x[0] * y[1] - x[1] * y[0]) * n[2], id = P.map(function (p, m) { return M.v(p[0], p[1], p[2], n[0], n[1], n[2], c || one, uv ? uv[m][0] / 1024 : 0, uv ? 1 - uv[m][1] / 1024 : 0); }); if (s > 0) M.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); else M.i.push(id[0], id[2], id[1], id[0], id[3], id[2]); }
    // cara n (paralela a Neptú, o = t) o p (paralela a la plaza, o = s); g = 1 mira hacia la calle
    function Q(M, f, a0, a1, y0, y1, o, t, c, g) { g = g || 1; var N = f === 'n', l = (N ? g > 0 : g < 0) ? a1 : a0, r = l === a0 ? a1 : a0, p = N ? at(l, o) : at(o, l), q = N ? at(r, o) : at(o, r), u0 = t[0] + .5, u1 = t[0] + t[2] - .5, v0 = t[1] + t[3] - .5, v1 = t[1] + .5; q4(M, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], N ? [-bx * g, 0, -bz * g] : [-ax * g, 0, -az * g], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], c); }
    function lid(M, s0, s1, t0, t1, y, c, up, t) { q4(M, [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].map(function (q) { q = at(q[0], q[1]); return [q[0], y, q[1]]; }), [0, up || 1, 0], t && [[t[0], t[1]], [t[0] + t[2], t[1]], [t[0] + t[2], t[1] + t[3]], [t[0], t[1] + t[3]]], c); }
    function cyl(M, s, t, y, r, h, c, r2, n) { var p = at(s, t), m = new T.Matrix4(); m.setPosition(p[0], y + h / 2, p[1]); M.add(new T.CylinderGeometry(r2 === undefined ? r : r2, r, h, n || 12), m, c); }
    function solid(s0, s1, t0, t1, h) { var c = [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)], a = 0; c.forEach(function (q, m) { var w = c[(m + 1) % 4]; a += q[0] * w[1] - w[0] * q[1]; }); if (a < 0) c.reverse(); var xs = c.map(function (q) { return q[0]; }), zs = c.map(function (q) { return q[1]; }), o = { p: [].concat.apply([], c), x0: Math.min.apply(0, xs), x1: Math.max.apply(0, xs), z0: Math.min.apply(0, zs), z1: Math.max.apply(0, zs), h: h, i: -1 }; W.bgrid.put(o.x0 - 3, o.z0 - 3, o.x1 + 3, o.z1 + 3, o); }
    var SGN = [0, 0, 560, 104], NEO = [570, 0, 256, 100], CER = [840, 0, 120, 120], TER = [0, 120, 256, 256], FLO = [270, 120, 256, 256], BOT = [540, 130, 400, 150], CAR = [540, 290, 160, 200], MAC = [710, 290, 110, 200], TEL = [830, 290, 180, 110], NUN = [0, 390, 400, 80], REL = [0, 480, 420, 110], VIT = [430, 500, 200, 130];

    // --- obra: caja blanca, antepecho y muro lateral
    function bajo(s0, s1, y0, y1) { X(F, s0, s1, 0, .16, y0, y1, wt); if (y0 < hh) Q(I, 'n', Math.max(.16, s0), Math.min(7.95, s1), Math.max(c0, y0), Math.min(hh, y1), .17, WHI, lin('#e9ddc6'), -1); }
    bajo(0, 1.95, 0, H); bajo(1.95, 2.65, 0, .85); bajo(1.95, 2.65, 2.4, H); bajo(2.65, 2.8, 0, H); bajo(2.8, 4.6, 2.5, H); bajo(4.6, 4.8, 0, H); bajo(4.8, 6.1, 0, 1); bajo(4.8, 6.1, 2.4, H); bajo(6.1, S1, 0, H);
    X(F, S1, 8.62, .05, T1 - .3, 0, H + .1, wt); solid(S1, 8.62, 0, T1, H); X(F, 0, .16, 0, T1, 0, H, wt); X(F, 7.95, S1, 0, T1, 0, H, wt); X(F, 0, S1, T1 - .16, T1, 0, H, wt); lid(F, 0, S1, 0, T1, H + .01, lin('#c9b8a4')); [[-.06, S1, -.06, .12], [-.06, .12, 0, T1], [S1 - .12, S1, 0, T1], [0, S1, T1 - .12, T1]].forEach(function (b) { X(F, b[0], b[1], b[2], b[3], H, H + .42, wt); });
    X(F, 5.6, 6.8, 3.4, 4.6, H, H + 1, al); cyl(F, 2, 6, H, .16, 1.2, al);
    // medios arcos encalados a los lados de la fachada
    [[7.85, -1], [.1, 1]].forEach(function (a) { var N = 14, w = function (y) { var u = y / 3.05; return .22 + 1.1 * (1 - Math.sqrt(Math.max(0, 1 - u * u))); }; for (var j = 0; j < N; j++) { var y0 = j / N * 3.05, y1 = (j + 1) / N * 3.05, e0 = a[0] + a[1] * w(y0), e1 = a[0] + a[1] * w(y1), P = [at(a[0], -.4), at(e0, -.4), at(e1, -.4)], R0 = at(e0, 0), R1 = at(e1, 0); q4(F, [[P[0][0], y0, P[0][1]], [P[1][0], y0, P[1][1]], [P[2][0], y1, P[2][1]], [P[0][0], y1, P[0][1]]], [-bx, 0, -bz], null, wt); q4(C, [[P[1][0], y0, P[1][1]], [R0[0], y0, R0[1]], [R1[0], y1, R1[1]], [P[2][0], y1, P[2][1]]], [ax * a[1], -.4, az * a[1]], [[902, 902], [902, 902], [902, 902], [902, 902]], lin('#e6e4dd')); } X(F, a[0] - .02, a[0] + .02, -.4, 0, 0, 3.05, wt); });
    // zócalo, marcos, cristales de la puerta corredera y mosaico de cerámica
    X(F, 0, 2.75, -.02, 0, 0, .22, lin('#9a5a3e')); X(F, 4.65, S1, -.02, 0, 0, .22, lin('#9a5a3e'));
    function marco(s0, s1, y0, y1) { X(F, s0, s0 + .05, -.02, .1, y0, y1, one); X(F, s1 - .05, s1, -.02, .1, y0, y1, one); X(F, s0, s1, -.02, .1, y1 - .05, y1, one); if (y0 > .3) X(F, s0 - .04, s1 + .04, -.08, .1, y0 - .05, y0, one); } marco(1.95, 2.65, .85, 2.4); marco(4.8, 6.1, 1, 2.4); marco(2.8, 4.6, 0, 2.5); X(F, 5.43, 5.47, .02, .06, 1, 2.35, one);
    Q(C, 'n', .85, 1.6, 1.85, 2.6, -.02, CER);
    cyl(F, 2.3, .1, .86, .13, .2, lin('#2b2622'), .2, 14); cyl(F, 2.3, .1, 1.06, .2, .16, lin('#c9a24a'), .11, 14);
    // letrero sobre la azotea, con su marco azul, y neón de abierto
    X(F, 1.2, 6.9, -.05, .02, H + .3, H + 1.5, blu); Q(E, 'n', 1.27, 6.83, H + .37, H + 1.43, -.065, SGN); Q(E, 'n', 6.83, 1.27, H + .37, H + 1.43, .035, [900, 900, 4, 4], one, -1); [1.6, 4, 6.5].forEach(function (s) { X(F, s - .03, s + .03, .02, .5, H + .3, H + .36, al); X(F, s - .03, s + .03, .44, .5, H, H + .36, al); });
    X(F, 2.95, 4.45, .02, .05, 2.02, 2.46, bk); Q(E, 'n', 2.98, 4.42, 2.04, 2.44, .015, NEO);
    // toldo de rayas verdes y crema con faldón ondulado, y postes blancos
    var ve = lin('#8fb394'), cre = lin('#f3efc4'), n = 28, L = 8.7, U = [[902, 902], [902, 902], [902, 902], [902, 902]];
    for (i = 0; i < n; i++) { var a = -.3 + i * L / n, b = a + L / n, c = i % 2 ? ve : cre, A0 = at(a, -.02), A1 = at(b, -.02), B0 = at(a, -3.5), B1 = at(b, -3.5); q4(C, [[A0[0], 3.32, A0[1]], [A1[0], 3.32, A1[1]], [B1[0], 2.72, B1[1]], [B0[0], 2.72, B0[1]]], [0, 1, 0], U, c); for (k = 0; k < 3; k++) { var u0 = k / 3, u1 = (k + 1) / 3, Z = function (u) { return 2.42 - Math.sin(u * 3.1416) * .1; }, G0 = at(lerp(a, b, u0), -3.5), G1 = at(lerp(a, b, u1), -3.5); q4(C, [[G0[0], Z(u0), G0[1]], [G1[0], Z(u1), G1[1]], [G1[0], 2.73, G1[1]], [G0[0], 2.73, G0[1]]], [-bx, 0, -bz], U, c); } }
    X(F, -.3, 8.4, -3.46, -3.4, 2.62, 2.7, one); [.05, 5.3, 8.1].forEach(function (s) { X(F, s - .045, s + .045, -3.42, -3.33, 0, 2.66, one); solid(s - .06, s + .06, -3.44, -3.31, 2.6); }); for (i = 0; i < 6; i++) { var h0 = at(i * 1.62, -.05), h1 = at(i * 1.62, -3.42); q4(C, [[h0[0], 3.24, h0[1]], [h0[0], 3.3, h0[1]], [h1[0], 2.7, h1[1]], [h1[0], 2.64, h1[1]]], [ax, 0, az], U, one); }
    // tarima de baldosa rojiza
    for (i = 0; i < 4; i++) for (k = 0; k < 2; k++) lid(C, -.3 + i * 2.15, -.3 + (i + 1) * 2.15, -3.5 + k * 1.75, -1.75 + k * 1.75, .085, one, 1, TER); X(F, -.38, 8.4, -3.6, -3.5, 0, .1, lin('#e9e4da')); X(F, -.38, -.3, -3.5, 0, 0, .1, lin('#e9e4da'));
    // mesas y sillas negras de terraza
    function silla(s, t, r) { function B(x0, x1, z0, z1, y0, y1, c) { if (r === 0) X(F, s + x0, s + x1, t + z0, t + z1, y0, y1, c); else if (r === 1) X(F, s - x1, s - x0, t - z1, t - z0, y0, y1, c); else if (r === 2) X(F, s + z0, s + z1, t + x0, t + x1, y0, y1, c); else X(F, s - z1, s - z0, t - x1, t - x0, y0, y1, c); } B(-.22, .22, -.22, .22, .5, .54, gr); B(-.22, .22, .19, .23, .54, .98, gr); [-1, 1].forEach(function (a) { B(a * .22 - .02, a * .22 + .02, -.2, .2, .72, .75, bk); [-1, 1].forEach(function (b) { B(a * .21 - .02, a * .21 + .02, b * .2 - .02, b * .2 + .02, .08, b < 0 ? .74 : .52, bk); }); }); }
    function mesa(s, t, m) { X(F, s - .36, s + .36, t - .36, t + .36, .8, .84, bk); [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { X(F, s + a * .32 - .02, s + a * .32 + .02, t + b * .32 - .02, t + b * .32 + .02, .08, .8, bk); }); }); if (m & 1) silla(s, t + .72, 0); if (m & 2) silla(s, t - .72, 1); if (m & 4) silla(s + .72, t, 2); if (m & 8) silla(s - .72, t, 3); cyl(F, s - .1, t + .08, .84, .035, .15, ye, .042, 10); cyl(F, s - .1, t + .08, .99, .042, .03, one, .042, 10); if (m & 16) { cyl(F, s + .15, t - .1, .84, .045, .16, lin('#c8433a'), .055, 10); X(F, s, s + .2, t + .18, t + .3, .84, .87, one); } solid(s - .38, s + .38, t - .38, t + .38, .9); }
    mesa(1.3, -2.1, 12); mesa(6.7, -1.7, 29); mesa(6.6, -8.9, 12); mesa(3.4, -9.1, 28); mesa(.2, -8.9, 12);

    // --- interior: barra, botellero, vitrina, tragaperras y relojes
    for (i = 0; i < 4; i++) for (k = 0; k < 4; k++) lid(I, .16 + i * 1.9475, .16 + (i + 1) * 1.9475, .02 + k * 2.03, .02 + (k + 1) * 2.03, c0, one, 1, FLO); lid(I, .16, 7.95, .16, T1 - .16, hh, lin('#f4eee0'), -1, WHI);
    var pa = lin('#ecdfc4'); Q(I, 'n', .16, 7.95, c0, hh, 8.12, WHI, pa); Q(I, 'p', .16, 8.12, c0, hh, 7.94, WHI, pa); Q(I, 'p', .16, 8.12, c0, hh, .17, WHI, pa, -1); X(I, 7.9, 7.94, .16, 8.12, c0, 1.15, wdL); X(I, .16, .2, .16, 8.12, c0, 1.15, wdL); X(I, .16, 7.94, 8.08, 8.12, c0, 1.15, wdL);
    X(I, 1.2, 7.2, 4.4, 4.95, c0, 1.12, wd); X(I, 1.1, 7.3, 4.3, 5.02, 1.12, 1.18, lin('#c98f55')); for (i = 0; i < 8; i++) X(I, 1.3 + i * .74, 1.92 + i * .74, 4.375, 4.4, .28, 1.02, wdL); X(I, 1.2, 7.2, 4.22, 4.27, .3, .34, lin('#caa85a')); X(I, 6.75, 7.3, 5.02, 8.1, 1.12, 1.18, lin('#c98f55'));
    [2, 3.1, 4.6, 5.7].forEach(function (s) { cyl(I, s, 3.85, c0, .17, .04, al, .17, 14); cyl(I, s, 3.85, .14, .03, .66, al, .03, 8); cyl(I, s, 3.85, .8, .19, .08, lin('#8c2f2a'), .19, 16); solid(s - .15, s + .15, 3.7, 4, .9); });
    // grifo, cañas y copas de balón sobre la barra
    X(I, 4.95, 5.4, 4.62, 4.78, 1.18, 1.62, al); [5.05, 5.3].forEach(function (s) { X(I, s - .02, s + .02, 4.52, 4.62, 1.46, 1.5, al); X(I, s - .025, s + .025, 4.56, 4.6, 1.52, 1.72, bk); }); [[2.2, '#f0c62e'], [2.45, '#f0c62e'], [5.85, '#c8433a'], [6.15, '#7fc4d8']].forEach(function (g, j) { cyl(I, g[0], 4.55, 1.18, j < 2 ? .035 : .02, j < 2 ? .15 : .1, lin(j < 2 ? g[1] : '#e8eef0'), j < 2 ? .042 : .02, 10); if (j < 2) cyl(I, g[0], 4.55, 1.33, .042, .035, one, .042, 10); else cyl(I, g[0], 4.55, 1.27, .05, .11, lin(g[1]), .065, 12); });
    Q(I, 'n', 1.6, 6.4, 1.2, 2.35, 8.02, BOT); X(I, 1.5, 6.5, 7.75, 8.1, .9, .97, wdL); X(I, 1.5, 6.5, 7.75, 8.1, c0, .9, wd); Q(E, 'n', 2.1, 5.9, 2.42, 3, 8, NUN);
    Q(I, 'p', 3.6, 7.6, 1.75, 2.75, 7.92, REL); Q(I, 'p', 1.9, 3.1, 1.3, 2.8, 7.92, CAR); // relojes y pizarra
    X(I, .17, .75, 1.6, 2.5, c0, 1.95, lin('#7a1f2b')); Q(E, 'p', 1.63, 2.47, .5, 1.9, .765, MAC, one, -1); solid(.16, .8, 1.55, 2.55, 2); X(I, .17, .3, 4.6, 6.2, 2.05, 2.95, bk); Q(E, 'p', 4.66, 6.14, 2.11, 2.89, .315, TEL, one, -1);
    // vitrina curva de tapas junto a la puerta, como la de las fotos
    X(I, 5, 6.3, .75, 1.35, c0, .75, blu); X(I, 4.985, 5, .75, 1.35, .3, .6, ye); X(I, 5, 6.3, .75, 1.35, .75, .8, al); Q(I, 'p', .78, 1.32, .8, 1.35, 5.02, VIT); Q(I, 'n', 5.02, 6.28, .8, 1.35, .78, VIT); X(I, 5, 6.3, .7, 1.4, 1.35, 1.4, blu); solid(4.95, 6.35, .65, 1.45, 1.5);
    [[2.4, 2.6], [5.6, 2.6], [4, 6.4]].forEach(function (q) { cyl(I, q[0], q[1], 2.6, .008, .5, bk, .008, 5); cyl(I, q[0], q[1], 2.42, .2, .2, lin('#d9a441'), .06, 14); cyl(E, q[0], q[1], 2.4, .1, .04, lin('#fff3cf'), .1, 12); });

    // --- choques
    solid(0, 2.85, 0, .16, H); solid(4.55, S1, 0, .16, H); solid(0, .16, 0, T1, H); solid(7.95, S1, 0, T1, H); solid(0, S1, T1 - .16, T1, H); solid(1.1, 7.3, 4.35, 5, 1.2); solid(6.75, 7.95, 5, 5.1, 1.2); solid(.16, 1.15, 4.9, 5, 1.2); solid(7.5, 7.9, -.4, 0, H); solid(.05, .4, -.4, 0, H);

    var mE = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
    function loc(x, z) { var u = x - KX, v = z - KZ; return [u * ax + v * az, u * bx + v * bz]; }
    W.h24 = { x: at(4, -4.4)[0], z: at(4, -4.4)[1], at: at, loc: loc, sa: at(3.7, 5.65), hs: Math.atan2(-bx, -bz), en: false, dentro: function (x, z) { var p = loc(x, z); return p[0] > .1 && p[0] < 8 && p[1] > .05 && p[1] < 8.2; }, tick: function (t, night) { mE.color.setScalar(night > .4 ? 1.02 + .06 * Math.sin(t * 9) * Math.sin(t * 2.3) : .92); } };
    var cH = W.camHit; W.camHit = function (x, z, y, py) { var p = loc(x, z), s = p[0], t = p[1]; if (s < -4 || s > 12 || t < -6 || t > 12) return cH(x, z, y, py); var d = s > .3 && s < 7.8 && t > .25 && t < 8; if (W.h24.en) return !(d || s > 2.95 && s < 4.45 && t > -2.6 && t <= .25) || y > (t < .4 ? 1.95 : 2.95); return s > -.15 && s < S1 && t > -.1 && t < 8.4 && y < H + .5 || t > -3.6 && t <= -.1 && s > -.4 && s < 8.5 && y > 2.5 && y < 3.6 && py < 2.4 || cH(x, z, y, py); };
    var sh = W.sinHierba; W.sinHierba = function (x, z) { var p = loc(x, z); return p[0] > -1 && p[0] < 9 && p[1] > -4 && p[1] < 9 || sh(x, z); };

    var tx = tex(canvas(1024, 1024, function (g) {
      g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024); var x, y, n; function clip(t, f) { g.save(); g.beginPath(); g.rect(t[0], t[1], t[2], t[3]); g.clip(); g.translate(t[0], t[1]); f(t[2], t[3]); g.restore(); }
      clip(SGN, function (w, h) { g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, h); g.fillStyle = '#22386f'; g.beginPath(); g.arc(62, 52, 36, 0, 7); g.fill(); g.fillStyle = '#f0c62e'; g.beginPath(); g.arc(62, 52, 29, -1.57, 1.57); g.fill(); g.fillStyle = '#fbfaf5'; g.beginPath(); g.arc(62, 52, 29, 1.57, 4.71); g.fill(); g.strokeStyle = '#22386f'; g.lineWidth = 5; g.beginPath(); g.moveTo(62, 32); g.lineTo(62, 52); g.lineTo(76, 60); g.stroke(); g.fillStyle = '#4a1d28'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '400 66px Shrikhand,Georgia,serif'; g.fillText('El 24 horas', 122, 54, 420); });
      clip(NEO, function (w, h) { g.fillStyle = '#14161c'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.shadowColor = '#ff3d57'; g.shadowBlur = 16; g.fillStyle = '#ff8a98'; g.font = '700 42px Rubik,Arial,sans-serif'; g.fillText('ABIERTO', w / 2, 47); g.shadowColor = '#38b6ff'; g.fillStyle = '#a6e2ff'; g.font = '700 32px Rubik,Arial,sans-serif'; g.fillText('SIEMPRE', w / 2, 84); });
      clip(NUN, function (w, h) { g.fillStyle = '#ecdfc4'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ff9d2e'; g.shadowBlur = 14; g.fillStyle = '#e8741c'; g.font = '400 44px Shrikhand,Georgia,serif'; g.fillText('Aquí no se cierra', w / 2, h / 2 + 2, w - 20); });
      clip(CER, function (w, h) { g.fillStyle = '#2f7fa6'; g.fillRect(0, 0, w, h); for (n = 0; n < 120; n++) { g.fillStyle = ['#e2573a', '#f0c23a', '#f5f1e4', '#3f9a6a', '#1f4f86', '#e98a9a'][n % 6]; var a = n * 2.4, r = 5 * Math.sqrt(n); g.beginPath(); g.moveTo(60 + Math.cos(a) * r, 60 + Math.sin(a) * r); for (k = 1; k < 5; k++) g.lineTo(60 + Math.cos(a) * r + (rr() - .5) * 17, 60 + Math.sin(a) * r + (rr() - .5) * 17); g.fill(); } });
      clip(TER, function (w, h) { g.fillStyle = '#8d4a38'; g.fillRect(0, 0, w, h); for (y = 0; y < 8; y++) for (x = 0; x < 8; x++) { g.save(); g.translate(x * 32 + 16, y * 32 + 16); g.fillStyle = (x + y) % 2 ? '#a65a44' : '#96503c'; g.fillRect(-15, -15, 30, 30); g.strokeStyle = '#d8a488'; g.lineWidth = 1.6; for (n = 0; n < 4; n++) { g.rotate(1.5708); g.beginPath(); g.moveTo(0, 0); g.lineTo(13, 6); g.moveTo(0, 0); g.lineTo(6, 13); g.stroke(); } g.restore(); } });
      clip(FLO, function (w, h) { for (y = 0; y < 4; y++) for (x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#d9cdb8' : '#b98f6c'; g.fillRect(x * 64, y * 64, 63, 63); } });
      clip(BOT, function (w, h) { g.fillStyle = '#3a2417'; g.fillRect(0, 0, w, h); for (y = 0; y < 2; y++) { g.fillStyle = '#8f5f3a'; g.fillRect(0, y * 75 + 69, w, 6); for (x = 0; x < 19; x++) { var c = ['#5a7f3a', '#c98a2e', '#dfe9ea', '#7a2a1c', '#3a6f9a', '#e8dcc0'][Math.floor(rr() * 6)], q = 8 + x * 20.6, b = y * 75; g.fillStyle = c; g.fillRect(q, b + 26, 13, 43); g.fillRect(q + 4, b + 10, 5, 18); g.fillStyle = '#fff3d6'; g.fillRect(q + 1, b + 40, 11, 14); g.fillStyle = '#22242a'; g.fillRect(q + 3.5, b + 7, 6, 5); } } });
      clip(CAR, function (w, h) { g.fillStyle = '#7a4a2a'; g.fillRect(0, 0, w, h); g.fillStyle = '#20302a'; g.fillRect(8, 8, w - 16, h - 16); g.fillStyle = '#f2efe4'; g.textAlign = 'center'; g.font = '700 21px Rubik,Arial,sans-serif'; g.fillText('CARTA', w / 2, 38); g.font = '500 17px Rubik,Arial,sans-serif'; ['Cerveza  2 €', 'Cubata  5 €'].forEach(function (q, j) { g.fillText(q, w / 2, 76 + j * 30); }); g.fillStyle = '#f0c62e'; g.fillText('Que te salve', w / 2, 152); g.fillText('Salva: gratis', w / 2, 174); });
      clip(MAC, function (w, h) { var q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#ffcf3a'); q.addColorStop(1, '#d8323f'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(8, 70, w - 16, 44); ['#d8323f', '#2f9a55', '#e8a21c'].forEach(function (c, j) { g.fillStyle = c; g.beginPath(); g.arc(25 + j * 30, 92, 11, 0, 7); g.fill(); }); g.fillStyle = '#5a1420'; g.textAlign = 'center'; g.font = '400 25px Shrikhand,Georgia,serif'; g.fillText('La Suerte', w / 2, 44, w - 12); for (n = 0; n < 5; n++) { g.fillStyle = n % 2 ? '#7fe0ff' : '#fff6c4'; g.fillRect(10 + n * 19, 130, 14, 9); } g.fillStyle = '#3a0f18'; g.fillRect(14, 156, w - 28, 30); });
      clip(TEL, function (w, h) { g.fillStyle = '#2f8a4a'; g.fillRect(0, 0, w, h); for (x = 0; x < 6; x++) if (x % 2) { g.fillStyle = '#38994f'; g.fillRect(x * 30, 0, 30, h); } g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(8, 8, w - 16, h - 16); g.beginPath(); g.arc(90, 55, 20, 0, 7); g.moveTo(90, 8); g.lineTo(90, h - 8); g.stroke(); for (n = 0; n < 12; n++) { g.fillStyle = n % 2 ? '#e8e2d0' : '#c23a3a'; g.fillRect(20 + rr() * 140, 16 + rr() * 74, 5, 8); } g.fillStyle = '#111'; g.fillRect(10, 10, 62, 16); g.fillStyle = '#fff'; g.font = '700 11px Arial,sans-serif'; g.fillText('0 - 0  min 97', 13, 22, 56); });
      clip(REL, function (w, h) { g.fillStyle = '#ecdfc4'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; [['DAIMÚS', 3, 0], ['GANDÍA', 3, 0], ['TOKIO', 11, 0], ['SALVA', 0, 0]].forEach(function (q, j) { var cx = 54 + j * 104; g.fillStyle = '#2a2b2e'; g.beginPath(); g.arc(cx, 44, 36, 0, 7); g.fill(); g.fillStyle = '#fdfbf4'; g.beginPath(); g.arc(cx, 44, 31, 0, 7); g.fill(); g.strokeStyle = '#2a2b2e'; g.lineWidth = 4; if (j < 3) { var a = q[1] / 12 * 6.2832; g.beginPath(); g.moveTo(cx, 20); g.lineTo(cx, 44); g.lineTo(cx + Math.sin(a) * 17, 44 - Math.cos(a) * 17); g.stroke(); } else { g.fillStyle = '#c23a3a'; g.font = '700 24px Arial,sans-serif'; g.fillText('24 h', cx, 53); } g.fillStyle = '#4a1d28'; g.font = '700 17px Rubik,Arial,sans-serif'; g.fillText(q[0], cx, 102); }); });
      clip(VIT, function (w, h) { g.fillStyle = '#dfe9ec'; g.fillRect(0, 0, w, h); for (y = 0; y < 2; y++) { g.fillStyle = '#a8b4b8'; g.fillRect(0, y * 62 + 56, w, 5); for (x = 0; x < 4; x++) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(26 + x * 50, y * 62 + 50, 22, 7, 0, 0, 7); g.fill(); g.fillStyle = ['#d98a2e', '#c2412f', '#e3c063', '#7f9a4a'][(x + y) % 4]; for (n = 0; n < 7; n++) { g.beginPath(); g.arc(12 + x * 50 + n * 4.6, y * 62 + 44 - n % 3 * 5, 5, 0, 7); g.fill(); } } } });
    })); tx.anisotropy = 8; mE.map = tx;
    for (i = 0; i < I.p.length / 3; i++) { var ny = I.n[i * 3 + 1], q = ny > .5 ? 1 : ny < -.5 ? .84 : .8 + .14 * Math.abs(I.n[i * 3] * bx + I.n[i * 3 + 2] * bz); I.c[i * 3] *= q; I.c[i * 3 + 1] *= q; I.c[i * 3 + 2] *= q; }
    [[C, new T.MeshLambertMaterial({ map: tx, vertexColors: true, side: T.DoubleSide })], [I, new T.MeshBasicMaterial({ map: tx, vertexColors: true, side: T.DoubleSide, color: 0xf6e3c6 })], [E, mE]].forEach(function (m, n) { var e = new T.Mesh(m[0].geo(), m[1]); e.matrixAutoUpdate = false; e.receiveShadow = !n; e.castShadow = !n; scene.add(e); });
  })();

  W.special = {
    'El 24 horas': function (plate, k, l) { var a = W.h24.at; l[4] = [a(6.7, -1.7), a(1.3, -2.1), a(3.4, -9.1)]; },
    'El Portal': function (plate, k, l) { var a = W.portal.at; l[4] = [a(5.8, 5.6), a(3, 5.4), a(8.4, 5.4)]; },
    'Nou Salobre': function (plate, k, l) { var a = W.salobre.at; l[4] = [a(21, .9), a(23.5, -1.5), a(23, -4.4), a(21.6, -3)]; },
    // Camping L'Aventura: fachada encalada junto a la carretera de la playa, calle interior, piscina y parcelas.
    // Ejes locales: r hacia la derecha de quien mira la fachada desde la carretera; f hacia la carretera
    'Camping L’Aventura': function (plate, k, l) {
      var ox = -920.5, oz = 69.5, rx = -.78, rz = .6258, nx = -.6258, nz = -.78, F = chunk(ox, oz, 'flat'), C = new Buf(), i, j;
      var wh = lin('#f2f0ea'), br = lin('#8a4b34'), orr = lin('#d9702a'), dk = lin('#26282c'), al = lin('#a9b0b4'), bei = lin('#d8cdb6'), one = lin('#ffffff'), gr = lin('#9b9a94'), wd = lin('#8a6444'), BL = lin('#2456a6');
      function at(r, f) { return [ox + rx * r + nx * f, oz + rz * r + nz * f]; }
      function B(r, y, f, L, h, D, c, t) { var p = at(r, f); F.box(p[0], y, p[1], L, h, D, rx, rz, c, t); }
      function quad(M, p, y0, q, y1, qx, qz, t) { var v = [[p, y0, 0, 1], [q, y0, 1, 1], [q, y1, 1, 0], [p, y1, 0, 0]].map(function (m) { return M.v(m[0][0], m[1], m[0][1], qx, .15, qz, one, (t[0] + m[2] * t[2]) / 1024, 1 - (t[1] + m[3] * t[3]) / 1024); }); M.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); }
      function Q(r0, r1, y0, y1, f, t) { quad(C, at(r0, f), y0, at(r1, f), y1, nx, nz, t); }
      function seg(p, q, y, h, th, c) { var L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L > .02) F.box((p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2, L + th * .4, h, th, (q[0] - p[0]) / L, (q[1] - p[1]) / L, c); }
      function lid(P, y, c, m, sc) { tri(m || F, [].concat.apply([], P), y, function (x, z) { return sc ? [x / sc, z / sc] : [0, 0]; }, c); }
      function solid(c, h) { c = c.slice(); var xs = c.map(function (q) { return q[0]; }), zs = c.map(function (q) { return q[1]; }), s = 0; c.forEach(function (q, m) { var w = c[(m + 1) % c.length]; s += q[0] * w[1] - w[0] * q[1]; }); if (s < 0) c.reverse(); var o = { p: [].concat.apply([], c), x0: Math.min.apply(0, xs), x1: Math.max.apply(0, xs), z0: Math.min.apply(0, zs), z1: Math.max.apply(0, zs), h: h, i: -1 }; W.bgrid.put(o.x0 - 3, o.z0 - 3, o.x1 + 3, o.z1 + 3, o); }
      function rect(r0, r1, f0, f1, h) { solid([at(r0, f0), at(r1, f0), at(r1, f1), at(r0, f1)], h); }
      function cyl(p, y, r, h, c, r2, n) { var g = new T.CylinderGeometry(r2 === undefined ? r : r2, r, h, n || 10), m = new T.Matrix4(); m.setPosition(p[0], y + h / 2, p[1]); F.add(g, m, c); }
      var ARW = [0, 0, 200, 240], ARD = [200, 0, 220, 300], MUR = [420, 0, 240, 240], RES = [0, 300, 640, 90], REC = [0, 390, 460, 70], TCA = [660, 0, 360, 180], OVA = [660, 180, 360, 220], ARR = [460, 390, 160, 210], GAT = [0, 460, 440, 200], CAV = [0, 660, 420, 180], CAE = [420, 660, 200, 180], NOE = [640, 400, 180, 180], CAR = [820, 400, 200, 180], LON = [640, 600, 120, 200];
      // explanada de asfalto, isleta con arbusto y rayas
      lid([at(-32, 1.5), at(34, 1.5), at(34, 14.6), at(-32, 14.6)], .085, lin('#5c6067')); lid([at(-4.6, 1.6), at(4.9, 1.6), at(4.9, -6), at(-4.6, -6)], .084, lin('#5c6067')); lid([[-917, 69], [-922, 74], [-866, 138], [-830, 179], [-809, 216], [-804, 212], [-824, 173], [-860, 131]], .08, lin('#6f7277'));
      B(2, .05, 12.6, 9, .14, 2.6, lin('#c98f84')); B(2, .19, 12.6, 5, .02, 1.7, wh); (function () { var p = at(1, 12.7); plant('bush', p[0], p[1], 1.3, 1.5, one); trunk(p[0], p[1], .8); })(); [[-26, -6, 7.5], [6, 26, 7.5]].forEach(function (s) { B((s[0] + s[1]) / 2, .08, s[2], s[1] - s[0], .012, .12, wh); });
      cyl(at(3.6, 13), 0, .04, 2.3, al); Q(3.2, 4, 2, 2.8, 13.06, NOE);
      // restaurante, a la izquierda de la entrada
      var RP = [[-890, 69], [-894, 72], [-901, 61], [-903, 60], [-906, 62], [-906, 63], [-902, 68], [-909, 74], [-912, 70], [-914, 71], [-918, 66], [-903, 54], [-902, 54]]; for (i = 0; i < RP.length; i++) seg(RP[i], RP[(i + 1) % RP.length], 0, 3.15, .3, wh); lid(RP, 3, gr); solid(RP, 3.3);
      B(-14, 0, 1.2, 19.6, 3.2, .5, wh); for (i = 0; i < 9; i++) { var u = i / 8 * 2 - 1; B(-13.6 + u * 5.6, 3.1, 1.2, 1.45, .35 + .95 * Math.sqrt(1 - Math.min(1, u * u) * .93), .5, wh); }
      Q(-22.2, -20.1, .7, 2.6, 1.48, ARW); B(-14.6, 0, 1.9, 3.2, 2.9, 1.1, wh); B(-14.6, 2.85, 1.9, 2.2, .35, 1.1, wh); Q(-15.9, -13.3, .02, 2.85, 2.48, ARD); Q(-9.6, -7.2, .1, 2.4, 1.48, MUR); Q(-19.2, -12.4, 3.25, 4.1, 1.48, RES); [-23, -18.4, -11.4, -6.6].forEach(function (r) { B(r, 1.75, 1.6, .32, .24, .3, lin('#b5643c')); B(r, 1.95, 1.62, .42, .2, .36, lin('#5d8a42')); });
      for (i = 0; i < 12; i++) B(-12.9 + i * .42, .05, 3.4, .2, 1, .06, i % 2 ? dk : wh); rect(-13.1, -8, 3.3, 3.5, 1.1); rect(-16.2, -13, 1.3, 2.4, 2.9);
      B(-26.5, 0, -1.4, 5, 2.6, 5, wh); rect(-29, -24, -3.9, 1.1, 2.6); cyl(at(-25.4, -2), 2.6, .3, 1.5, al); cyl(at(-25.4, -2), 4.1, .5, .3, al, .2);
      // recepción, con banderas, a la derecha
      var CP = [[-923, 73], [-913, 85], [-921, 92], [-926, 87], [-924, 85], [-929, 79], [-931, 80], [-933, 77], [-925, 71]]; for (i = 0; i < CP.length; i++) seg(CP[i], CP[(i + 1) % CP.length], 0, 3.7, .3, wh); lid(CP, 3.5, lin('#a65a44')); solid(CP, 3.8);
      B(9.6, 0, 1.75, 10.8, 3.9, .5, wh); rect(4.2, 15, 1.4, 2.05, 3.9); B(5, 0, 2.2, 1.2, 3, .5, orr); Q(4.5, 5.5, .05, 2.6, 2.47, ARD); [7.2, 10, 12.8].forEach(function (r) { Q(r - .8, r + .8, .8, 2.6, 2.03, ARW); }); Q(9.4, 13, 2.75, 4.5, 2.26, TCA); B(11.2, 2.7, 2.14, 3.8, 1.85, .2, wh);
      for (i = 0; i < 26; i++) B(6.6 + i * .33, .05, 3.6, .05, 1.35, .05, lin('#39507e')); B(10.7, 1.2, 3.6, 8.6, .06, .06, lin('#39507e')); rect(6.5, 15, 3.5, 3.7, 1.4);
      [['#c8102e', '#ffc400', '#c8102e'], ['#0055a4', '#ffffff', '#ef4135'], ['#000000', '#dd0000', '#ffce00'], ['#009246', '#ffffff', '#ce2b37'], ['#ae1c28', '#ffffff', '#21468b'], ['#ffd23f', '#c8102e', '#ffd23f'], ['#2456a6', '#2456a6', '#2456a6'], ['#169b62', '#ffffff', '#ff883e']].forEach(function (c, m) { var r = 5.2 + m * 1.25; B(r, 3.8, .9, .05, 2.5, .05, al); c.forEach(function (q, n) { B(r + .5, 6.05 - n * .2, .9, .9, .2, .02, lin(q)); }); });
      // entrada: verja, rótulo de recepción y cartelón pintado a mano
      Q(-4.7, -2.5, 2.5, 3, 1.62, REC); B(-3.6, 2.48, 1.5, 2.3, .55, .16, dk); [-4.7, -2.4].forEach(function (r) { B(r, 0, 1.5, .1, 2.5, .1, dk); }); Q(-4.6, -2.45, .1, 2.45, 1.5, GAT); rect(-4.8, -2.4, 1.3, 1.7, 2.5); for (i = 0; i < 3; i++) B(-1.9 + i * .15, 0, 1 - i * .3, .12, 1.1, .12, dk);
      [-5.6, 5.4].forEach(function (r) { B(r, 0, 2.95, .2, 8.6, .2, wd); B(r, 0, 1.9, .14, 5.6, .14, wd); var p = at(r, 2.95); trunk(p[0], p[1], .2); }); B(-.1, 4.55, 2.95, 12.4, 4, .1, lin('#d9c7a2')); for (i = 0; i < 4; i++) B(-.1, 4.55 + i * 1, 2.88, 12.45, .05, .06, lin('#a98d62'));
      var S = new Buf(); (function () { var p = at(-6.3, 3.02), q = at(6.1, 3.02), v = [[p, 4.55, 0, 0], [q, 4.55, 1, 0], [q, 8.55, 1, 1], [p, 8.55, 0, 1]].map(function (m) { return S.v(m[0][0], m[1], m[0][1], nx, .1, nz, one, m[2], m[3]); }); S.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); })();
      // letras a brochazos: cada una es un trazo irregular, con goterones
      var G = { Y: [[[0, 0], [.48, .46]], [[1, -.04], [.5, .5], [.44, 1.02]]], A: [[[-.02, 1], [.3, .4], [.52, -.03], [.72, .5], [1, 1.03]], [[.17, .66], [.86, .62]]], H: [[[.05, 0], [.02, 1]], [[.95, -.03], [.98, 1.02]], [[.04, .52], [.97, .46]]], S: [[[.95, .14], [.7, -.02], [.3, 0], [.06, .2], [.2, .42], [.7, .55], [.96, .76], [.76, .98], [.32, 1.02], [0, .86]]], R: [[[.06, 1.02], [.04, .02]], [[.02, .04], [.6, -.02], [.94, .2], [.78, .46], [.08, .54]], [[.4, .54], [1, 1.02]]], D: [[[.06, 0], [.04, 1]], [[0, .02], [.55, .02], [.98, .36], [.94, .72], [.52, 1], [0, 1.01]]], I: [[[.5, -.02], [.47, 1.02]]], N: [[[.03, 1.02], [.05, 0], [.95, 1], [.97, -.03]]] };
      var st = tex(canvas(1536, 496, function (g, W1, H1) {
        var rr = rng(41); function j2(a) { return (rr() - .5) * a; } g.fillStyle = '#f3ead2'; g.fillRect(0, 0, 1536, 496); for (var i = 0; i < 260; i++) { g.fillStyle = 'rgba(' + (rr() < .5 ? '150,120,70,' : '255,255,255,') + rr() * .1 + ')'; g.fillRect(rr() * 1536, rr() * 496, 40 + rr() * 260, 1 + rr() * 5); } [124, 248, 372].forEach(function (y) { g.fillStyle = 'rgba(90,65,35,.35)'; g.fillRect(0, y, 1536, 3); });
        g.lineCap = g.lineJoin = 'round';
        function word(t, x, y, w, h, lw, col) { var n = t.length, cw = w / n; t.split('').forEach(function (c, m) { if (c === ' ') return; var X = x + m * cw + j2(8), Y = y + j2(22) + Math.sin(m * 1.7) * 7, a = j2(.13), cy = c === 'I' ? .4 : .76; g.save(); g.translate(X + cw / 2, Y + h / 2); g.rotate(a); G[c].forEach(function (s) { for (var pass = 0; pass < 3; pass++) { g.strokeStyle = col; g.globalAlpha = pass ? .5 : 1; g.lineWidth = lw * (pass ? .55 : 1) + j2(5); g.beginPath(); s.forEach(function (p, q) { var px = (p[0] - .5) * cw * cy + j2(pass ? 14 : 5), py = (p[1] - .5) * h + j2(pass ? 14 : 5); if (!q) g.moveTo(px, py); else g.lineTo(px, py); }); g.stroke(); } g.globalAlpha = 1; if (rr() < .5) { var e = s[s.length - 1]; g.lineWidth = 5; g.beginPath(); g.moveTo((e[0] - .5) * cw * cy, (e[1] - .5) * h); g.lineTo((e[0] - .5) * cw * cy + j2(4), (e[1] - .5) * h + 20 + rr() * 34); g.stroke(); } }); g.restore(); }); }
        word('YA HAY', 70, 44, 860, 160, 33, '#1c3f8f'); word('SARDINAS', 60, 268, 1410, 178, 38, '#c4231c');
        // sardina torcida
        g.save(); g.translate(1225, 128); g.rotate(-.09); g.strokeStyle = '#1c3f8f'; g.lineWidth = 11; g.beginPath(); g.moveTo(-190, 4); g.bezierCurveTo(-110, -78, 60, -70, 132, 2); g.bezierCurveTo(60, 66, -110, 74, -188, 6); g.stroke(); g.beginPath(); g.moveTo(130, 2); g.lineTo(204, -52); g.lineTo(186, 4); g.lineTo(210, 56); g.closePath(); g.stroke(); g.fillStyle = '#1c3f8f'; g.beginPath(); g.arc(-128, -12, 11, 0, 7); g.fill(); g.lineWidth = 7; [-80, -34, 12, 58].forEach(function (x) { g.beginPath(); g.moveTo(x, -34); g.quadraticCurveTo(x + 24, 0, x, 34); g.stroke(); }); g.restore();
      })); st.anisotropy = 8;
      // poste con el óvalo del camping, tapia y portón verde
      [-21.4, -19.9].forEach(function (r) { cyl(at(r, 15.8), 0, .07, 5, al); var p = at(r, 15.8); trunk(p[0], p[1], .15); }); (function () { var g = new T.CylinderGeometry(1.7, 1.7, .22, 28), m = new T.Matrix4().makeBasis(new T.Vector3(nx, 0, nz), new T.Vector3(0, 0, 0), new T.Vector3(rx, 0, rz)), p = at(-20.65, 15.8); g.rotateX(Math.PI / 2); g.scale(1, .62, 1); g.rotateY(Math.atan2(nx, nz)); m.identity(); m.setPosition(p[0], 5.6, p[1]); F.add(g, m, wh); })(); Q(-22.3, -19, 4.6, 6.6, 15.92, OVA); quad(C, at(-19, 15.68), 4.6, at(-22.3, 15.68), 6.6, -nx, -nz, OVA);
      B(19.4, 0, 1.6, 9, 1.9, .2, bei); B(41, 0, 1.6, 24, 1.9, .2, bei); B(26.5, .1, 1.6, 5, 1.7, .06, lin('#2f8f7a')); rect(14.6, 53, 1.4, 1.8, 1.9); for (i = 0; i < 7; i++) B(15 + i * 6.3, 0, 1.6, .3, 2.1, .3, bei);
      // piscina, terraza y vestuarios
      var PT = [[-893, 69], [-862, 104], [-876, 113], [-905, 80]]; lid(PT, .09, lin('#d9c4a8')); lid([[-884.6, 79], [-870.2, 95], [-877.6, 102], [-892, 86.8]], .1, lin('#eef0ec')); lid([[-884, 80], [-871, 95], [-878, 101], [-891, 86.6]], .14, lin('#3fa9b5'), chunk(-880, 91, 'water'), 5); for (i = 0; i < 4; i++) if (i !== 2) seg(PT[i], PT[(i + 1) % 4], 0, 1.1, .16, wh); seg([-876, 113], [-893, 93.6], 0, 1.1, .16, wh); seg([-898, 88], [-905, 80], 0, 1.1, .16, wh); solid([[-884, 80], [-871, 95], [-878, 101], [-891, 86.6]], .2); [[[-876, 113], [-893, 93.6]], [[-898, 88], [-905, 80]], [[-893, 69], [-862, 104]]].forEach(function (s) { var L = Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]), a = (s[1][1] - s[0][1]) / L * .12, b = (s[1][0] - s[0][0]) / L * .12; solid([[s[0][0] + a, s[0][1] - b], [s[1][0] + a, s[1][1] - b], [s[1][0] - a, s[1][1] + b], [s[0][0] - a, s[0][1] + b]], 1.1); });
      for (i = 0; i < 6; i++) { var hx = -889.4 + i * 3.5, hz = 77 + i * 4 - 1.6; F.box(hx + 1.6, .14, hz - 1.6, 1.9, .28, .7, .75, -.66, [wh, BL][i % 2]); F.box(hx + 2.25, .3, hz - 2.2, .6, .45, .7, .75, -.66, [wh, BL][i % 2]); }
      var VP = [[-864, 114], [-862, 118], [-869, 122.6], [-874, 119], [-877, 118], [-880, 113], [-870, 105]]; for (i = 0; i < VP.length; i++) seg(VP[i], VP[(i + 1) % VP.length], 0, 3, .25, wh); lid(VP, 2.9, lin('#a65a44')); solid(VP, 3);
      // parcelas: caravanas con avancé y tiendas a los dos lados de la calle
      var sx = .652, sz = .758, tx = -.758, tz = .652, R2 = rng(77), P0 = [-917, 71.5], CO = ['#2f7f6d', '#3e8fc4', '#d8d2c2', '#7c8f3a', '#c9a24a', '#b9c4c8'], nc = 0;
      function pt(a, b) { return [P0[0] + sx * a + tx * b, P0[1] + sz * a + tz * b]; }
      function plot(a, b, kind) { var p = pt(a, b); if (W.blocked(p[0], p[1]) || W.push(p[0], p[1], 1.8).on || W.trunks.at(p[0], p[1]).some(function (t) { return Math.hypot(t.x - p[0], t.z - p[1]) < t.r + 1.5; })) return; var c = lin(CO[Math.floor(R2() * 6)]), FL = chunk(p[0], p[1], 'flat'), LF = chunk(p[0], p[1], 'leaf'); nc++;
        function X(u, w) { return [p[0] + tx * u + sx * w, p[1] + tz * u + sz * w]; } function box(u, y, w, L, h, D, q, t) { var z = X(u, w); FL.box(z[0], y, z[1], L, h, D, tx, tz, q, t); }
        function tent(u, w, L, D, h0, h1, q) { [[-1, 0], [1, 0]].forEach(function (s) { var v = [X(u - L / 2, w + s[0] * D / 2), X(u + L / 2, w + s[0] * D / 2), X(u + L / 2, w), X(u - L / 2, w)], y = [h0, h0, h1, h1], id = v.map(function (z, m) { return LF.v(z[0], y[m], z[1], sx * s[0] * .6, .8, sz * s[0] * .6, q); }); LF.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); }); }
        if (kind) { box(0, .42, 0, 4.7, 1.95, 2.1, lin('#efeee9')); box(0, 2.37, 0, 4.3, .1, 1.9, lin('#dcdcd6')); box(0, .95, 0, 4.72, .16, 2.12, c); box(-2.75, .4, 0, .9, .08, .12, al); [-1.02, 1.02].forEach(function (w) { box(.1, .02, w, .62, .5, .1, dk); }); var s = 1.066; [1, -1].forEach(function (q) { quad(C, X(-2.3 * q, s * q), .5, X(2.3 * q, s * q), 2.3, sx * q, sz * q, CAV); }); quad(C, X(2.36, -1), .5, X(2.36, 1), 2.3, tx, tz, CAE);
          tent(0, 2.45, 4.4, 2.6, 2.05, 2.5, c); [-2.1, 2.1].forEach(function (u) { box(u, 0, 3.6, .05, 2.1, .05, al); }); box(.4, .68, 2.6, 1.1, .05, .7, wh); box(.4, 0, 2.6, .08, .68, .08, al); [-.4, 1.2].forEach(function (u) { box(u, .38, 2.6, .42, .05, .42, BL); box(u, 0, 2.6, .06, .38, .06, al); }); solid([X(-2.4, -1.1), X(2.4, -1.1), X(2.4, 1.1), X(-2.4, 1.1)], 2.4); }
        else { tent(0, 0, 3.8, 3, .1, 2, c); box(1.95, .12, 0, .04, 1.2, 1.1, lin('#3a3a35')); solid([X(-1.9, -1.1), X(1.9, -1.1), X(1.9, 1.1), X(-1.9, 1.1)], 1.9); } }
      for (i = 0; i < 24; i++) { var a = 26 + i * 7.2; for (j = 0; j < 5; j++) { if (a > 92 && a < 112 && j > 1) continue; if (R2() < .84) plot(a + (R2() - .5) * 1.4, 7.6 + j * 8.4, R2() < .66); } if (a > 74) for (j = 0; j < 2; j++) if (R2() < .8) plot(a, -7.8 - j * 8.6, R2() < .6); }
      for (i = 0; i < 6; i++) { var fp = pt(24 + i * 28, i % 2 ? 3.5 : -3.5); if (W.blocked(fp[0], fp[1])) continue; cyl(fp, 0, .05, 3, dk); cyl(fp, 3, .16, .3, wh); trunk(fp[0], fp[1], .1); W.lamps.push([fp[0], fp[1], 3.2]); }
      [[0, 4], [-14.6, 4], [10, 4]].forEach(function (q) { var p = at(q[0], q[1]); W.lamps.push([p[0], p[1], 3]); });
      var tx1 = tex(canvas(1024, 1024, function (g) {
        function sg(x, y, w, h, t, f, c) { g.font = f; g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + w / 2, y + h / 2 + 2, w - 8); } function arch(x, y, w, h, o) { g.beginPath(); g.moveTo(x + o, y + h); g.lineTo(x + o, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2 - o, Math.PI, 0); g.lineTo(x + w - o, y + h); g.closePath(); }
        function bricks(x, y, w, h) { g.fillStyle = '#8a4b34'; arch(x, y, w, h, 2); g.fill(); g.save(); arch(x, y, w, h, 2); g.clip(); g.strokeStyle = '#d9b89a'; g.lineWidth = 2; for (var a = 0; a < 26; a++) { var q = Math.PI + a / 25 * Math.PI; g.beginPath(); g.moveTo(x + w / 2, y + w / 2); g.lineTo(x + w / 2 + Math.cos(q) * w, y + w / 2 + Math.sin(q) * w); g.stroke(); } for (a = y + w / 2; a < y + h; a += 14) g.fillRect(x, a, w, 0), g.beginPath(), g.moveTo(x, a), g.lineTo(x + w, a), g.stroke(); g.restore(); }
        g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, 1024, 1024); bricks(0, 0, 200, 240); g.fillStyle = '#2b3338'; arch(0, 0, 200, 240, 24); g.fill(); g.strokeStyle = '#6b6f70'; g.lineWidth = 5; [60, 100, 140].forEach(function (x) { g.beginPath(); g.moveTo(x, 30); g.lineTo(x, 238); g.stroke(); }); [90, 150, 205].forEach(function (y) { g.beginPath(); g.moveTo(26, y); g.lineTo(174, y); g.stroke(); });
        bricks(200, 0, 220, 300); g.fillStyle = '#d9702a'; arch(200, 0, 220, 300, 24); g.fill(); g.fillStyle = '#3a2418'; arch(200, 0, 220, 300, 42); g.fill(); g.strokeStyle = '#1b1c1e'; g.lineWidth = 6; for (var x = 256; x < 370; x += 20) { g.beginPath(); g.moveTo(x, 50); g.lineTo(x, 300); g.stroke(); }
        bricks(420, 0, 240, 240); g.fillStyle = '#9fd0e4'; arch(420, 0, 240, 240, 22); g.fill(); g.save(); arch(420, 0, 240, 240, 22); g.clip(); g.fillStyle = '#e9cf8f'; g.fillRect(420, 180, 240, 60); g.fillStyle = '#3c93b5'; g.fillRect(420, 140, 240, 42); g.fillStyle = '#f0b23c'; g.beginPath(); g.arc(580, 80, 24, 0, 7); g.fill(); g.strokeStyle = '#7a4d2a'; g.lineWidth = 9; g.beginPath(); g.moveTo(490, 220); g.quadraticCurveTo(486, 140, 506, 90); g.stroke(); g.strokeStyle = '#3d7a3a'; g.lineWidth = 10; for (var a = 0; a < 6; a++) { g.beginPath(); g.moveTo(506, 90); g.quadraticCurveTo(506 + Math.cos(a * 1.05) * 36, 66 + Math.sin(a * 1.05) * 20, 506 + Math.cos(a * 1.05) * 58, 96 + Math.sin(a * 1.05) * 30); g.stroke(); } g.restore();
        sg(0, 300, 640, 90, 'RESTAURANTE', '900 84px Rubik,Arial,sans-serif', '#c22a22'); g.fillStyle = '#26282c'; g.fillRect(0, 390, 460, 70); sg(0, 390, 460, 70, 'RECEPCIÓN', '700 50px Rubik,Arial,sans-serif', '#ffffff');
        g.fillStyle = '#2456a6'; g.fillRect(660, 0, 360, 180); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(670, 10, 160, 160); g.strokeRect(846, 10, 164, 160); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(750, 36); g.lineTo(812, 148); g.lineTo(688, 148); g.closePath(); g.fill(); g.fillStyle = '#2456a6'; g.beginPath(); g.moveTo(750, 92); g.lineTo(774, 148); g.lineTo(726, 148); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(866, 60, 116, 66); g.fillRect(982, 116, 18, 6); g.fillStyle = '#2456a6'; g.fillRect(880, 74, 36, 24); g.fillRect(936, 74, 26, 52); g.fillStyle = '#fff'; g.beginPath(); g.arc(908, 132, 14, 0, 7); g.fill();
        g.save(); g.beginPath(); g.ellipse(840, 290, 176, 106, 0, 0, 7); g.clip(); g.fillStyle = '#eef4f2'; g.fillRect(660, 180, 360, 220); g.fillStyle = '#f0b23c'; g.beginPath(); g.arc(840, 262, 44, Math.PI, 0); g.fill(); g.fillStyle = '#3c93b5'; g.fillRect(660, 262, 360, 22); g.restore(); sg(690, 200, 300, 34, 'Camping', '700 32px Rubik,Arial,sans-serif', '#2b6b4a'); sg(676, 292, 328, 60, "L'Aventura", 'italic 700 58px Georgia,serif', '#2b6b4a');
        g.fillStyle = '#b9bdbd'; g.fillRect(0, 460, 440, 200); g.fillStyle = '#6d8088'; for (x = 10; x < 430; x += 106) g.fillRect(x, 470, 98, 180); g.fillStyle = 'rgba(255,255,255,.28)'; for (x = 20; x < 430; x += 106) g.fillRect(x, 480, 26, 160);
        g.fillStyle = '#efeee9'; g.fillRect(0, 660, 620, 180); g.fillStyle = '#5a6c74'; [[40, 690, 100, 56], [180, 690, 84, 56], [440, 690, 160, 60]].forEach(function (q) { g.fillRect.apply(g, q); }); g.strokeStyle = '#c4c4bd'; g.lineWidth = 4; g.strokeRect(310, 680, 70, 152); g.fillStyle = '#5a6c74'; g.fillRect(324, 694, 42, 46); g.fillStyle = '#c9a24a'; g.fillRect(0, 776, 306, 9); g.fillRect(384, 776, 236, 9);
        g.fillStyle = '#c4231c'; g.beginPath(); g.arc(730, 490, 86, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(672, 474, 116, 32);
      })); [[C, tx1], [S, st]].forEach(function (m) { var me = new T.Mesh(m[0].geo(), new T.MeshLambertMaterial({ map: m[1], side: T.DoubleSide, alphaTest: 0 })); me.receiveShadow = true; me.matrixAutoUpdate = false; scene.add(me); });
      var d = at(0, 6.5); l[1] = d[0]; l[2] = d[1]; l[4] = [at(-14.6, 4.6), at(-14, 6)]; W.camp = { at: at, pt: pt, n: nc };
    },
    'Mala Pécora': function (plate, k, l) { var p = AR.at(0, 8.2); l[1] = p[0]; l[2] = p[1]; l[4] = [AR.at(-2, -11), AR.at(-2, -9), AR.at(-2, -13), AR.at(-4.6, -11)]; l[5] = 1; },
    // Charter de la playa: añadido de paneles blancos en la esquina de Neptú con Almoines
    'Supermercado Charter': function (plate, k, l) {
      var A0 = [-285.5, -299.3], B0 = [-269.9, -310.2], D0 = [-273.9, -315.9], F = chunk(-276, -307, 'flat'), C = new Buf(), wh = lin('#eef0ef'), one = lin('#ffffff'), gy = lin('#c3c7c8'), pk = lin('#cfb0a3'), H = 3.15;
      function un(p, q) { var l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l, l]; } var a = un(A0, B0), b = un(B0, D0), an = [-a[1], a[0]], bn = [-b[1], b[0]];
      if (an[0] * .57 + an[1] * .82 < 0) an = [-an[0], -an[1]]; if (bn[0] * .82 - bn[1] * .57 < 0) bn = [-bn[0], -bn[1]];
      var ex = [A0, B0, D0, [-276, -317.3], [-276, -315.3], [-281, -308.1], [-284.6, -305.5], [-287.2, -302.6]], fl = [].concat.apply([], ex);
      tri(F, fl, H, function () { return [0, 0]; }, lin('#a9654e'));
      function wall(p, u, n) { F.box(p[0] + u[0] * u[2] / 2 - n[0] * .08, .45, p[1] + u[1] * u[2] / 2 - n[1] * .08, u[2], H - .4, .16, u[0], u[1], wh); F.box(p[0] + u[0] * u[2] / 2 + n[0] * .12, 0, p[1] + u[1] * u[2] / 2 + n[1] * .12, u[2] + .1, .5, .5, u[0], u[1], pk); for (var i = 1; i < u[2] / 1.2; i++) F.box(p[0] + u[0] * i * 1.2 + n[0] * .005, .5, p[1] + u[1] * i * 1.2 + n[1] * .005, .03, H - .5, .03, u[0], u[1], gy); F.box(p[0] + u[0] * u[2] / 2, H - .02, p[1] + u[1] * u[2] / 2, u[2] + .2, .1, .3, u[0], u[1], lin('#7d4a38')); }
      wall(A0, a, an); wall(B0, [b[0], b[1], 3.9], bn); wall([-287.2, -302.6], un([-287.2, -302.6], A0), [-.82, .57]);
      function Q(p, u, n, s0, s1, y0, y1, o, t) { var P0 = [p[0] + u[0] * s0 + n[0] * o, p[1] + u[1] * s0 + n[1] * o], P1 = [p[0] + u[0] * s1 + n[0] * o, p[1] + u[1] * s1 + n[1] * o], v = [[P0, y0, 0, 1], [P1, y0, 1, 1], [P1, y1, 1, 0], [P0, y1, 0, 0]].map(function (m) { return C.v(m[0][0], m[1], m[0][1], n[0], .15, n[1], one, (t[0] + m[2] * t[2]) / 1024, 1 - (t[1] + m[3] * t[3]) / 1024); }); C.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); }
      var RED = [0, 0, 700, 380], VEG = [710, 0, 310, 230], HEAD = [0, 390, 700, 130], DOOR = [710, 240, 310, 290];
      Q(A0, a, an, 9.4, 15.2, .75, 2.75, .06, RED); Q(A0, a, an, 3.6, 5.8, .95, 2.35, .06, VEG); Q(B0, b, bn, .2, 3.7, .7, 2.6, .06, RED); Q(B0, b, bn, 3.9, b[2], .5, 2.55, -.12, DOOR); Q(B0, b, bn, 3.8, b[2] + .1, 2.55, 3.2, .12, HEAD);
      F.box(B0[0] + b[0] * (3.9 + (b[2] - 3.9) / 2) + bn[0] * .02, 2.5, B0[1] + b[1] * (3.9 + (b[2] - 3.9) / 2) + bn[1] * .02, b[2] - 3.8, .7, .18, b[0], b[1], wh);
      for (var i = 0; i < 3; i++) F.box(B0[0] + b[0] * 5.4 + bn[0] * (.2 + i * .32), 0, B0[1] + b[1] * 5.4 + bn[1] * (.2 + i * .32), 3, .48 - i * .16, .34, b[0], b[1], lin('#b9b2a8'));
      var t = tex(canvas(1024, 540, function () { })); t = tex(canvas(1024, 1024, function (g) {
        g.fillStyle = '#eef0ef'; g.fillRect(0, 0, 1024, 1024); g.textBaseline = 'middle'; g.textAlign = 'left';
        g.fillStyle = '#d8262f'; g.fillRect(0, 0, 700, 380); g.fillStyle = '#ffffff'; g.font = '700 34px Rubik,Arial,sans-serif'; g.fillText('Supermercado', 60, 50); g.font = '900 150px Rubik,Arial,sans-serif'; g.fillText('Charter', 48, 140, 600); g.font = '700 44px Rubik,Arial,sans-serif'; g.fillText('ABIERTO DOMINGOS', 56, 262); g.fillText('Y FESTIVOS', 56, 318);
        g.fillStyle = '#31552f'; g.fillRect(710, 0, 310, 230); for (var i = 0; i < 90; i++) { var x = 730 + (i * 73 % 272), y = 20 + (i * 47 % 192), r = 14 + i * 13 % 16; g.fillStyle = ['#d8472f', '#f0a53a', '#7fae3f', '#e9d24a', '#8f3f63', '#c9d98a'][i % 6]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.arc(x - r * .3, y - r * .3, r * .25, 0, 7); g.fill(); }
        g.fillStyle = '#d8262f'; g.fillRect(0, 390, 700, 130); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 104px Rubik,Arial,sans-serif'; g.fillText('Charter', 350, 460);
        g.fillStyle = '#d5dadb'; g.fillRect(710, 240, 310, 290); [[722, 140], [868, 140]].forEach(function (d) { var q = g.createLinearGradient(d[0], 250, d[0] + 140, 520); q.addColorStop(0, '#dfe9e6'); q.addColorStop(.5, '#a9c0bd'); q.addColorStop(1, '#7f9b98'); g.fillStyle = q; g.fillRect(d[0], 252, d[1], 270); }); g.fillStyle = 'rgba(120,70,40,.5)'; for (i = 0; i < 4; i++) g.fillRect(730, 300 + i * 56, 270, 8);
      })); var me = new T.Mesh(C.geo(), new T.MeshLambertMaterial({ map: t, side: T.DoubleSide })); me.receiveShadow = true; me.matrixAutoUpdate = false; scene.add(me);
      var xs = ex.map(function (q) { return q[0]; }), zs = ex.map(function (q) { return q[1]; }), sum = 0; ex.forEach(function (q, m) { var w = ex[(m + 1) % ex.length]; sum += q[0] * w[1] - w[0] * q[1]; }); if (sum < 0) ex.reverse(); var o = { p: [].concat.apply([], ex), x0: Math.min.apply(0, xs), x1: Math.max.apply(0, xs), z0: Math.min.apply(0, zs), z1: Math.max.apply(0, zs), h: H, i: -1 }; W.bgrid.put(o.x0 - 3, o.z0 - 3, o.x1 + 3, o.z1 + 3, o);
      var d = [B0[0] + b[0] * 5.4 + bn[0] * 2, B0[1] + b[1] * 5.4 + bn[1] * 2]; l[1] = d[0]; l[2] = d[1]; l[4] = [d]; W.lamps.push([d[0], d[1], 2.8]);
    },
    'La Última': function (plate, k, l) { var p = AR.at(2, -24.4), q = AR.at(2, -25.2); l[1] = p[0]; l[2] = p[1]; l[4] = [p]; l[5] = 1; plate(k, q[0], AR.H1 + 2.05, q[1], -AR.nz, AR.nx, .42); },
    'Divino Beach': function (plate, k, l) { var p = AR.at(18.4, 3.2); l[1] = p[0]; l[2] = p[1]; l[4] = [p, AR.at(15, 3), AR.at(22, 3.2), AR.at(18.5, 6.8)]; },
    'Chiringuito Trangol': function (plate, k, l) {
      var x0 = l[1], z0 = l[2], tx = W.coastX(z0 + 6) - W.coastX(z0 - 6), tz = 12, q = Math.hypot(tx, tz), nx, nz, h0 = W.height(x0, z0); tx /= q; tz /= q; nx = tz; nz = -tx; // n mira al mar
      var F = chunk(x0, z0, 'flat'), wd = lin('#6b4a32'), wl = lin('#8a6444'), wh = lin('#efeae0'), dk = lin('#2a211b'), bulb = lin('#ffd98a'); function B(a, y, b, L, H, D, c, t) { F.box(x0 + tx * a + nx * b, h0 + y, z0 + tz * a + nz * b, L, H, D, tx, tz, c, t); }
      for (var i = -20; i < 20; i++) B(i * .45 + .2, .02, 0, .42, .12, 6.4, i % 2 ? wl : wl.clone().multiplyScalar(.88)); // tarima
      for (i = 0; i <= 5; i++) [-2.9, 2.9].forEach(function (b) { B(-8.6 + i * 3.44, .1, b, .17, 3, .17, wd); });[-2.9, 2.9].forEach(function (b) { B(0, 3.05, b, 17.8, .2, .14, wd); }); for (i = 0; i <= 5; i++) B(-8.6 + i * 3.44, 3.22, 0, .14, .16, 6.6, wd); for (i = 0; i < 19; i++) B(0, 3.38, -3.1 + i * .345, 18, .05, .13, wl);
      // barra
      B(-7, .12, 0, 3.2, 2.7, 4.6, wd, dk); B(-5.2, .12, 0, .5, 1.05, 4.2, wl, wh); B(-5.36, 1.25, 0, .06, 1.3, 4, dk); for (i = 0; i < 16; i++) B(-5.3, 1.5 + (i % 2) * .5, -1.8 + i * .24, .09, .28, .09, [lin('#2f7d45'), lin('#b8792a'), lin('#d9d4c4')][i % 3]); B(-5.3, 1.45, 0, .2, .04, 3.9, wl); B(-5.3, 1.95, 0, .2, .04, 3.9, wl); for (i = -1; i < 2; i++) { B(-4.5, .12, i * 1.3, .36, .72, .36, wl, wh); }
      plate(k, x0 + tx * -5.05, h0 + 2.72, z0 + tz * -5.05, -nx, -nz, .5); plate(k, x0 + nx * 3.02, h0 + 3.0, z0 + nz * 3.02, -tx, -tz, .75); plate(k, x0 - nx * 3.02, h0 + 3.0, z0 - nz * 3.02, tx, tz, .75);
      // sofás de palé y mesas
      [[-1.6, 1.9], [2.2, 1.9], [6, 1.9], [-1.6, -1.9], [2.2, -1.9], [6, -1.9]].forEach(function (s) { var sg = s[1] > 0 ? 1 : -1; B(s[0], .14, s[1] + sg * .25, 2.4, .26, .95, wl); B(s[0], .4, s[1] + sg * .25, 2.3, .2, .9, wh); B(s[0], .55, s[1] + sg * .65, 2.3, .5, .2, wh); B(s[0] - .7, .6, s[1] + sg * .5, .45, .4, .14, lin(s[0] > 3 ? '#4d8a8c' : '#c98a5a')); B(s[0], .14, s[1] - sg * .85, 1, .36, .6, wl, wd); });
      // bombillas
      for (i = 0; i < 6; i++) { var a = -6.6 + i * 2.9; B(a, 2.75, 0, .015, .5, .015, dk); B(a, 2.6, 0, .13, .17, .13, bulb); if (i % 2) W.lamps.push([x0 + tx * a, z0 + tz * a, 2.7]); }
      // columpio, camas balinesas y sombrillas de paja
      B(9.4, 0, 0, .14, 2.6, .14, wd); B(12, 0, 0, .14, 2.6, .14, wd); B(10.7, 2.55, 0, 2.9, .14, .14, wd);[-.45, .45].forEach(function (s) { B(10.7 + s, .55, 0, .025, 2, .025, lin('#d8cba8')); }); B(10.7, .52, 0, 1.1, .06, .34, wl);
      [-5, 0, 5].forEach(function (a) { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { B(a + c[0] * 1.05, 0, 8 + c[1] * 1.05, .1, 2.2, .1, wd); }); B(a, 2.15, 8, 2.4, .05, 2.4, wh); B(a, .12, 8, 2.05, .3, 2.05, wl, wh); B(a, .42, 8.7, 1.8, .16, .4, wh); });
      [[-9, 7.5], [9, 6], [12.5, 8], [-12, 3], [3, -5.6], [-3, -5.6]].forEach(function (s) { var x = x0 + tx * s[0] + nx * s[1], z = z0 + tz * s[0] + nz * s[1]; if (!W.blocked(x, z)) put(straw, x, z, 1.15, s[0], 'leaf'); });
      var c = [[-8.6, -2.3], [-5, -2.3], [-5, 2.3], [-8.6, 2.3]].map(function (s) { return [x0 + tx * s[0] + nx * s[1], z0 + tz * s[0] + nz * s[1]]; }), xs = c.map(function (e) { return e[0]; }), zs = c.map(function (e) { return e[1]; }), o = { p: [].concat.apply([], c), x0: Math.min.apply(0, xs), x1: Math.max.apply(0, xs), z0: Math.min.apply(0, zs), z1: Math.max.apply(0, zs), h: 2.8, i: -1 }; W.bgrid.put(o.x0 - 3, o.z0 - 3, o.x1 + 3, o.z1 + 3, o); l[4] = [[x0 + tx * -3.2, z0 + tz * -3.2], [x0, z0], [x0 + tx * 5, z0 + tz * 5]];
    },
    // Casa Carmen: Neptú 19, esquina con Aielo de Malferit. Fachada a la avenida con torre de celosía y terraza en la calle lateral
    'Casa Carmen': function (plate, k, l) {
      var e = null, s = null; W.blds.forEach(function (o) { if (o.k !== 'a' || Math.hypot(o.cx + 218, o.cz + 212) > 9) return; o.e.forEach(function (q) { var x = q.x + q.dx * q.l / 2, z = q.z + q.dz * q.l / 2; if (Math.hypot(x + 210.3, z + 221.5) < 1) { e = q; e.o = o; } if (Math.hypot(x + 213.4, z + 213.4) < 1.5) s = q; }); });
      if (!e || !s) { console.warn('sin fachada para Casa Carmen'); return; }
      var nx = e.nx, nz = e.nz, rx = -e.dx, rz = -e.dz, cx = e.x + e.dx * e.l / 2 - rx * .5, cz = e.z + e.dz * e.l / 2 - rz * .5, F = chunk(cx, cz, 'flat'), GL = chunk(cx, cz, 'glass'), C = new Buf(), gf = e.o.gf, fh = e.o.fh, H = e.o.h, i;
      var wal = lin('#edc79c'), par = lin('#e0c3a0'), wt = lin('#f1f0ec'), al = lin('#aab0b4'), bk = lin('#26272a'), wd = lin('#6d4f3a'), tb = lin('#cbbfb1'), cn = lin('#dcc49a'), one = lin('#ffffff');
      function B(a, y, b, L, h, d, c, t) { F.box(cx + rx * a + nx * b, y, cz + rz * a + nz * b, L, h, d, rx, rz, c, t); }
      function at(a, b) { return [cx + rx * a + nx * b, cz + rz * a + nz * b]; }
      W.carmen = { at: at, h: Math.atan2(nx, nz) };
      // q: rectángulo de la textura propia [x, y, ancho, alto] en píxeles de 1024
      function quad(p, y0, q, y1, qx, qz, t) { var v = [[p, y0, 0, 1], [q, y0, 1, 1], [q, y1, 1, 0], [p, y1, 0, 0]].map(function (m) { return C.v(m[0][0], m[1], m[0][1], qx, .15, qz, one, (t[0] + m[2] * t[2]) / 1024, 1 - (t[1] + m[3] * t[3]) / 1024); }); C.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); }
      function Q(a0, a1, y0, y1, b, t) { quad(at(a0, b), y0, at(a1, b), y1, nx, nz, t); }
      var LAT = [0, 0, 512, 512], SIGN = [0, 520, 600, 116], PAE = [0, 640, 700, 60], RES = [0, 704, 900, 64], MEN = [620, 520, 200, 116], DOOR = [520, 0, 240, 400], PLA = [768, 0, 256, 220], SCA = [0, 772, 1024, 60], STR = [0, 840, 1024, 180], WIN = [768, 224, 256, 200];
      // cuatro plantas: balcones con antepecho macizo a los lados y torre de celosía en medio
      B(-.02, gf, .02, 8.8, H - gf, .08, wal); B(0, gf - .5, .75, 10.4, .5, 1.5, par);
      for (var f = 0; f < 4; f++) { var y = gf + f * fh;
        [-1, 1].forEach(function (d) { var m = d * 3.43, w = 3.55; B(m, y - .2, .75, w, .2, 1.5, par); B(m, y, 1.44, w, .74, .12, par); B(d * 5.14, y, .75, .12, .74, 1.5, par); B(m, y + .98, 1.42, w, .05, .05, al); B(m, y + .84, 1.42, w, .03, .03, al); B(d * 5.12, y + .98, .72, .05, .05, 1.45, al);[-1.6, 0, 1.6].forEach(function (q) { B(m + q, y + .72, 1.42, .04, .28, .04, al); });
          Q(d * 2.95 - 1.15, d * 2.95 + 1.15, y + .05, y + 2.15, .08, WIN); });
        [-.72, .72].forEach(function (a) { Q(a - .64, a + .64, y + .12, y + fh - .22, 1.53, LAT); }); }
      B(0, gf - .2, .76, 3.32, H - gf + .85, 1.5, wal); B(-3.43, H - .25, .75, 3.6, .95, 1.55, par); B(3.43, H - .25, .75, 3.6, .95, 1.55, par);
      B(-2.3, gf + 2.05, .3, .85, .6, .35, wt); B(-3.9, gf + 2 * fh + 1.75, .35, .75, .6, .5, bk); B(-2.95, gf + 2 * fh + 1.75, .35, .75, .6, .5, bk); B(-3.4, gf + 2 * fh - .42, 1.35, 3.3, .12, .16, wt); B(-3.4, gf + fh - .42, 1.35, 3.3, .12, .16, wt);
      (function () { var y = gf + 3 * fh + 1.0, h = fh - 1.28, c = lin('#dfeeea'), g = [[1.7, 1.4], [5.1, 1.4], [5.1, .05]]; for (var m = 0; m < 2; m++) { var p = at(g[m][0], g[m][1]), q = at(g[m + 1][0], g[m + 1][1]), v = [[p, y], [q, y], [q, y + h], [p, y + h]].map(function (t) { return GL.v(t[0][0], t[1], t[0][1], nx, .2, nz, c, 0, 0); }); GL.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); } B(3.4, y + h, 1.45, 3.4, .14, .14, al); })();
      // entrada: escalones, puerta blanca acristalada y rótulo negro
      B(-1.75, .02, 1.3, 2.1, .14, 2.4, tb); B(-1.75, .16, .7, 2.1, .14, 1.2, tb); Q(-2.5, -1, .3, 2.5, .08, DOOR); B(-1.85, 2.58, 1.62, 2.75, .56, .1, bk); Q(-3.2, -.5, 2.6, 3.12, 1.69, SIGN);
      // cerramiento blanco de la izquierda, con lonas transparentes
      var a0 = -7.5, a1 = -2.95, fr = 2.72; B((a0 + a1) / 2, 2.74, fr / 2 + .05, a1 - a0 + .2, .12, fr, wt); B((a0 + a1) / 2, 0, fr, a1 - a0, 1.16, .14, wt); B((a0 + a1) / 2, 2.36, fr, a1 - a0, .4, .14, wt); B(a0, 0, fr / 2, .14, 1.16, fr, wt); B(a0, 2.36, fr / 2, .14, .4, fr, wt); B(a1, 0, fr / 2, .14, 1.16, fr, wt); B(a1, 2.36, fr / 2, .14, .4, fr, wt);
      [a0, (a0 + a1) / 2, a1].forEach(function (a) { B(a, 1.1, fr, .16, 1.3, .16, wt); }); Q(a0 + .1, (a0 + a1) / 2 - .08, 1.16, 2.36, fr, PLA); Q((a0 + a1) / 2 + .08, a1 - .1, 1.16, 2.36, fr, PLA); quad(at(a0, .1), 1.16, at(a0, fr), 2.36, -rx, -rz, PLA); quad(at(a1, fr), 1.16, at(a1, .1), 2.36, rx, rz, PLA); Q(a0 + .5, a1 - .3, 2.4, 2.72, fr + .085, PAE);
      // terraza de la derecha: murete blanco, cartas y toldo con festón
      var b0 = -.62, b1 = 6.2; B((b0 + b1) / 2, 0, fr, b1 - b0, 1.12, .15, wt); B(b0, 0, 1.75, .12, 1.12, 1.9, wt); B(8, 0, fr, 3.5, 1.2, .16, wt); B(b1, 0, fr, .3, 1.35, .3, wt); B(9.7, 0, fr, .3, 1.35, .3, wt); quad(at(b0, 1.5), 3.02, at(b1, 1.5), 3.02, nx, nz, STR);
      (function () { var v = [[b0, 1.45, 3.05, 0, 0], [b1, 1.45, 3.05, 1, 0], [b1, 2.95, 2.62, 1, 1], [b0, 2.95, 2.62, 0, 1]].map(function (m) { var p = at(m[0], m[1]); return C.v(p[0], m[2], p[1], nx * .3, .95, nz * .3, one, (STR[0] + m[3] * STR[2]) / 1024, 1 - (STR[1] + 4 + m[4] * (STR[3] - 8)) / 1024); }); C.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); })();
      Q(b0, b1, 2.3, 2.64, 2.95, SCA); [b0 + .08, b1].forEach(function (a) { B(a, 1.1, fr, .08, 1.52, .08, wt); }); Q(-.5, .75, .3, 1.05, fr + .085, MEN); Q(1.1, 4, 1.05, 2.5, .07, PLA);
      function table(B, a, b) { B(a, .76, b, 1.1, .05, .75, tb);[[-.45, -.28], [.45, -.28], [.45, .28], [-.45, .28]].forEach(function (q) { B(a + q[0], .1, b + q[1], .04, .68, .04, bk); });[[-.27, -1], [.27, -1], [-.27, 1], [.27, 1]].forEach(function (q) { B(a + q[0], .12, b + q[1] * .68, .4, .4, .4, bk); B(a + q[0], .52, b + q[1] * .87, .4, .4, .05, bk); }); B(a + .2, .81, b, .07, .24, .07, lin('#7a4a1f')); B(a - .2, .81, b + .1, .3, .04, .3, wt); }
      [1.2, 3.1, 5].forEach(function (a) { table(B, a, 1.55); });
      // terraza corrida de la calle Aielo de Malferit
      var ox = s.x, oz = s.z, sg = (s.dx * nx + s.dz * nz) > 0 ? 1 : 0; if (sg) { ox += s.dx * s.l; oz += s.dz * s.l; } var tx = sg ? -s.dx : s.dx, tz = sg ? -s.dz : s.dz, L = 12.2, mx = ox + tx * L / 2, mz = oz + tz * L / 2, wy = W.nearWay(mx + s.nx * 4, mz + s.nz * 4, true), D = clamp(Math.hypot(wy.x - mx, wy.z - mz) - wy.w.w / 2 - .1, 2.6, 3.9), LF = chunk(mx, mz, 'leaf');
      function S(a, y, b, L2, h, d, c, t) { F.box(ox + tx * a + s.nx * b, y, oz + tz * a + s.nz * b, L2, h, d, tx, tz, c, t); }
      for (i = 0; i < Math.floor(D / .3); i++) S(L / 2, .04, .15 + i * .3, L, .1, .27, i % 2 ? wd : lin('#7a5a42'));
      var id = [[0, 0, 3.3], [L, 0, 3.3], [L, D, 2.75], [0, D, 2.75]].map(function (q) { return LF.v(ox + tx * q[0] + s.nx * q[1], q[2], oz + tz * q[0] + s.nz * q[1], 0, 1, 0, cn); }); LF.i.push(id[0], id[2], id[1], id[0], id[3], id[2]);
      S(L / 2, 2.32, D, L, .45, .04, cn);[0, L].forEach(function (a) { S(a, 2.32, D / 2, .04, .5, D, cn); }); for (i = 0; i <= 4; i++) S(.1 + i * (L - .2) / 4, 0, D - .1, .18, 2.75, .18, wt); for (i = 0; i < 5; i++) table(S, 1.5 + i * 2.35, D * .52);
      (function () { var p = [ox + tx * (L * .85) + s.nx * (D + .04), oz + tz * (L * .85) + s.nz * (D + .04)], q = [ox + tx * (L * .3) + s.nx * (D + .04), oz + tz * (L * .3) + s.nz * (D + .04)]; quad(p, 2.36, q, 2.74, s.nx, s.nz, RES); })();
      // balcones del rincón, en el tramo hundido
      [[s, sg ? 0 : s.l - 3.4]].forEach(function (g) { for (var f = 0; f < 4; f++) terrace(e.o, g[0], g[1], g[1] + 3.3, 1.7, gf + f * fh, 1 + f * 0); });
      // contenedores de enfrente, como en la avenida
      (function () { var gr = lin('#3f9a63'), dk = lin('#33363d'), rd = lin('#a5432c'); var g = new T.CylinderGeometry(.42, .82, .55, 18), h = new T.CylinderGeometry(.82, .92, 1.25, 18), m = new T.Matrix4(); m.setPosition(-187, .63, -210.4); chunk(-187, -210, 'flat').add(h, m, gr); m.setPosition(-187, 1.52, -210.4); chunk(-187, -210, 'flat').add(g, m, gr); trunk(-187, -210.4, .9); chunk(-189, -214, 'flat').box(-185.6, .1, -208, 1.7, 1.25, 1.2, .49, .87, dk); chunk(-189, -214, 'flat').box(-185.6, 1.35, -208, 1.8, .14, 1.25, .49, .87, rd); trunk(-185.6, -208, 1); })();
      var t = tex(canvas(1024, 1024, function (g) {
        g.fillStyle = '#edc79c'; g.fillRect(0, 0, 1024, 1024); g.textBaseline = 'middle'; var a, b, x, y;
        g.fillStyle = '#5d5750'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#f3f0ea'; for (a = 0; a < 6; a++) for (b = 0; b < 13; b++) { x = a * 85.3; y = b * 39.4; g.lineWidth = 9; g.strokeRect(x, y, 85.3, 39.4); g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 28, y + 19.7); g.lineTo(x, y + 39.4); g.moveTo(x + 85.3, y); g.lineTo(x + 57, y + 19.7); g.lineTo(x + 85.3, y + 39.4); g.moveTo(x + 28, y + 19.7); g.lineTo(x + 57, y + 19.7); g.stroke(); }
        g.fillStyle = '#f0efeb'; g.fillRect(520, 0, 240, 400); [[534, 12], [642, 12]].forEach(function (q) { for (b = 0; b < 3; b++) { var h = [76, 128, 128][b], yy = q[1] + [0, 88, 228][b]; var k2 = g.createLinearGradient(q[0], yy, q[0] + 104, yy + h); k2.addColorStop(0, '#7d8b8f'); k2.addColorStop(1, '#394449'); g.fillStyle = k2; g.fillRect(q[0], yy, 100, h); } }); g.fillStyle = '#8c8c88'; g.fillRect(634, 200, 5, 30);
        var p = g.createLinearGradient(768, 0, 1024, 220); p.addColorStop(0, '#8a7763'); p.addColorStop(.5, '#a8937a'); p.addColorStop(1, '#6d5c4b'); g.fillStyle = p; g.fillRect(768, 0, 256, 220); g.strokeStyle = '#c9b48c'; g.lineWidth = 16; g.strokeRect(776, 8, 240, 204); g.fillStyle = 'rgba(255,255,255,.35)'; g.save(); g.translate(800, 150); g.rotate(-.18); g.fillRect(0, 0, 150, 6); g.fillRect(30, -40, 90, 4); g.restore();
        g.fillStyle = '#dfddd6'; g.fillRect(768, 224, 256, 200); g.fillStyle = '#4d5a60'; g.fillRect(778, 234, 114, 186); g.fillRect(900, 234, 114, 186); g.fillStyle = '#e4e0d4'; g.fillRect(778, 234, 236, 84); g.strokeStyle = 'rgba(90,80,70,.35)'; g.lineWidth = 1.5; for (b = 0; b < 9; b++) { g.beginPath(); g.moveTo(778, 234 + b * 10); g.lineTo(1014, 234 + b * 10); g.stroke(); }
        g.fillStyle = '#232528'; g.fillRect(0, 520, 600, 116); g.fillStyle = '#f5f1e6'; g.textAlign = 'center'; g.font = 'italic 700 68px "Brush Script MT","Segoe Script","Snell Roundhand",Georgia,serif'; g.fillText('Casa Carmen', 330, 566); g.font = '500 19px Rubik,Arial,sans-serif'; g.fillText('PESCADO FRESCO DE LA LONJA', 330, 614); g.fillStyle = '#d9a93a'; g.beginPath(); for (a = 0; a < 10; a++) { var rr = a % 2 ? 11 : 27, an = a * .6283 - 1.571; g.lineTo(62 + Math.cos(an) * rr, 576 + Math.sin(an) * rr); } g.fill();
        g.fillStyle = '#26282b'; g.fillRect(620, 520, 200, 116); for (a = 0; a < 2; a++) { g.fillStyle = '#f0e9da'; g.font = '700 15px Rubik,Arial,sans-serif'; g.fillText(a ? 'Arroces' : 'Carta', 670 + a * 100, 536); for (b = 0; b < 7; b++) { g.fillStyle = b % 3 ? 'rgba(240,233,218,.55)' : ['#c9552f', '#e0a53a', '#b8432c'][b / 3 | 0]; g.fillRect(634 + a * 100, 550 + b * 11, 40 + (b * 17 + a * 9) % 32, 5); } } g.fillStyle = '#f1f0ec'; g.fillRect(717, 520, 6, 116);
        g.fillStyle = '#f1f0ec'; g.fillRect(0, 640, 700, 60); g.fillStyle = '#3c3f42'; g.font = '700 42px Rubik,Arial,sans-serif'; g.fillText('PAELLAS PARA LLEVAR', 350, 672);
        g.fillStyle = '#dcc49a'; g.fillRect(0, 704, 900, 64); g.fillStyle = '#4b3a26'; g.font = '700 50px Rubik,Arial,sans-serif'; g.fillText('RESTAURANTE CASA CARMEN', 450, 738);
        for (a = 0; a < 32; a++) { g.fillStyle = a % 2 ? '#b9aea0' : '#a3988b'; g.fillRect(a * 32, 836, 33, 188); } g.clearRect(0, 768, 1024, 68); for (a = 0; a < 32; a++) { g.fillStyle = a % 2 ? '#b9aea0' : '#a3988b'; g.fillRect(a * 32, 770, 32, 38); g.beginPath(); g.arc(a * 32 + 16, 807, 16, 0, 3.1416); g.fill(); }
      })); t.anisotropy = 8; var me = new T.Mesh(C.geo(), new T.MeshLambertMaterial({ map: t, side: T.DoubleSide, alphaTest: .5 })); me.receiveShadow = true; me.castShadow = true; me.matrixAutoUpdate = false; scene.add(me);
      // choques: cerramiento, murete y terraza lateral con hueco para entrar
      [[a0, a1, 0, fr, 2.8], [b0, 9.8, fr - .2, fr + .15, 1.2]].forEach(function (r) { var c = [at(r[0], r[2]), at(r[1], r[2]), at(r[1], r[3]), at(r[0], r[3])], xs = c.map(function (q) { return q[0]; }), zs = c.map(function (q) { return q[1]; }), ar = 0; for (var m = 0; m < 4; m++) { var n = (m + 1) % 4; ar += c[m][0] * c[n][1] - c[n][0] * c[m][1]; } if (ar < 0) c.reverse(); var o = { p: [].concat.apply([], c), x0: Math.min.apply(0, xs), x1: Math.max.apply(0, xs), z0: Math.min.apply(0, zs), z1: Math.max.apply(0, zs), h: r[4], i: -1 }; W.bgrid.put(o.x0 - 3, o.z0 - 3, o.x1 + 3, o.z1 + 3, o); });
      W.lamps.push([at(2.6, 1.8)[0], at(2.6, 1.8)[1], 2.5]); W.lamps.push([mx + s.nx * D * .5, mz + s.nz * D * .5, 2.6]); var dr = at(-1.75, 3.6); l[1] = dr[0]; l[2] = dr[1]; l[4] = [dr, at(-1.75, 1), at(3, 4.2), at(-5.5, 4.2), [ox + tx * 4 + s.nx * D * .6, oz + tz * 4 + s.nz * D * .6], [ox + tx * 9 + s.nx * D * .6, oz + tz * 9 + s.nz * D * .6]];
      W.dbg = { c: [cx, cz], n: [nx, nz], D: D };
    }
  };
  var straw = makeUmbrella(['#c4a468', '#b39257']);
  // pérgola blanca del paseo, al final de Potries
  (function () { var F = chunk(-199, -372, 'flat'), c = lin('#e2d6c2'), dx = -.56, dz = -.83; for (var i = 0; i < 5; i++) for (var j = 0; j < 2; j++) { var x = -199 + dx * (i - 2) * 3 + dz * (j ? 2.6 : -2.6), z = -372 + dz * (i - 2) * 3 - dx * (j ? 2.6 : -2.6); if (W.blocked(x, z)) continue; F.box(x, 0, z, .42, 2.8, .42, dx, dz, c); if (i < 4) F.box(x + dx * 1.5, 2.8, z + dz * 1.5, 3.4, .32, .3, dx, dz, c); trunk(x, z, .3); } for (i = -11; i < 12; i++) F.box(-199 + dx * i * .56, 3.1, -372 + dz * i * .56, .1, .16, 6.4, dx, dz, c); })();
  buildArena(); buildSigns(M, chunk, R);
  W.locs = map.loc.map(function (l) { return { n: l[0], x: l[1], z: l[2], k: l[3], t: l[4], m: MENU[l[0]], up: l[5] }; });
  W.locs.forEach(function (l) { if (l.k !== 'rest' && l.k !== 'gel') return; var put2 = 0; for (var r = 5; r < 22 && put2 < 7; r += 3) for (var a = 0; a < 8 && put2 < 7; a++) { var x = l.x + Math.cos(a * .8 + r) * r, z = l.z + Math.sin(a * .8 + r) * r, w = W.nearWay(x, z, true); if (!free(x, z, 1.6) || (w && w.d < w.w.w / 2 + 1.5) || W.ground(x, z) === 3) continue; var ok = true; (l.t || (l.t = [])).forEach(function (q) { if (Math.hypot(q[0] - x, q[1] - z) < 3.4) ok = false; }); if (!ok) continue; l.t.push([x, z]); put(umb[l.k === 'gel' ? 1 : 0], x, z, 1.05, a, 'leaf'); var b = chunk(x, z, 'flat'); b.box(x, .72, z, 1, .06, 1, 1, 0, cSlab); [[.9, 0], [-.9, 0]].forEach(function (q) { b.box(x + q[0], 0, z + q[1], .42, .46, .42, 1, 0, cMetal); b.box(x + q[0] * 1.22, .46, z + q[1], .06, .45, .42, 1, 0, cMetal); }); trunk(x, z, .55); put2++; } });

  // --- mallas por bloque
  var va = vegAtlas(); M.veg = mat({ map: va, alphaTest: .45, side: T.DoubleSide, vertexColors: true }); var vd = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: va, alphaTest: .45, side: T.DoubleSide });
  function viento(s, f) { s.uniforms.vt = W.seaU.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float vt;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat vh=max(0.,position.y),vp=instanceMatrix[3].x*.13+instanceMatrix[3].z*.09,vk=' + f + ';transformed.xz+=vec2(sin(vt*1.15+vp)+.4*sin(vt*2.7+vp*2.),cos(vt*.9+vp))*vk;transformed.y+=sin(vt*2.3+vp+position.x*1.7+position.z*1.3)*vk*.35*min(1.,length(position.xz));\n#endif\n'); }
  M.veg.onBeforeCompile = function (s) { viento(s, 'min(.11,vh*vh*.0035+vh*.014)'); s.fragmentShader = s.fragmentShader.replace('gl_FrontFacing', 'true'); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat vz=1./gl_FragCoord.w;if(vz<5.6&&fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.98,78.23)))*43758.5)>(vz-4.2)/1.4)discard;'); };
  var VG = { orange: cards('orange', 31), bush: cards('bush', 12), tree: cards('tree', 57), palm: palmGeo(), tuft: tuftGeo(), wash: washGeo() };
  M.wash = mat({ map: washTex(), alphaTest: .45, side: T.DoubleSide, vertexColors: true }); var vdw = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: M.wash.map, alphaTest: .45, side: T.DoubleSide });
  M.hedge = mat({ vertexColors: true, map: tex(canvas(512, 512, function (g) { g.fillStyle = '#2b3d22'; g.fillRect(0, 0, 512, 512); for (var i = 0; i < 9000; i++) { g.fillStyle = ['#33482a', '#456035', '#587643', '#3b5430', '#6c8a50'][i % 5]; g.save(); g.translate(Math.random() * 512, Math.random() * 512); g.rotate(Math.random() * 6.3); g.fillRect(-6, -2.4, 12, 5); g.restore(); } }), true) });
  W.chunks = []; W.veg = [];
  Object.keys(chunks).forEach(function (key) {
    var c = chunks[key], o = new T.Group(); Object.keys(c.b).forEach(function (m) { if (!c.b[m].i.length) return; var g = c.b[m].geo(); if (m === 'fac') g.setAttribute('aL', new T.Float32BufferAttribute(c.b[m].l, 2)); var me = new T.Mesh(g, M[m]); if (m === 'glass') me.renderOrder = 2; me.receiveShadow = m !== 'rail'; me.castShadow = m === 'fac' || m === 'flat' || m === 'tile' || m === 'leaf' || m === 'rail'; me.matrixAutoUpdate = false; o.add(me); });
    Object.keys(c.t).forEach(function (k) { var L = c.t[k], g = VG[k], g2 = new T.BufferGeometry(); g2.index = g.index; g2.attributes = g.attributes; g2.boundingSphere = new T.Sphere(new T.Vector3(c.x, 4, c.z), CH * .75); var im = new T.InstancedMesh(g2, k === 'wash' ? M.wash : M.veg, L.length), m4 = new T.Matrix4(); L.forEach(function (t, i) { m4.compose(new T.Vector3(t[0], t[1], t[2]), qt.setFromAxisAngle(up, t[5]), new T.Vector3(t[3], t[4], t[3])); im.setMatrixAt(i, m4); im.setColorAt(i, t[6]); }); im.castShadow = k !== 'tuft'; im.receiveShadow = false; im.customDepthMaterial = k === 'wash' ? vdw : vd; im.userData.k = k; o.add(im); W.veg.push([c.x, c.z, im]); });
    o.userData = { x: c.x, z: c.z }; scene.add(o); W.chunks.push(o);
  }); chunks = null;
  // hierba alrededor del jugador, con el color de la foto
  W.grass = new T.InstancedMesh(VG.tuft, M.veg, 700); W.grass.frustumCulled = false; W.grass.setColorAt(0, white); W.grass.count = 0; scene.add(W.grass);
  // montañas al oeste
  var mb = new Buf(), mc = lin('#7f8f8a'); for (i = 0; i <= 60; i++) { var a0 = Math.PI * .56 + i / 60 * Math.PI * .92, rr = 3300, hm = 90 + Math.abs(Math.sin(i * .31) * 230 + Math.sin(i * .83 + 1) * 110 + Math.sin(i * 1.9) * 40); mb.v(Math.cos(a0) * rr, -10, Math.sin(a0) * rr * -1, 0, 1, 0, mc); mb.v(Math.cos(a0) * rr, hm, Math.sin(a0) * rr * -1, 0, 1, 0, mc); if (i) mb.i.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }
  W.mount = new T.Mesh(mb.geo(), new T.MeshBasicMaterial({ color: 0x9fb0b8, side: T.DoubleSide, fog: false })); scene.add(W.mount);
  // halos de farola
  var lg = new T.BufferGeometry(), lp = []; W.lamps.forEach(function (l) { lp.push(l[0], l[2] || 5.6, l[1]); }); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3));
  W.lampPts = new T.Points(lg, new T.PointsMaterial({ size: 5, map: tex(glow('255,214,150')), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 })); W.lampPts.frustumCulled = false; scene.add(W.lampPts);
  // charcos de luz en el suelo
  var pg = new T.PlaneGeometry(13, 13); pg.rotateX(-Math.PI / 2); W.pools = new T.InstancedMesh(pg, new T.MeshBasicMaterial({ map: tex(glow('255,205,140')), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 }), 60); W.pools.frustumCulled = false; W.pools.renderOrder = 2; scene.add(W.pools);


  // --- minimapa sobre la foto aérea
  W.mini = canvas(1560, 1293, function (g, w, h) { g.fillStyle = '#17384f'; g.fillRect(0, 0, w, h); var s = w / 2390; g.setTransform(s, 0, 0, h / 1980, 0, 0); map.ot.forEach(function (t) { g.drawImage(tiles[t], (+t[1]) * 600, (+t[0]) * 490, 601, 491); }); g.fillStyle = 'rgba(255,250,240,.16)'; g.fillRect(0, 0, 2390, 1980); });
  W.tiles = tiles; var mg = W.mini.getContext('2d'), mx = W.mini.width / (B0[1] - B0[0]), mz = W.mini.height / (B0[3] - B0[2]); W.ms = mx;
  mg.setTransform(mx, 0, 0, mz, -B0[0] * mx, -B0[2] * mz); mg.lineCap = mg.lineJoin = 'round';
  function path(w) { mg.beginPath(); for (var i = 0; i < w.p.length; i += 2) mg[i ? 'lineTo' : 'moveTo'](w.p[i], w.p[i + 1]); mg.stroke(); }
  map.w.forEach(function (w) { mg.strokeStyle = 'rgba(60,52,46,.75)'; mg.lineWidth = w.w + 3.5; if (w.t !== 2) path(w); }); map.w.forEach(function (w) { mg.strokeStyle = ['#fffdf7', '#f2c9ae', '#c2a878', '#77727a'][w.t]; mg.lineWidth = w.w + .5; path(w); });
  W.parks = []; map.w.forEach(function (w) { if (w.t !== 0 || w.rb || w.o || w.w < 4.5) return; for (var s = 12; s < w.len - 12; s += 5.9) { if (R() > .5) continue; var p = W.wayAt(w, s), sd = R() < .5 ? 1 : -1, off = w.w >= 8.4 ? w.w / 2 - .55 : w.w / 2 + .35, x = p.x - p.dz * sd * off, z = p.z + p.dx * sd * off; if (nearCross(x, z, 13) || !free(x, z, 1) || !free(x + p.dx * 1.6, z + p.dz * 1.6, 1) || !free(x - p.dx * 1.6, z - p.dz * 1.6, 1) || A_trunk(x, z)) continue; W.parks.push({ x: x, z: z, h: Math.atan2(p.dx * sd, p.dz * sd), s: Math.floor(R() * 1e6) }); } });
  function A_trunk(x, z) { var L = W.trunks.at(x, z); for (var i = 0; i < L.length; i++) if (Math.hypot(L[i].x - x, L[i].z - z) < 2.4) return true; return false; }
  progress(1); done();
};
function glow(rgb) { return canvas(64, 64, function (g) { var q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(' + rgb + ',1)'); q.addColorStop(.25, 'rgba(' + rgb + ',.45)'); q.addColorStop(1, 'rgba(' + rgb + ',0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }); }

// ---------- modelos sencillos ----------
function makePalm() {
  var B = new Buf(), tr = lin('#8f7455'), l1 = lin('#5f8f3c'), l2 = lin('#3f6f30'), H = 6.2, i, j;
  for (i = 0; i <= 5; i++) for (j = 0; j < 6; j++) { var a = j / 6 * 6.283, r = .24 - i * .02 + (i === 0 ? .12 : 0); B.v(Math.cos(a) * r + Math.sin(i * .35) * .22, i / 5 * H, Math.sin(a) * r, Math.cos(a), 0, Math.sin(a), i % 2 ? tr : tr.clone().multiplyScalar(.85)); if (i) { var p = (i - 1) * 6 + j, q = (i - 1) * 6 + (j + 1) % 6; B.i.push(p, p + 6, q, q, p + 6, q + 6); } }
  var ox = Math.sin(5 * .35) * .22;
  for (i = 0; i < 13; i++) { var a2 = i / 13 * 6.283 * 2.02, el = i % 2 ? .75 : .15, dx = Math.cos(a2), dz = Math.sin(a2), prev = null; for (j = 0; j <= 4; j++) { var t = j / 4, rr = t * 2.9, y = H + Math.sin(t * 2.5 + (el - .4) * .4) * (1.1 * el + .35) - t * t * (2.2 - el), w = Math.sin(t * 2.7 + .35) * .42 + .03, c = j % 2 ? l1 : l2; var L = B.v(ox + dx * rr - dz * w, y - .22 * w, dz * rr + dx * w, 0, 1, 0, c), M = B.v(ox + dx * rr, y + .1, dz * rr, 0, 1, 0, l1), N = B.v(ox + dx * rr + dz * w, y - .22 * w, dz * rr - dx * w, 0, 1, 0, c); if (prev) { B.i.push(prev[0], prev[1], M, prev[0], M, L, prev[1], prev[2], N, prev[1], N, M); } prev = [L, M, N]; } }
  return B.geo();
}
function makeTree(cols, trunk, th, r, fruit) {
  var B = new Buf(), m = new T.Matrix4(), g = new T.CylinderGeometry(.12, .2, th + .6, 5); m.makeTranslation(0, th / 2 + .2, 0); B.add(g, m, lin(trunk));
  var s = new T.IcosahedronGeometry(r, 1), P = s.attributes.position, i; for (i = 0; i < P.count; i++) { var x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + Math.sin(x * 5 + y * 3) * .09 + Math.cos(z * 6 - y * 2) * .08; P.setXYZ(i, x * k, y * k * .82, z * k); } s.computeVertexNormals();
  // normales esféricas = copa suave
  var N = s.attributes.normal; for (i = 0; i < P.count; i++) { var v = new T.Vector3(P.getX(i), P.getY(i) + .3, P.getZ(i)).normalize(); N.setXYZ(i, v.x, v.y, v.z); }
  m.makeTranslation(0, th + r * .7, 0); B.add(s, m, lin(cols[0])); if (!fruit) { m.makeScale(.72, .68, .72); m.setPosition(r * .55, th + r * 1.35, r * .2); B.add(s, m, lin(cols[1])); }
  if (fruit) { var o = new T.OctahedronGeometry(.13, 0); for (i = 0; i < 9; i++) { var a = i * 2.4, e = (i % 5) / 5 - .25; m.makeTranslation(Math.cos(a) * r * Math.cos(e), th + r * .7 + Math.sin(e) * r * .8, Math.sin(a) * r * Math.cos(e)); B.add(o, m, lin('#f58a1f')); } }
  return B.geo();
}
function makeTuft() { var B = new Buf(), c = lin('#9aa861'), d = lin('#6f8447'); for (var i = 0; i < 7; i++) { var a = i * .9, x = Math.cos(a), z = Math.sin(a); var p = B.v(-z * .07, 0, x * .07, 0, 1, 0, d), q = B.v(z * .07, 0, -x * .07, 0, 1, 0, d), r = B.v(x * .45, .75, z * .45, 0, 1, 0, c); B.i.push(p, q, r); } return B.geo(); }
function makeLamp() { var B = new Buf(), c = lin('#7d8488'), w = lin('#fff3d6'); B.box(0, 0, 0, .14, 5.6, .14, 1, 0, c); B.box(0, 5.5, .75, .1, .1, 1.6, 1, 0, c); B.box(0, 5.42, 1.5, .3, .1, .7, 1, 0, w, c); B.box(0, 0, 0, .3, .5, .3, 1, 0, c); return B.geo(); }
function makeUmbrella(cs) { var B = new Buf(), a = lin(cs[0]), b = lin(cs[1]), n = 10; B.box(0, 0, 0, .06, 2.2, .06, 1, 0, lin('#e8e4da')); for (var i = 0; i < n; i++) { var p = i / n * 6.283, q = (i + 1) / n * 6.283, c = i % 2 ? a : b, r = 1.35; var x = B.v(0, 2.45, 0, 0, 1, 0, c), y = B.v(Math.cos(p) * r, 1.95, Math.sin(p) * r, Math.cos(p) * .4, .9, Math.sin(p) * .4, c), z = B.v(Math.cos(q) * r, 1.95, Math.sin(q) * r, Math.cos(q) * .4, .9, Math.sin(q) * .4, c); B.i.push(x, z, y); } return B.geo(); }

// ---------- rótulos: urbanizaciones, locales y placas de calle ----------
function buildSigns(M, chunk, R) {
  var map = W.map, names = [], idx = {}, i;
  map.b.forEach(function (b) { if (b[2] && idx['b' + b[2]] === undefined) { idx['b' + b[2]] = names.length; names.push([b[2], 0]); } });
  map.loc.forEach(function (l) { idx['l' + l[0]] = names.length; names.push([l[0], l[3]]); });
  var st = []; map.w.forEach(function (w) { if (w.n && w.t !== 3 && idx['s' + w.n] === undefined) { idx['s' + w.n] = names.length; st.push(w.n); names.push([w.n, 'st']); } });
  var cols = 4, rowH = 40, rows = Math.ceil(names.length / cols), H = 2048; if (rows * rowH > H) rowH = Math.floor(H / rows);
  var skin = { rest: ['#b5402b', '#fff6e4'], gel: ['#1d7f9c', '#fff6e4'], bar: ['#4a3323', '#ffe6b5'], info: ['#e0a11b', '#2b2017'], sos: ['#f7f3ea', '#c22a22'], kart: ['#2d2a32', '#ffc93c'], camp: ['#3d7a4a', '#fff6e4'], sport: ['#2c6e63', '#fff6e4'], farm: ['#f7f3ea', '#1f8a4c'], st: ['#23549c', '#ffffff'], 0: ['#f6efe0', '#3b3128'] };
  var c = canvas(2048, H, function (g) { g.textBaseline = 'middle'; names.forEach(function (n, i) { var x = (i % cols) * 512, y = Math.floor(i / cols) * rowH, s = skin[n[1]] || skin[0]; if (n[0] === 'Casa Carmen') s = ['#dcc49a', '#4b3a26']; g.fillStyle = s[0]; g.fillRect(x, y, 512, rowH); g.fillStyle = s[1]; var fs = rowH * .72; do { g.font = '700 ' + fs + 'px "Rubik",sans-serif'; fs -= 1; } while (g.measureText(n[0]).width > 480); n[2] = Math.min(1, (g.measureText(n[0]).width + 34) / 512); g.fillText(n[0], x + 17, y + rowH * .54); }); });
  var t = tex(c); M.sign = new T.MeshLambertMaterial({ map: t, vertexColors: true, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .12 }); W.signMat = M.sign;
  var white = lin('#ffffff');
  function plate(k, x, y, z, dx, dz, h) { var n = names[k], w = 512 / rowH * h * n[2], B = chunk(x, z, 'sign'), u = (k % cols) / cols, v = 1 - Math.floor(k / cols) * rowH / H, nx = dz, nz = -dx; var P = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(function (q) { return B.v(x + dx * q[0] * w / 2, y + q[1] * h, z + dz * q[0] * w / 2, nx, 0, nz, white, u + (q[0] < 0 ? n[2] / cols - .0005 : .0005), v - (q[1] ? .0004 : rowH / H - .0004)); }); B.i.push(P[0], P[2], P[1], P[0], P[3], P[2]); return w; }
  function onWall(o, k, h, y, px, pz) { // pared más larga que mira hacia (px,pz) o a la calle
    var best = null, bs = -1e9; o.e.forEach(function (e) { var mx = e.x + e.dx * e.l / 2, mz = e.z + e.dz * e.l / 2, tx = px, tz = pz; if (tx === undefined) { var w = W.nearWay(mx + e.nx * 8, mz + e.nz * 8); if (!w) return; tx = w.x; tz = w.z; } var d = Math.hypot(tx - mx, tz - mz), s = ((tx - mx) * e.nx + (tz - mz) * e.nz) / (d || 1) * 14 + Math.min(e.l, 16) - d * .3; if (e.l > 3 && s > bs) { bs = s; best = e; } }); if (!best) return;
    var wd = 512 / rowH * h * names[k][2]; if (wd > best.l * .92) h *= best.l * .92 / wd; plate(k, best.x + best.dx * best.l / 2 + best.nx * .14, y, best.z + best.dz * best.l / 2 + best.nz * .14, best.dx, best.dz, h);
  }
  W.blds.forEach(function (o) { if (!o.n) return; var tall = o.h > 14; onWall(o, idx['b' + o.n], tall ? 1.15 : .8, tall ? o.h - .55 : Math.max(2.3, o.h - 1)); });
  map.loc.forEach(function (l) { if (W.special[l[0]]) return W.special[l[0]](plate, idx['l' + l[0]], l); var k = idx['l' + l[0]], best = null, bd = 26; W.blds.forEach(function (o) { var h = W.inPoly(o.p, l[1], l[2]) ? 0 : Math.hypot(clamp(l[1], o.x0, o.x1) - l[1], clamp(l[2], o.z0, o.z1) - l[2]); if (h < bd) { bd = h; best = o; } }); if (best && l[3] !== 'kart' && l[3] !== 'camp' && l[3] !== 'sport') { var w = W.nearWay(l[1], l[2]); onWall(best, k, 1.05, 2.75, l[3] === 'gel' && l[2] < 100 ? 25 : w ? w.x : undefined, l[3] === 'gel' && l[2] < 100 ? 14 : w ? w.z : undefined); } else { var B = chunk(l[1], l[2], 'flat'), pc = lin('#6b625a'), wd = plate(k, l[1], 3, l[2], 1, 0, 1.3); plate(k, l[1], 3, l[2] + .12, -1, 0, 1.3); B.box(l[1] - wd / 2 + .3, 0, l[2] + .06, .16, 3, .1, 1, 0, pc); B.box(l[1] + wd / 2 - .3, 0, l[2] + .06, .16, 3, .1, 1, 0, pc); } });
  // placas con el nombre real de la calle en los cruces
  var post = lin('#8a9298'); map.N.forEach(function (n, i) { var A = W.adj[i]; if (!A || A.length < 3) return; var seen = {}, L = []; A.forEach(function (e) { var w = map.w[e.w]; if (w && w.n && idx['s' + w.n] !== undefined && !seen[w.n]) { seen[w.n] = 1; var b = map.N[e.to]; L.push([w.n, (b[0] - n[0]) / e.l, (b[1] - n[1]) / e.l, w.w]); } }); if (L.length < 2) return; var a = L[0], b = L[1], x = n[0] + (a[1] + b[1]) * 5.6, z = n[1] + (a[2] + b[2]) * 5.6, s = Math.hypot(a[1] + b[1], a[2] + b[2]); if (s < .5 || s > 1.9) return; var nw = W.nearWay(x, z, true); if (nw && nw.d < nw.w.w / 2 + .4) return; if (W.push(x, z, .5).on) return; chunk(x, z, 'flat').box(x, 0, z, .09, 3.05, .09, 1, 0, post); L.slice(0, 2).forEach(function (l, j) { plate(idx['s' + l[0]], x, 2.45 + j * .34, z, l[1], l[2], .3); plate(idx['s' + l[0]], x, 2.45 + j * .34, z, -l[1], -l[2], .3); }); });
}

// ---------- cielo, sol y hora ----------
W.sky = function (scene) {
  W.skyU = { top: { value: new T.Color() }, hor: { value: new T.Color() }, sun: { value: new T.Vector3() }, sunC: { value: new T.Color() }, night: { value: 0 }, t: { value: 0 } };
  var m = new T.Mesh(new T.SphereGeometry(3900, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: W.skyU,
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: 'precision highp float;varying vec3 d;uniform vec3 top,hor,sun,sunC;uniform float night,t;float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
      'void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(y,.55));float s=max(dot(v,sun),0.);c+=sunC*(pow(s,900.)*4.+pow(s,14.)*.22);' +
      'if(v.y>.02){vec2 q=v.xz/(v.y+.12)*1.5+t*.004;float k=n(q)*.55+n(q*2.3)*.28+n(q*5.)*.17;k=smoothstep(.56,.86,k)*smoothstep(.02,.25,v.y);c=mix(c,mix(vec3(1.),sunC+hor,.35)*(1.-night*.85),k*.55);vec2 g=floor(v.xz/(v.y+.3)*170.);float st=step(.9975,h(g))*night;c+=st*.8*(1.-k);}' +
      'gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = -5; scene.add(m); W.skyM = m;
  W.hemi = new T.HemisphereLight(0xffffff, 0x998866, .6); scene.add(W.hemi);
  W.sun = new T.DirectionalLight(0xffffff, 1); W.sun.shadow.mapSize.set(2048, 2048); var c = W.sun.shadow.camera; c.left = c.bottom = -78; c.right = c.top = 78; c.near = 10; c.far = 420; W.sun.shadow.bias = -.0006; W.sun.shadow.normalBias = .25; scene.add(W.sun); scene.add(W.sun.target);
  scene.fog = new T.Fog(0xffffff, 120, 760);
};
var KEYS = [ // hora, cenit, horizonte, luz, intensidad sol, intensidad cielo
  [0, '#070d22', '#16233f', '#8fa8d8', .16, .30], [5.6, '#0f1b3a', '#3a3f5e', '#8fa8d8', .14, .30], [6.8, '#3a62a0', '#f3a877', '#ffb27a', .75, .5], [8.5, '#3f78b4', '#c9d6dc', '#ffe9cc', 1.75, .62], [13, '#356fb0', '#c2d5df', '#fff3e0', 2.0, .7], [17.8, '#3d74ac', '#d3d3cb', '#ffdba6', 1.75, .6], [20, '#3c5590', '#f79a5c', '#ff9d5c', .85, .5], [21, '#1b2a55', '#77586c', '#c08a9a', .25, .38], [22, '#0a1230', '#1c2847', '#8fa8d8', .16, .31], [24, '#070d22', '#16233f', '#8fa8d8', .16, .30]];
W.setTime = function (h, focus, t) {
  var i = 1; while (KEYS[i][0] < h) i++; var a = KEYS[i - 1], b = KEYS[i], k = (h - a[0]) / (b[0] - a[0]);
  function mix(j) { return lin(a[j]).lerp(lin(b[j]), k); }
  var top = mix(1), hor = mix(2), sc = mix(3), si = lerp(a[4], b[4], k), hi = lerp(a[5], b[5], k), night = clamp(h > 12 ? (h - 20.2) / 1 : (6.8 - h) / 1, 0, 1); W.night = night;
  var day = h > 6 && h < 21, ph = day ? (h - 6) / 15 * Math.PI : ((h + 3) % 24) / 9 * Math.PI, s = W.skyU.sun.value; s.set(Math.cos(ph) * .85, Math.max(.09, Math.sin(ph)), .38).normalize();
  W.skyU.top.value.copy(top); W.skyU.hor.value.copy(hor); W.skyU.sunC.value.copy(sc).multiplyScalar(day ? 1 : .35); W.skyU.night.value = night; W.skyU.t.value = t;
  W.sun.color.copy(sc); W.sun.intensity = si; var hl = Math.hypot(s.x, s.z) || 1, rx = s.z / hl, rz = -s.x / hl, ux = -s.y * s.x / hl, uz = -s.y * s.z / hl, tx = 156 / W.sun.shadow.mapSize.x, pa = Math.round((focus.x * rx + focus.z * rz) / tx) * tx, pb = Math.round((focus.x * ux + focus.z * uz) / tx) * tx, fx = rx * pa + ux * pb / (s.y * s.y), fz = rz * pa + uz * pb / (s.y * s.y); W.sun.position.set(fx + s.x * 200, s.y * 200, fz + s.z * 200); W.sun.target.position.set(fx, 0, fz);
  W.hemi.color.copy(top).lerp(white1, .55); W.hemi.groundColor.copy(hor).multiplyScalar(.55); W.hemi.intensity = hi;
  W.scene.fog.color.copy(hor); W.seaU.fogC.value.copy(hor); W.seaU.sky.value.copy(top).lerp(hor, .45); W.seaU.sunC.value.copy(sc).multiplyScalar(day ? 1 : .3); W.seaU.sun.value.copy(s); W.seaU.t.value = t; W.seaU.day.value = lerp(.12, 1, 1 - night); W.seaU.fogN.value = W.scene.fog.near; W.seaU.fogF.value = W.scene.fog.far;
  W.mount.material.color.copy(hor).lerp(lin('#4d6470').multiplyScalar(1 - night * .9), .38);
  W.facU.nt.value = night; if (W.rojoN) { W.rojoN.visible = night > .05; W.rojoN.material.opacity = night; } W.signMat.emissiveIntensity = .1 + night * .6; W.lampPts.material.opacity = night * .9; W.pools.material.opacity = night * .55; W.pools.visible = night > .02; W.lampPts.visible = night > .02;
};
var white1 = new T.Color(1, 1, 1), poolT = 0;
W.update = function (px, pz, far) {
  for (var i = 0; i < W.chunks.length; i++) { var c = W.chunks[i]; c.visible = Math.hypot(c.userData.x - px, c.userData.z - pz) < far + 110; }
  var tf = Math.min(far, W.lowVeg ? 210 : 380); for (i = 0; i < W.veg.length; i++) { var v = W.veg[i], d = Math.hypot(v[0] - px, v[1] - pz); v[2].visible = d < (v[2].userData.k === 'tuft' ? 170 : v[2].userData.k === 'palm' ? far : tf) + 60; }
  // hierba cercana
  var gx = Math.floor(px / 5), gz = Math.floor(pz / 5);
  if (gx !== W.ggx || gz !== W.ggz) {
    W.ggx = gx; W.ggz = gz; var n = 0, m = new T.Matrix4(), q = new T.Quaternion(), u = new T.Vector3(0, 1, 0), C = new T.Color(), S = 1.7, rad = W.lowVeg ? 9 : 16;
    for (var a = -rad; a <= rad && n < 700; a++) for (var b = -rad; b <= rad && n < 700; b++) { var ix = Math.round(px / S) + a, iz = Math.round(pz / S) + b, h = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5; h -= Math.floor(h); var h2 = (h * 57.3) % 1, x = (ix + h - .5) * S, z = (iz + h2 - .5) * S, p = W.photo(x, z); if (2 * p[1] - p[0] - p[2] < 9 || p[2] > p[1] - 6 || W.ground(x, z) > 2) continue; var w = W.nearWay(x, z); if (w && w.d < w.w.w / 2 + 2.6 || W.blocked(x, z) || W.campZone(x, z) || W.sinHierba(x, z)) continue; var sc = .45 + h * .6; m.compose(new T.Vector3(x, 0, z), q.setFromAxisAngle(u, h * 6), new T.Vector3(sc, sc * (.6 + h2 * .7), sc)); W.grass.setMatrixAt(n, m); C.setRGB(clamp(p[0] / 118, .4, 1), clamp(p[1] / 112, .5, 1.1), clamp(p[2] / 125, .35, .9)); W.grass.setColorAt(n++, C); }
    W.grass.count = n; W.grass.instanceMatrix.needsUpdate = true; W.grass.instanceColor.needsUpdate = true;
  }
  if (W.night > .02 && --poolT < 0) { poolT = 20; var L = [], m = new T.Matrix4(), n = 0; W.lamps.forEach(function (l) { var d = Math.hypot(l[0] - px, l[1] - pz); if (d < 150) L.push([d, l]); }); L.sort(function (a, b) { return a[0] - b[0]; }); for (i = 0; i < Math.min(60, L.length); i++) { m.makeTranslation(L[i][1][0], W.height(L[i][1][0], L[i][1][1]) + .15, L[i][1][1]); W.pools.setMatrixAt(n++, m); } W.pools.count = n; W.pools.instanceMatrix.needsUpdate = true; }
};
