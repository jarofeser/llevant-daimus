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

function facades() {
  // 4×4 vanos por textura; devuelve pares color / luces nocturnas
  function make(paint) {
    var lit = canvas(512, 512, function (g) { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); }), lg = lit.getContext('2d');
    var c = canvas(512, 512, function (g) {
      g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); speckle(g, 512, 512, 2500, ['rgba(120,100,80,.06)', 'rgba(255,255,255,.3)'], 2);
      for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { g.save(); g.translate(i * 128, j * 128); lg.save(); lg.translate(i * 128, j * 128); paint(g, lg, i, j); g.restore(); lg.restore(); }
    });
    return [tex(c, true), tex(lit, true)];
  }
  function glass(g, x, y, w, h) { var q = g.createLinearGradient(x, y, x + w, y + h); q.addColorStop(0, '#5d7884'); q.addColorStop(.5, '#a9c0c6'); q.addColorStop(1, '#4e6670'); g.fillStyle = q; g.fillRect(x, y, w, h); }
  return {
    apt: make(function (g, l, i, j) {
      g.fillStyle = 'rgba(70,60,55,.28)'; g.fillRect(8, 18, 112, 110);
      glass(g, 18, 28, 92, 88); g.strokeStyle = '#f4f2ec'; g.lineWidth = 4; g.strokeRect(18, 28, 46, 88); g.strokeRect(64, 28, 46, 88);
      if ((i * 3 + j * 5) % 7 < 2) { g.fillStyle = '#e9e4d8'; g.fillRect(20, 30, 88, 40); g.fillStyle = 'rgba(0,0,0,.08)'; for (var k = 0; k < 8; k++) g.fillRect(20, 33 + k * 5, 88, 1); }
      if ((i * 5 + j * 3) % 8 < 3) { l.fillStyle = i % 2 ? '#ffd48a' : '#ffe9c0'; l.fillRect(20, 30, 88, 84); }
    }),
    villa: make(function (g, l, i, j) {
      if ((i + j) % 4 === 3) return;
      g.fillStyle = '#e6dfd0'; g.fillRect(34, 30, 60, 66); glass(g, 40, 36, 48, 54); g.strokeStyle = '#fbfaf5'; g.lineWidth = 4; g.strokeRect(40, 36, 48, 54); g.beginPath(); g.moveTo(64, 36); g.lineTo(64, 90); g.stroke();
      g.fillStyle = ['#3f6d5b', '#7a4b32', '#2f5d86', '#5e6b4a'][(i + 2 * j) % 4]; g.fillRect(22, 34, 14, 58); g.fillRect(92, 34, 14, 58);
      g.fillStyle = '#c9bfae'; g.fillRect(30, 94, 68, 5);
      if ((i * 5 + j * 3) % 8 < 3) { l.fillStyle = '#ffd48a'; l.fillRect(40, 36, 48, 54); }
    }),
    shop: make(function (g, l, i, j) {
      g.fillStyle = '#4b4742'; g.fillRect(4, 16, 120, 112); glass(g, 10, 34, 108, 90);
      g.fillStyle = ['#c8532f', '#1f6f8b', '#e0a030', '#2f7d5a'][(i + j) % 4]; g.fillRect(4, 14, 120, 20); g.fillStyle = 'rgba(255,255,255,.75)'; for (var k = 0; k < 6; k++) g.fillRect(8 + k * 20, 14, 10, 20);
      g.strokeStyle = '#d8d3c8'; g.lineWidth = 3; g.strokeRect(10, 34, 54, 90); g.strokeRect(64, 34, 54, 90);
      if ((i + j) % 3) { l.fillStyle = '#ffdf9f'; l.fillRect(12, 36, 104, 86); }
    }),
    ind: make(function (g, l, i, j) {
      g.fillStyle = 'rgba(60,70,80,.13)'; for (var k = 0; k < 16; k++) g.fillRect(k * 8, 0, 3, 128);
      if (j === 1) { glass(g, 10, 40, 108, 30); g.strokeStyle = '#dde'; g.lineWidth = 3; for (k = 0; k < 4; k++) g.strokeRect(10 + k * 27, 40, 27, 30); }
      if (j === 3 && i === 1) { g.fillStyle = '#8d959b'; g.fillRect(8, 20, 112, 108); g.fillStyle = 'rgba(0,0,0,.12)'; for (k = 0; k < 11; k++) g.fillRect(8, 20 + k * 10, 112, 2); }
    })
  };
}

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
  var N = W.map.N, s = W.nearNode(ax, az), e = W.nearNode(bx, bz), dist = {}, prev = {}, open = [[0, s]]; dist[s] = 0;
  while (open.length) {
    var m = 0; for (var i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i;
    var u = open.splice(m, 1)[0][1]; if (u === e) break; var A = W.adj[u];
    for (i = 0; i < A.length; i++) { var v = A[i].to, nd = dist[u] + A[i].l + (A[i].wrong ? A[i].l * 3 : 0); if (dist[v] === undefined || nd < dist[v] - .01) { dist[v] = nd; prev[v] = u; open.push([nd + Math.hypot(N[v][0] - N[e][0], N[v][1] - N[e][1]), v]); } }
  }
  var R = [[bx, bz]], c = e; while (c !== undefined) { R.push([N[c][0], N[c][1]]); c = prev[c]; } R.reverse(); return R;
};

// índice del primer punto de la ruta que queda por delante
W.onPath = function (R, x, z) { var b = 0, bd = Math.hypot(R[0][0] - x, R[0][1] - z) - .5; for (var i = 1; i < Math.min(R.length, 14); i++) { var p = R[i - 1], q = R[i], dx = q[0] - p[0], dz = q[1] - p[1], l = dx * dx + dz * dz || 1, t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / l, 0, 1), d = Math.hypot(p[0] + dx * t - x, p[1] + dz * t - z); if (d < bd) { bd = d; b = i; } } return b; };

// ---------- construcción ----------
W.build = function (map, groundImg, scene, done, progress) {
  W.map = map; W.scene = scene;
  var R = rng(4242), CH = 180, chunks = {}, i, j, k;
  var F = facades(), M = {};
  function mat(o) { var m = new T.MeshLambertMaterial(o); return m; }
  ['apt', 'villa', 'shop', 'ind'].forEach(function (n) { M[n] = mat({ map: F[n][0], emissiveMap: F[n][1], emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true }); });
  M.flat = mat({ vertexColors: true });
  M.leaf = mat({ vertexColors: true, side: T.DoubleSide });
  W.nightMats = [M.apt, M.villa, M.shop];
  function chunk(x, z, m) { var key = Math.floor(x / CH) + ',' + Math.floor(z / CH), c = chunks[key] || (chunks[key] = { x: (Math.floor(x / CH) + .5) * CH, z: (Math.floor(z / CH) + .5) * CH, b: {} }); return c.b[m] || (c.b[m] = new Buf()); }

  // --- suelo: imagen de clases → color
  var gw = groundImg.width, gh = groundImg.height; W.gw = gw; W.gh = gh; W.gs = (map.box[1] - map.box[0]) / gw;
  var gc = canvas(gw, gh, function (g) { g.imageSmoothingEnabled = false; g.drawImage(groundImg, 0, 0); }), g2 = gc.getContext('2d'), id = g2.getImageData(0, 0, gw, gh), D = id.data; W.gd = new Uint8Array(gw * gh);
  var gcol = GCOL.map(function (h) { var c = new T.Color(h); return [c.r * 255, c.g * 255, c.b * 255]; });
  for (i = 0; i < gw * gh; i++) { k = Math.min(7, D[i * 4]); W.gd[i] = k; var q = gcol[k], nn = (Math.random() - .5) * 14; D[i * 4] = q[0] + nn; D[i * 4 + 1] = q[1] + nn; D[i * 4 + 2] = q[2] + nn; D[i * 4 + 3] = 255; }
  g2.putImageData(id, 0, 0);
  // sombras suaves y líneas pintadas sobre el suelo
  var sx = gw / (map.box[1] - map.box[0]), sz = gh / (map.box[3] - map.box[2]);
  g2.setTransform(sx, 0, 0, sz, -map.box[0] * sx, -map.box[2] * sz);
  W.mini = canvas(Math.round(gw / 1.7), Math.round(gh / 1.7), function (g, w, h) { g.drawImage(gc, 0, 0, w, h); g.fillStyle = 'rgba(255,250,240,.25)'; g.fillRect(0, 0, w, h); });
  g2.fillStyle = 'rgba(40,30,40,.20)'; g2.filter = 'none';
  map.b.forEach(function (b) { var P = b[3], h = Math.min(9, b[0] * .9); g2.beginPath(); for (var i = 0; i < P.length; i += 2) g2[i ? 'lineTo' : 'moveTo'](P[i] - h * .5, P[i + 1] - h * .35); g2.fill(); g2.beginPath(); for (i = 0; i < P.length; i += 2) g2[i ? 'lineTo' : 'moveTo'](P[i], P[i + 1]); g2.lineWidth = 3; g2.strokeStyle = 'rgba(40,30,40,.13)'; g2.closePath(); g2.stroke(); });
  var gt = new T.CanvasTexture(gc); gt.encoding = T.sRGBEncoding; gt.anisotropy = 4; gt.flipY = false;
  var noise = tex(canvas(256, 256, function (g) { g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, 256, 256); speckle(g, 256, 256, 5000, ['rgba(255,255,255,.28)', 'rgba(60,55,50,.2)', 'rgba(150,140,120,.3)'], 2); speckle(g, 256, 256, 120, ['rgba(80,75,60,.12)'], 14); }), true); noise.encoding = T.LinearEncoding;
  var gm = mat({ map: gt });
  gm.onBeforeCompile = function (s) {
    s.uniforms.dt = { value: noise };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;uniform sampler2D dt;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat dn=texture2D(dt,vW*.14).r*.62+texture2D(dt,vW*.021).r*.62;diffuseColor.rgb*=dn;');
  };
  var gb = new Buf(), white = lin('#ffffff'), rows = [], off = [-3600, -900, -34, -26, -18, -10, -2, 6, 30, 90];
  rows.push(-4000, map.box[2]); for (i = 1; i < map.coast.length; i += 1) rows.push(map.coast[i][1]); rows.push(4000);
  rows.forEach(function (z, r) {
    var cz = clamp(z, map.box[2], map.box[3]), slope = z < cz ? (W.coastX(map.box[2]) - W.coastX(map.box[2] + 60)) / -60 : (W.coastX(map.box[3] - 5) - W.coastX(map.box[3] - 65)) / 60, cx = W.coastX(cz) + (z - cz) * slope;
    off.forEach(function (o) { var x = cx + o, y = o < -34 ? 0 : W.height(W.coastX(cz) + o, cz); gb.v(x, y, z, 0, 1, 0, white, clamp((x - (z - cz) * slope - map.box[0]) / (map.box[1] - map.box[0]), .001, .999), clamp((cz - map.box[2]) / (map.box[3] - map.box[2]), .001, .999)); });
    if (r) for (var c = 0; c < off.length - 1; c++) { var a = (r - 1) * off.length + c, b = r * off.length + c; gb.i.push(a, b, b + 1, a, b + 1, a + 1); }
  });
  // los cuadros grandes interiores se subdividen para que la textura no se deforme con la costa
  var gmesh = new T.Mesh(gb.geo(), gm); gmesh.receiveShadow = true; scene.add(gmesh);
  progress(.25);

  // --- mar
  var sb = new Buf(), so = [-14, -4, 4, 14, 40, 120, 500, 3200];
  rows.forEach(function (z, r) {
    var cz = clamp(z, map.box[2], map.box[3]), slope = z < cz ? (W.coastX(map.box[2]) - W.coastX(map.box[2] + 60)) / -60 : (W.coastX(map.box[3] - 5) - W.coastX(map.box[3] - 65)) / 60, cx = W.coastX(cz) + (z - cz) * slope;
    so.forEach(function (o) { sb.v(cx + o, W.SEA, z, 0, 1, 0, white, o, z); });
    if (r) for (var c = 0; c < so.length - 1; c++) { var a = (r - 1) * so.length + c, b = r * so.length + c; sb.i.push(a, b, b + 1, a, b + 1, a + 1); }
  });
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

  // --- calles
  var wg = W.wgrid = new Grid(40); map.w.forEach(function (w) { w.L = [0]; var P = w.p; for (var i = 2; i < P.length; i += 2) { var dx = P[i] - P[i - 2], dz = P[i + 1] - P[i - 1], l = Math.hypot(dx, dz); w.L.push(w.L[w.L.length - 1] + l); wg.put(Math.min(P[i], P[i - 2]) - 40, Math.min(P[i + 1], P[i - 1]) - 40, Math.max(P[i], P[i - 2]) + 40, Math.max(P[i + 1], P[i - 1]) + 40, { w: w, x: P[i - 2], z: P[i - 1], dx: dx / (l || 1), dz: dz / (l || 1), l: l }); } w.len = w.L[w.L.length - 1]; });
  W.adj = {}; map.E.forEach(function (e) { var a = map.N[e[0]], b = map.N[e[1]], l = Math.hypot(a[0] - b[0], a[1] - b[1]); (W.adj[e[0]] || (W.adj[e[0]] = [])).push({ to: e[1], l: l, w: e[3] }); (W.adj[e[1]] || (W.adj[e[1]] = [])).push({ to: e[0], l: l, w: e[3], wrong: !!e[2] }); });
  var nodes3 = []; map.N.forEach(function (n, i) { if (W.adj[i] && W.adj[i].length > 2) nodes3.push(n); }); var ng = new Grid(30); nodes3.forEach(function (n) { ng.put(n[0] - 30, n[1] - 30, n[0] + 30, n[1] + 30, n); });
  function nearCross(x, z, r) { var L = ng.at(x, z); for (var i = 0; i < L.length; i++) if (Math.hypot(L[i][0] - x, L[i][1] - z) < r) return true; return false; }
  W.nearCross = nearCross;
  var cAsp = lin('#6d6b6c'), cPave = lin('#c9bcae'), cCurb = lin('#a69c90'), cTile = lin('#d9a68c'), cDirt = lin('#b79a6b'), cLine = lin('#f2efe6'), cKart = lin('#5c5a60');
  function ribbon(m, w, half, y, col) { // tramos por trozos para repartir en bloques
    var P = w.p, n = P.length / 2, pts = [];
    for (var s = 0; ; s += 22) { var q = Math.min(s, w.len); pts.push(q); if (q >= w.len) break; } w.L.forEach(function (l) { pts.push(l); }); pts.sort(function (a, b) { return a - b; }); pts = pts.filter(function (v, i) { return !i || v - pts[i - 1] > .3; });
    function side(s) { var a = W.wayAt(w, Math.max(0, s - .4)), b = W.wayAt(w, Math.min(w.len, s + .4)), p = W.wayAt(w, s), dx = a.dx + b.dx, dz = a.dz + b.dz, l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; var c = clamp(1 / Math.max(.5, dx * p.dx + dz * p.dz), 1, 1.6); return [p.x + dz * half * c, p.z - dx * half * c, p.x - dz * half * c, p.z + dx * half * c]; }
    if (w.rb) { }
    for (var i = 1; i < pts.length; i++) { var a = side(pts[i - 1]), b = side(pts[i]); var B = chunk((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, m), hh = function (x, z) { return y + W.height(x, z); }; var v = [[a[0], a[1]], [a[2], a[3]], [b[2], b[3]], [b[0], b[1]]].map(function (q) { return B.v(q[0], hh(q[0], q[1]), q[1], 0, 1, 0, col, q[0] / 4, q[1] / 4); }); B.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); }
    return n;
  }
  function cap(w, e, half, y, col, m) { var p = W.wayAt(w, e ? w.len : 0), B = chunk(p.x, p.z, m), c = B.v(p.x, y, p.z, 0, 1, 0, col, p.x / 4, p.z / 4), f = c; for (var i = 0; i <= 12; i++) { var a = i / 12 * 6.2832, x = p.x + Math.cos(a) * half, z = p.z + Math.sin(a) * half; B.v(x, y, z, 0, 1, 0, col, x / 4, z / 4); if (i) B.i.push(f, f + i + 1, f + i); } }
  map.w.forEach(function (w) {
    if (w.t === 0) {
      ribbon('road', w, w.w / 2 + 2.7, .035, cPave); ribbon('road', w, w.w / 2 + .22, .062, cCurb); ribbon('road', w, w.w / 2, .09, cAsp);
      if (!w.rb) for (var e = 0; e < 2; e++) { cap(w, e, w.w / 2, .09, cAsp, 'road'); cap(w, e, w.w / 2 + 2.7, .035, cPave, 'road'); }
      if (!w.o && w.w > 7) for (var s = 5; s < w.len - 5; s += 7) { var p = W.wayAt(w, s); if (nearCross(p.x, p.z, 10)) continue; mark(p.x, p.z, p.dx, p.dz, 3, .13); }
      if (w.w > 9) for (s = 2; s < w.len - 8; s += 8) { p = W.wayAt(w, s + 4); if (nearCross(p.x, p.z, 16)) continue; [1, -1].forEach(function (sd) { mark(p.x - p.dz * sd * (w.w / 2 - .4), p.z + p.dx * sd * (w.w / 2 - .4), p.dx, p.dz, 8, .12); }); }
    } else if (w.t === 1) { ribbon('road', w, w.w / 2 + .3, .05, cPave); ribbon('road', w, w.w / 2, .08, cTile); }
    else if (w.t === 2) ribbon('road', w, 2, .03, cDirt);
    else if (w.t === 3) { ribbon('road', w, w.w / 2 + .7, .05, cLine); ribbon('road', w, w.w / 2, .09, cKart); }
  });
  function mark(x, z, dx, dz, l, wd) { var B = chunk(x, z, 'road'), ax = dx * l / 2, az = dz * l / 2, bx = -dz * wd, bz = dx * wd, y = .118; var v = [[-ax - bx, -az - bz], [-ax + bx, -az + bz], [ax + bx, az + bz], [ax - bx, az - bz]].map(function (q) { return B.v(x + q[0], y, z + q[1], 0, 1, 0, cLine, .5, .5); }); B.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); }
  // pasos de peatones
  map.N.forEach(function (n, i) { var A = W.adj[i]; if (!A || A.length < 3 || A.length > 4) return; A.forEach(function (e, q) { var w = map.w[e.w]; if (!w || w.rb || e.l < 16 || (q + i) % 2) return; var b = map.N[e.to], dx = (b[0] - n[0]) / e.l, dz = (b[1] - n[1]) / e.l, x = n[0] + dx * 8, z = n[1] + dz * 8; for (var k = -w.w / 2 + .6; k < w.w / 2 - .3; k += 1.05) mark(x - dz * k, z + dx * k, dx, dz, 2.6, .27); }); });
  M.road = mat({ vertexColors: true, map: tex(canvas(256, 256, function (g) { g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, 256, 256); speckle(g, 256, 256, 14000, ['rgba(255,255,255,.22)', 'rgba(110,110,110,.16)', 'rgba(170,170,170,.2)'], .9); speckle(g, 256, 256, 30, ['rgba(60,60,60,.07)'], 30); }), true) });
  progress(.4);

  // --- edificios
  W.bgrid = new Grid(24); W.blds = [];
  var cApt = ['#fbf7ee', '#f3e6cf', '#fdf9f3', '#efd9bd', '#f6efe2', '#e9d3c0', '#f7f1e8', '#dfe7e6'].map(lin), cVil = ['#fdf8ec', '#f5dcae', '#fbf4e6', '#f0c79c', '#f8efe0', '#efe0c4', '#fff', '#e8c9b0'].map(lin), cInd = ['#cfd6da', '#d9d3c7', '#c2ccd4', '#e2ddd2'].map(lin);
  var cRoof = [lin('#b8623c'), lin('#a9552f'), lin('#c4774d')], cFlat = lin('#b9a897'), cTerr = lin('#a8644a'), cSlab = lin('#f7f3ea'), cRail = lin('#a9c4cc'), cMetal = lin('#9fa8ad'), cTank = lin('#e9edf0');
  map.b.forEach(function (b, bi) {
    var P = b[3], n = P.length / 2, ar = 0, i, j; for (i = 0; i < n; i++) { j = (i + 1) % n; ar += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; } if (ar < 0) { var Q = []; for (i = n - 1; i >= 0; i--) Q.push(P[i * 2], P[i * 2 + 1]); P = b[3] = Q; } ar = Math.abs(ar / 2);
    var o = { p: P, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, n: b[2], i: bi }, cx = 0, cz = 0;
    for (i = 0; i < n; i++) { var x = P[i * 2], z = P[i * 2 + 1]; cx += x / n; cz += z / n; o.x0 = Math.min(o.x0, x); o.x1 = Math.max(o.x1, x); o.z0 = Math.min(o.z0, z); o.z1 = Math.max(o.z1, z); }
    var fl = b[0], ind = fl % 1 > .01, tall = fl >= 4, kind = ind ? 'ind' : tall ? 'apt' : 'villa', gf = tall ? 3.7 : ind ? 0 : .3, fh = 3.05, H = ind ? fl * 3.4 : gf + fl * fh; o.h = H; o.cx = cx; o.cz = cz; o.area = ar;
    W.blds.push(o); W.bgrid.put(o.x0 - 3, o.z0 - 3, o.x1 + 3, o.z1 + 3, o);
    var col = (ind ? cInd : tall ? cApt : cVil)[Math.floor(R() * 99) % (ind ? 4 : 8)], B = chunk(cx, cz, kind), S = tall ? chunk(cx, cz, 'shop') : null, F2 = chunk(cx, cz, 'flat'), uo = Math.floor(R() * 4) / 4, edges = [];
    var dark = col.clone().multiplyScalar(.72);
    for (i = 0; i < n; i++) {
      j = (i + 1) % n; var ax = P[i * 2], az = P[i * 2 + 1], ex = P[j * 2] - ax, ez = P[j * 2 + 1] - az, L = Math.hypot(ex, ez); if (L < .2) continue; var nx = ez / L, nz = -ex / L, bays = L < 1.8 ? 0 : Math.max(1, Math.round(L / 3.4)); edges.push({ l: L, x: ax, z: az, dx: ex / L, dz: ez / L, nx: nx, nz: nz });
      var u0 = uo, u1 = uo + (bays ? bays / 4 : .02), v1 = fl / 4;
      if (S) { var a = S.v(ax, 0, az, nx, 0, nz, dark, 0, 0), bq = S.v(ax + ex, 0, az + ez, nx, 0, nz, dark, Math.max(1, Math.round(L / 4)) / 4, 0), c = S.v(ax + ex, gf, az + ez, nx, 0, nz, white, Math.max(1, Math.round(L / 4)) / 4, .25), d = S.v(ax, gf, az, nx, 0, nz, white, 0, .25); S.i.push(a, c, bq, a, d, c); }
      var y0 = S ? gf : 0; a = B.v(ax, y0, az, nx, 0, nz, S ? col : dark, u0, 0); bq = B.v(ax + ex, y0, az + ez, nx, 0, nz, S ? col : dark, u1, 0); c = B.v(ax + ex, H, az + ez, nx, 0, nz, col, u1, v1); d = B.v(ax, H, az, nx, 0, nz, col, u0, v1); B.i.push(a, c, bq, a, d, c);
    }
    edges.sort(function (a, b) { return b.l - a.l; }); o.e = edges;
    // cubierta
    var hip = !ind && !tall && n === 4 && ar < 260 && R() < .72;
    if (hip) {
      var e0 = edges[0], ov = .55, rh = Math.min(edges[1] ? edges[2 % edges.length].l : 6, 11) * .24, rc = cRoof[bi % 3], ridge = Math.max(0, (e0.l - (edges[2] || e0).l) / 2), T0 = [cx - e0.dx * ridge, cz - e0.dz * ridge], T1 = [cx + e0.dx * ridge, cz + e0.dz * ridge];
      for (i = 0; i < 4; i++) { j = (i + 1) % 4; var px = P[i * 2], pz = P[i * 2 + 1], qx = P[j * 2], qz = P[j * 2 + 1]; var ql = Math.hypot(qx - px, qz - pz) || 1, onx = (qz - pz) / ql, onz = -(qx - px) / ql;
        var f = function (x, z) { var l = Math.hypot(x - cx, z - cz) || 1; return [x + (x - cx) / l * ov * 1.4, z + (z - cz) / l * ov * 1.4]; }, A = f(px, pz), C2 = f(qx, qz), dA = (px - cx) * e0.dx + (pz - cz) * e0.dz, dB = (qx - cx) * e0.dx + (qz - cz) * e0.dz, tA = dA > 0 ? T1 : T0, tB = dB > 0 ? T1 : T0, ny = .87;
        var va = F2.v(A[0], H - .1, A[1], onx * .5, ny, onz * .5, rc), vb = F2.v(C2[0], H - .1, C2[1], onx * .5, ny, onz * .5, rc), vc = F2.v(tB[0], H + rh, tB[1], onx * .5, ny, onz * .5, rc), vd = F2.v(tA[0], H + rh, tA[1], onx * .5, ny, onz * .5, rc); F2.i.push(va, vc, vb, va, vd, vc); }
      if (R() < .5) F2.box(cx + e0.dx * 1.5, H, cz + e0.dz * 1.5, .8, rh + .9, .7, e0.dx, e0.dz, cSlab);
    } else {
      var sh = []; for (i = 0; i < n; i++) sh.push(new T.Vector2(P[i * 2], P[i * 2 + 1])); var tri = T.ShapeUtils.triangulateShape(sh, []), rcol = ind ? cMetal : tall ? cFlat : cTerr, base = F2.p.length / 3; sh.forEach(function (s) { F2.v(s.x, H - .35, s.y, 0, 1, 0, rcol); });
      tri.forEach(function (t) { var a = sh[t[0]], b = sh[t[1]], c = sh[t[2]], cr = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x); if (cr > 0) F2.i.push(base + t[0], base + t[2], base + t[1]); else F2.i.push(base + t[0], base + t[1], base + t[2]); });
      if (W.inPoly(P, cx, cz)) { if (tall) { F2.box(cx, H - .35, cz, 4.5, 2.7, 3.4, edges[0].dx, edges[0].dz, cSlab, cFlat); F2.box(cx + edges[0].dx * 4, H - .35, cz + edges[0].dz * 4, 1.3, 1.5, 1.3, 1, 0, cTank); } else if (!ind && R() < .6) F2.box(cx, H - .35, cz, 1, 1, 1, edges[0].dx, edges[0].dz, cTank); }
    }
    // balcones reales en los bloques altos
    if (tall) edges.slice(0, n <= 5 ? 2 : 3).forEach(function (e) { if (e.l < 7) return; var m = e.l * .9; for (var f = 0; f < fl; f++) { var y = gf + f * fh, x = e.x + e.dx * e.l / 2 + e.nx * .65, z = e.z + e.dz * e.l / 2 + e.nz * .65; F2.box(x, y - .12, z, m, .2, 1.3, e.dx, e.dz, cSlab); F2.box(x + e.nx * .6, y + .08, z + e.nz * .6, m, .85, .06, e.dx, e.dz, f % 2 || bi % 3 ? cRail : cSlab); } });
    // muretes de parcela en chalets
    if (!tall && !ind && ar < 260) { var e = edges[0]; if (bi % 2) F2.box(e.x + e.dx * e.l / 2 + e.nx * 3, 0, e.z + e.dz * e.l / 2 + e.nz * 3, e.l + 3, .95, .2, e.dx, e.dz, cSlab); }
  });
  progress(.6);

  // --- piscinas
  var cPool = lin('#39b6d6'), cEdge = lin('#f3ede0');
  map.pools.forEach(function (P) { var n = P.length / 2, sh = [], i, cx = 0, cz = 0; for (i = 0; i < n; i++) { cx += P[i * 2] / n; cz += P[i * 2 + 1] / n; } [[1.18, .05, cEdge], [1, .09, cPool]].forEach(function (L) { var B = chunk(cx, cz, 'flat'), b = B.p.length / 3; sh = []; for (i = 0; i < n; i++) { var x = cx + (P[i * 2] - cx) * L[0], z = cz + (P[i * 2 + 1] - cz) * L[0]; sh.push(new T.Vector2(x, z)); B.v(x, L[1], z, 0, 1, 0, L[2]); } T.ShapeUtils.triangulateShape(sh, []).forEach(function (t) { var a = sh[t[0]], q = sh[t[1]], c = sh[t[2]], cr = (q.x - a.x) * (c.y - a.y) - (q.y - a.y) * (c.x - a.x); if (cr > 0) B.i.push(b + t[0], b + t[2], b + t[1]); else B.i.push(b + t[0], b + t[1], b + t[2]); }); }); });

  // --- vegetación y mobiliario
  var palm = makePalm(), pine = makeTree(['#4f7a3a', '#5d8a42'], '#7a5a3c', 3.4, 2.1), orange = makeTree(['#2f6b34', '#3b7a3a'], '#6a4a30', 1.0, 1.35, true), lamp = makeLamp(), umb = [['#e8563a', '#fff4e0'], ['#1f8fae', '#fff4e0'], ['#f0b429', '#ffffff'], ['#3f9b6e', '#fff4e0']].map(makeUmbrella), mt = new T.Matrix4(), qt = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
  W.lamps = []; W.trunks = new Grid(12);
  function put(g, x, z, s, r, mn, col) { mt.compose(new T.Vector3(x, W.height(x, z), z), qt.setFromAxisAngle(up, r), new T.Vector3(s, s, s)); chunk(x, z, mn || 'flat').add(g, mt, col); }
  function free(x, z, r) { var h = W.push(x, z, r); return !h.on; }
  function onRoad(x, z, m) { var w = W.nearWay(x, z); return w && w.d < w.w.w / 2 + m; }
  function trunk(x, z, r) { W.trunks.put(x - 1.5, z - 1.5, x + 1.5, z + 1.5, { x: x, z: z, r: r }); }
  map.w.forEach(function (w, wi) {
    var s, p, x, z;
    if (w.t === 1) for (s = 6; s < w.len; s += 13) [1, -1].forEach(function (sd) { p = W.wayAt(w, s); x = p.x - p.dz * sd * (w.w / 2 + .9); z = p.z + p.dx * sd * (w.w / 2 + .9); if (free(x, z, 1.2) && !nearCross(x, z, 6) && !onRoadOther(x, z)) { put(palm, x, z, .85 + R() * .35, R() * 6, 'leaf'); trunk(x, z, .3); } });
    if (w.t === 0 && w.o && !w.rb && /Nept|Mar|Alacant|Corts/.test(w.n)) for (s = 9; s < w.len - 8; s += 15) { p = W.wayAt(w, s); x = p.x + p.dz * (w.w / 2 + 1.3); z = p.z - p.dx * (w.w / 2 + 1.3); var nw = W.nearWay(x, z); if (nw && nw.d > nw.w.w / 2 + 1.2 && free(x, z, 1.5)) { put(palm, x, z, 1 + R() * .3, R() * 6, 'leaf'); trunk(x, z, .3); } }
    if (w.t < 2 && !w.rb) for (s = 14; s < w.len - 6; s += 34) { p = W.wayAt(w, s); var sd = (wi + Math.floor(s / 34)) % 2 ? 1 : -1; x = p.x - p.dz * sd * (w.w / 2 + 1); z = p.z + p.dx * sd * (w.w / 2 + 1); if (!onRoadOther(x, z) && free(x, z, .6)) { mt.compose(new T.Vector3(x, W.height(x, z), z), qt.setFromAxisAngle(up, Math.atan2(p.dz * sd, -p.dx * sd)), new T.Vector3(1, 1, 1)); chunk(x, z, 'flat').add(lamp, mt); W.lamps.push([x + p.dz * sd * 1.5, z - p.dx * sd * 1.5]); trunk(x, z, .15); } }
  });
  function onRoadOther(x, z) { var w = W.nearWay(x, z, true); return w && w.d < w.w.w / 2 + .7; }
  var B0 = map.box, cnt = 0;
  for (i = 0; i < 15000 && cnt < 2300; i++) {
    var x = lerp(B0[0], B0[1], R()), z = lerp(B0[2], B0[3], R()), g = W.ground(x, z), cd = x - W.coastX(z);
    if (g === 1 && cd < -75) { if (free(x, z, 2) && !onRoad(x, z, 2)) { put(pine, x, z, .8 + R() * .8, R() * 6, 'leaf'); trunk(x, z, .35); cnt++; } }
    else if (g === 0 && R() < .16 && cd < -60) { if (free(x, z, 2.2) && !onRoad(x, z, 3)) { put(R() < .3 ? palm : pine, x, z, .6 + R() * .5, R() * 6, 'leaf'); trunk(x, z, .3); cnt++; } }
  }
  // huertos de naranjos junto a los caminos
  cnt = 0; for (x = B0[0] + 6; x < B0[1]; x += 6.5) for (z = B0[2] + 6; z < B0[3]; z += 6.5) { if (W.ground(x, z) !== 2 || cnt > 2600) continue; var pat = Math.sin(x * .013 + 1.7) * Math.cos(z * .017 - .6) + Math.sin((x + z) * .006); if (pat < .25) continue; var w = W.nearWay(x, z); if (!w || w.d < w.w.w / 2 + 3.5) continue; if (!free(x, z, 2.5) || x > W.coastX(z) - 90) continue; put(orange, x, z, .9 + R() * .35, R() * 6, 'leaf'); trunk(x, z, .5); cnt++; }
  // hierba de las dunas
  var tuft = makeTuft(); for (i = 0; i < 2600; i++) { z = lerp(B0[2], B0[3], R()); x = W.coastX(z) - 35 - R() * 70; if (W.ground(x, z) === 1 && !onRoad(x, z, 1)) put(tuft, x, z, .7 + R() * .9, R() * 6, 'leaf'); }
  // sombrillas, toallas, pasarelas
  for (z = B0[2] + 40; z < B0[3] - 30; z += 7.5) for (k = 0; k < 2; k++) { if (R() < .5) continue; var uz = z + R() * 5; x = W.coastX(uz) - 13 - k * 9 - R() * 4; if (W.ground(x, uz) !== 3) continue; put(umb[Math.floor(R() * 4)], x, uz, 1, R() * 6, 'leaf'); chunk(x, uz, 'flat').box(x + 1.4, W.height(x, uz) + .01, uz + .6, 1.9, .05, .85, .8, .6, [lin('#e76f51'), lin('#2a9d8f'), lin('#f4d35e'), lin('#ee964b')][Math.floor(R() * 4)]); }
  var cWood = lin('#a87f55'); for (z = B0[2] + 90; z < B0[3]; z += 118) { var zz = z, c0 = W.coastX(zz); for (k = -62; k < -14; k += 2) { x = c0 + k; if (W.ground(x, zz) !== 4) chunk(x, zz, 'flat').box(x, W.height(x, zz), zz, 1.9, .12, 1.8, 1, 0, cWood); } }
  // puestos de socorrista
  for (z = -700; z < 900; z += 260) { x = W.coastX(z) - 24; var Bf = chunk(x, z, 'flat'), h0 = W.height(x, z); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { Bf.box(x + q[0], h0, z + q[1], .15, 2.4, .15, 1, 0, cWood); }); Bf.box(x, h0 + 2.4, z, 2.5, .15, 2.5, 1, 0, cSlab); Bf.box(x - 1.1, h0 + 2.55, z, .15, 1.7, 2.5, 1, 0, lin('#d9402f')); Bf.box(x, h0 + 4.25, z, 2.8, .12, 2.8, 1, 0, lin('#d9402f')); trunk(x, z, 1.3); }
  progress(.75);

  // --- locales y rótulos
  buildSigns(M, chunk, R);

  // terrazas junto a los locales de playa
  W.locs = map.loc.map(function (l) { return { n: l[0], x: l[1], z: l[2], k: l[3] }; });
  W.locs.forEach(function (l) { if (l.k !== 'rest' && l.k !== 'gel') return; var put2 = 0; for (var r = 5; r < 22 && put2 < 7; r += 3) for (var a = 0; a < 8 && put2 < 7; a++) { var x = l.x + Math.cos(a * .8 + r) * r, z = l.z + Math.sin(a * .8 + r) * r, w = W.nearWay(x, z, true); if (!free(x, z, 1.6) || (w && w.d < w.w.w / 2 + 1.5) || W.ground(x, z) === 3) continue; var ok = true; (l.t || (l.t = [])).forEach(function (q) { if (Math.hypot(q[0] - x, q[1] - z) < 3.4) ok = false; }); if (!ok) continue; l.t.push([x, z]); put(umb[l.k === 'gel' ? 1 : 0], x, z, 1.05, a, 'leaf'); var b = chunk(x, z, 'flat'); b.box(x, .72, z, 1, .06, 1, 1, 0, cSlab); [[.9, 0], [-.9, 0]].forEach(function (q) { b.box(x + q[0], 0, z + q[1], .42, .46, .42, 1, 0, cMetal); b.box(x + q[0] * 1.22, .46, z + q[1], .06, .45, .42, 1, 0, cMetal); }); trunk(x, z, .55); put2++; } });

  // --- mallas por bloque
  W.chunks = []; Object.keys(chunks).forEach(function (key) { var c = chunks[key], o = new T.Group(); Object.keys(c.b).forEach(function (m) { if (!c.b[m].i.length) return; var me = new T.Mesh(c.b[m].geo(), M[m]); me.receiveShadow = m !== 'leaf'; me.castShadow = m !== 'road' && m !== 'sign'; me.matrixAutoUpdate = false; o.add(me); }); c.b = null; o.userData = c; scene.add(o); W.chunks.push(o); });
  // montañas al oeste
  var mb = new Buf(), mc = lin('#7f8f8a'); for (i = 0; i <= 60; i++) { var a0 = Math.PI * .56 + i / 60 * Math.PI * .92, rr = 3300, hm = 90 + Math.abs(Math.sin(i * .31) * 230 + Math.sin(i * .83 + 1) * 110 + Math.sin(i * 1.9) * 40); mb.v(Math.cos(a0) * rr, -10, Math.sin(a0) * rr * -1, 0, 1, 0, mc); mb.v(Math.cos(a0) * rr, hm, Math.sin(a0) * rr * -1, 0, 1, 0, mc); if (i) mb.i.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }
  W.mount = new T.Mesh(mb.geo(), new T.MeshBasicMaterial({ color: 0x9fb0b8, side: T.DoubleSide, fog: false })); scene.add(W.mount);
  // halos de farola
  var lg = new T.BufferGeometry(), lp = []; W.lamps.forEach(function (l) { lp.push(l[0], 5.6, l[1]); }); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3));
  W.lampPts = new T.Points(lg, new T.PointsMaterial({ size: 5, map: tex(glow('255,214,150')), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 })); W.lampPts.frustumCulled = false; scene.add(W.lampPts);
  // charcos de luz en el suelo
  var pg = new T.PlaneGeometry(13, 13); pg.rotateX(-Math.PI / 2); W.pools = new T.InstancedMesh(pg, new T.MeshBasicMaterial({ map: tex(glow('255,205,140')), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 }), 60); W.pools.frustumCulled = false; W.pools.renderOrder = 2; scene.add(W.pools);

  // --- minimapa
  var mg = W.mini.getContext('2d'), mx = W.mini.width / (B0[1] - B0[0]), mz = W.mini.height / (B0[3] - B0[2]); W.ms = mx;
  mg.setTransform(mx, 0, 0, mz, -B0[0] * mx, -B0[2] * mz); mg.fillStyle = '#4fa9c9'; mg.beginPath(); map.coast.forEach(function (c, i) { mg[i ? 'lineTo' : 'moveTo'](c[0], c[1]); }); mg.lineTo(2000, B0[3] + 40); mg.lineTo(2000, B0[2] - 40); mg.fill();
  mg.lineCap = mg.lineJoin = 'round';
  function path(w) { mg.beginPath(); for (var i = 0; i < w.p.length; i += 2) mg[i ? 'lineTo' : 'moveTo'](w.p[i], w.p[i + 1]); mg.stroke(); }
  map.w.forEach(function (w) { mg.strokeStyle = '#8b8378'; mg.lineWidth = w.w + 4; if (w.t !== 2) path(w); }); map.w.forEach(function (w) { mg.strokeStyle = ['#fffdf7', '#f2c9ae', '#c2a878', '#77727a'][w.t]; mg.lineWidth = w.w + 1; path(w); });
  map.b.forEach(function (b) { mg.fillStyle = b[2] ? '#c98f6b' : '#c9b8a4'; mg.beginPath(); for (var i = 0; i < b[3].length; i += 2) mg[i ? 'lineTo' : 'moveTo'](b[3][i], b[3][i + 1]); mg.fill(); });
  mg.fillStyle = '#39b6d6'; map.pools.forEach(function (P) { mg.beginPath(); for (var i = 0; i < P.length; i += 2) mg[i ? 'lineTo' : 'moveTo'](P[i], P[i + 1]); mg.fill(); });
  // plazas de aparcamiento en la calle
  W.parks = []; map.w.forEach(function (w) { if (w.t !== 0 || w.rb || w.o || w.w > 9) return; for (var s = 14; s < w.len - 14; s += 6.4) { if (R() > .34) continue; var p = W.wayAt(w, s), sd = R() < .5 ? 1 : -1, off = w.w / 2 + .15, x = p.x - p.dz * sd * off, z = p.z + p.dx * sd * off; if (nearCross(x, z, 13) || !free(x, z, 1.5) || !free(x + p.dx * 2, z + p.dz * 2, 1.2) || !free(x - p.dx * 2, z - p.dz * 2, 1.2)) continue; W.parks.push({ x: x, z: z, h: Math.atan2(p.dx * sd, p.dz * sd), s: Math.floor(R() * 1e6) }); } });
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
function makeLamp() { var B = new Buf(), c = lin('#39505a'), w = lin('#fff3d6'); B.box(0, 0, 0, .14, 5.6, .14, 1, 0, c); B.box(0, 5.5, .75, .1, .1, 1.6, 1, 0, c); B.box(0, 5.42, 1.5, .3, .1, .7, 1, 0, w, c); B.box(0, 0, 0, .3, .5, .3, 1, 0, c); return B.geo(); }
function makeUmbrella(cs) { var B = new Buf(), a = lin(cs[0]), b = lin(cs[1]), n = 10; B.box(0, 0, 0, .06, 2.2, .06, 1, 0, lin('#e8e4da')); for (var i = 0; i < n; i++) { var p = i / n * 6.283, q = (i + 1) / n * 6.283, c = i % 2 ? a : b, r = 1.35; var x = B.v(0, 2.45, 0, 0, 1, 0, c), y = B.v(Math.cos(p) * r, 1.95, Math.sin(p) * r, Math.cos(p) * .4, .9, Math.sin(p) * .4, c), z = B.v(Math.cos(q) * r, 1.95, Math.sin(q) * r, Math.cos(q) * .4, .9, Math.sin(q) * .4, c); B.i.push(x, z, y); } return B.geo(); }

// ---------- rótulos: urbanizaciones, locales y placas de calle ----------
function buildSigns(M, chunk, R) {
  var map = W.map, names = [], idx = {}, i;
  map.b.forEach(function (b) { if (b[2] && idx['b' + b[2]] === undefined) { idx['b' + b[2]] = names.length; names.push([b[2], 0]); } });
  map.loc.forEach(function (l) { idx['l' + l[0]] = names.length; names.push([l[0], l[3]]); });
  var st = []; map.w.forEach(function (w) { if (w.n && w.t !== 3 && idx['s' + w.n] === undefined) { idx['s' + w.n] = names.length; st.push(w.n); names.push([w.n, 'st']); } });
  var cols = 4, rowH = 40, rows = Math.ceil(names.length / cols), H = 2048; if (rows * rowH > H) rowH = Math.floor(H / rows);
  var skin = { rest: ['#b5402b', '#fff6e4'], gel: ['#1d7f9c', '#fff6e4'], info: ['#e0a11b', '#2b2017'], sos: ['#f7f3ea', '#c22a22'], kart: ['#2d2a32', '#ffc93c'], camp: ['#3d7a4a', '#fff6e4'], sport: ['#2c6e63', '#fff6e4'], farm: ['#f7f3ea', '#1f8a4c'], st: ['#23549c', '#ffffff'], 0: ['#f6efe0', '#3b3128'] };
  var c = canvas(2048, H, function (g) { g.textBaseline = 'middle'; names.forEach(function (n, i) { var x = (i % cols) * 512, y = Math.floor(i / cols) * rowH, s = skin[n[1]] || skin[0]; g.fillStyle = s[0]; g.fillRect(x, y, 512, rowH); g.fillStyle = s[1]; var fs = rowH * .72; do { g.font = '700 ' + fs + 'px "Rubik",sans-serif'; fs -= 1; } while (g.measureText(n[0]).width > 480); n[2] = Math.min(1, (g.measureText(n[0]).width + 34) / 512); g.fillText(n[0], x + 17, y + rowH * .54); }); });
  var t = tex(c); M.sign = new T.MeshLambertMaterial({ map: t, vertexColors: true, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .12 }); W.signMat = M.sign;
  var white = lin('#ffffff');
  function plate(k, x, y, z, dx, dz, h) { var n = names[k], w = 512 / rowH * h * n[2], B = chunk(x, z, 'sign'), u = (k % cols) / cols, v = 1 - Math.floor(k / cols) * rowH / H, nx = dz, nz = -dx; var P = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(function (q) { return B.v(x + dx * q[0] * w / 2, y + q[1] * h, z + dz * q[0] * w / 2, nx, 0, nz, white, u + (q[0] < 0 ? n[2] / cols - .0005 : .0005), v - (q[1] ? .0004 : rowH / H - .0004)); }); B.i.push(P[0], P[2], P[1], P[0], P[3], P[2]); return w; }
  function onWall(o, k, h, y, px, pz) { // pared más larga que mira hacia (px,pz) o a la calle
    var best = null, bs = -1e9; o.e.forEach(function (e) { var mx = e.x + e.dx * e.l / 2, mz = e.z + e.dz * e.l / 2, tx = px, tz = pz; if (tx === undefined) { var w = W.nearWay(mx + e.nx * 8, mz + e.nz * 8); if (!w) return; tx = w.x; tz = w.z; } var d = Math.hypot(tx - mx, tz - mz), s = ((tx - mx) * e.nx + (tz - mz) * e.nz) / (d || 1) * 14 + Math.min(e.l, 16) - d * .3; if (e.l > 3 && s > bs) { bs = s; best = e; } }); if (!best) return;
    var wd = 512 / rowH * h * names[k][2]; if (wd > best.l * .92) h *= best.l * .92 / wd; plate(k, best.x + best.dx * best.l / 2 + best.nx * 1.45 * (y > 4 ? 1 : .12), y, best.z + best.dz * best.l / 2 + best.nz * 1.45 * (y > 4 ? 1 : .12), best.dx, best.dz, h);
  }
  W.blds.forEach(function (o) { if (!o.n) return; var tall = o.h > 14; onWall(o, idx['b' + o.n], tall ? 1.7 : 1, tall ? o.h - 2.6 : Math.max(2.4, o.h - 1.5)); });
  map.loc.forEach(function (l) { var k = idx['l' + l[0]], best = null, bd = 26; W.blds.forEach(function (o) { var h = W.inPoly(o.p, l[1], l[2]) ? 0 : Math.hypot(clamp(l[1], o.x0, o.x1) - l[1], clamp(l[2], o.z0, o.z1) - l[2]); if (h < bd) { bd = h; best = o; } }); if (best && l[3] !== 'kart' && l[3] !== 'camp' && l[3] !== 'sport') { var w = W.nearWay(l[1], l[2]); onWall(best, k, 1.05, 2.75, l[3] === 'gel' && l[2] < 100 ? 25 : w ? w.x : undefined, l[3] === 'gel' && l[2] < 100 ? 14 : w ? w.z : undefined); } else { var B = chunk(l[1], l[2], 'flat'), pc = lin('#6b625a'), wd = plate(k, l[1], 3, l[2], 1, 0, 1.3); plate(k, l[1], 3, l[2] + .12, -1, 0, 1.3); B.box(l[1] - wd / 2 + .3, 0, l[2] + .06, .16, 3, .1, 1, 0, pc); B.box(l[1] + wd / 2 - .3, 0, l[2] + .06, .16, 3, .1, 1, 0, pc); } });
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
  W.sun = new T.DirectionalLight(0xffffff, 1); W.sun.shadow.mapSize.set(1536, 1536); var c = W.sun.shadow.camera; c.left = c.bottom = -62; c.right = c.top = 62; c.near = 10; c.far = 420; W.sun.shadow.bias = -.0006; W.sun.shadow.normalBias = .25; scene.add(W.sun); scene.add(W.sun.target);
  scene.fog = new T.Fog(0xffffff, 120, 760);
};
var KEYS = [ // hora, cenit, horizonte, luz, intensidad sol, intensidad cielo
  [0, '#070d22', '#16233f', '#8fa8d8', .16, .30], [5.6, '#0f1b3a', '#3a3f5e', '#8fa8d8', .14, .30], [6.8, '#3a62a0', '#f3a877', '#ffb27a', .75, .5], [8.5, '#3579c4', '#cfe0e6', '#fff0d8', 1.15, .66], [13, '#2a70c2', '#c3dfec', '#fff8ea', 1.3, .72], [17.8, '#3673b8', '#e3dcc6', '#ffe2b0', 1.2, .64], [20, '#3c5590', '#f79a5c', '#ff9d5c', .85, .5], [21, '#1c2a58', '#a35a6c', '#c08a9a', .25, .38], [22, '#0a1230', '#1c2847', '#8fa8d8', .16, .31], [24, '#070d22', '#16233f', '#8fa8d8', .16, .30]];
W.setTime = function (h, focus, t) {
  var i = 1; while (KEYS[i][0] < h) i++; var a = KEYS[i - 1], b = KEYS[i], k = (h - a[0]) / (b[0] - a[0]);
  function mix(j) { return lin(a[j]).lerp(lin(b[j]), k); }
  var top = mix(1), hor = mix(2), sc = mix(3), si = lerp(a[4], b[4], k), hi = lerp(a[5], b[5], k), night = clamp(h > 12 ? (h - 20.2) / 1 : (6.8 - h) / 1, 0, 1); W.night = night;
  var day = h > 6 && h < 21, ph = day ? (h - 6) / 15 * Math.PI : ((h + 3) % 24) / 9 * Math.PI, s = W.skyU.sun.value; s.set(Math.cos(ph) * .85, Math.max(.09, Math.sin(ph)), .38).normalize();
  W.skyU.top.value.copy(top); W.skyU.hor.value.copy(hor); W.skyU.sunC.value.copy(sc).multiplyScalar(day ? 1 : .35); W.skyU.night.value = night; W.skyU.t.value = t;
  W.sun.color.copy(sc); W.sun.intensity = si; W.sun.position.set(focus.x + s.x * 200, s.y * 200 + 2, focus.z + s.z * 200); W.sun.target.position.set(focus.x, 0, focus.z);
  W.hemi.color.copy(top).lerp(white1, .55); W.hemi.groundColor.copy(hor).multiplyScalar(.55); W.hemi.intensity = hi;
  W.scene.fog.color.copy(hor); W.seaU.fogC.value.copy(hor); W.seaU.sky.value.copy(top).lerp(hor, .45); W.seaU.sunC.value.copy(sc).multiplyScalar(day ? 1 : .3); W.seaU.sun.value.copy(s); W.seaU.t.value = t; W.seaU.day.value = lerp(.12, 1, 1 - night); W.seaU.fogN.value = W.scene.fog.near; W.seaU.fogF.value = W.scene.fog.far;
  W.mount.material.color.copy(hor).lerp(lin('#4d6470').multiplyScalar(1 - night * .9), .38);
  W.nightMats.forEach(function (m) { m.emissiveIntensity = night * .85; }); W.signMat.emissiveIntensity = .1 + night * .6; W.lampPts.material.opacity = night * .9; W.pools.material.opacity = night * .55; W.pools.visible = night > .02; W.lampPts.visible = night > .02;
};
var white1 = new T.Color(1, 1, 1), poolT = 0;
W.update = function (px, pz, far) {
  for (var i = 0; i < W.chunks.length; i++) { var c = W.chunks[i]; c.visible = Math.hypot(c.userData.x - px, c.userData.z - pz) < far + 130; }
  if (W.night > .02 && --poolT < 0) { poolT = 20; var L = [], m = new T.Matrix4(), n = 0; W.lamps.forEach(function (l) { var d = Math.hypot(l[0] - px, l[1] - pz); if (d < 150) L.push([d, l]); }); L.sort(function (a, b) { return a[0] - b[0]; }); for (i = 0; i < Math.min(60, L.length); i++) { m.makeTranslation(L[i][1][0], W.height(L[i][1][0], L[i][1][1]) + .15, L[i][1][1]); W.pools.setMatrixAt(n++, m); } W.pools.count = n; W.pools.instanceMatrix.needsUpdate = true; }
};
