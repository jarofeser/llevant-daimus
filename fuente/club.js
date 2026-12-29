// ---------- ambiente del Arena: parejas, drags, gente bailando ----------
var ACC = {}, ACN = 26, RBW = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#2c59c9', '#8a2a9a'];
function initAcc(scene) {
  function mk(k, f, side) { var p = [], c = [], ix = []; f(function (a, b, d, e, col) { var o = p.length / 3, q = lin(col);[a, b, d, e].forEach(function (v) { p.push(v[0], v[1], v[2]); c.push(q.r, q.g, q.b); }); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }); var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); set(k, g); }
  function set(k, g) { var m = new T.InstancedMesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), ACN); m.frustumCulled = false; m.castShadow = true; m.setColorAt(0, lin('#ffffff')); m.count = 0; scene.add(m); ACC[k] = { m: m, n: 0 }; }
  function white(g) { var n = g.attributes.position.count; g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return g; }
  mk('capa', function (q) { for (var i = 0; i < 6; i++) for (var j = 0; j < 4; j++) { var y0 = 1.42 - i * .15, y1 = y0 - .15, w0 = .2 + i * .035, w1 = w0 + .035, f = function (t, w, y) { return [(t - .5) * 2 * w, y, -.15 - .09 * Math.cos((t - .5) * 3) - (1.42 - y) * .16]; }; q(f(j / 4, w0, y0), f((j + 1) / 4, w0, y0), f((j + 1) / 4, w1, y1), f(j / 4, w1, y1), RBW[i]); } });
  mk('abanico', function (q) { for (var i = 0; i < 12; i++) { var a = i / 12 * 2.9 - 1.45, b = (i + 1) / 12 * 2.9 - 1.45, s = i % 2 ? .012 : -.012; q([Math.sin(a) * .05, Math.cos(a) * .05, 0], [Math.sin(b) * .05, Math.cos(b) * .05, 0], [Math.sin(b) * .3, Math.cos(b) * .3, -s], [Math.sin(a) * .3, Math.cos(a) * .3, s], RBW[i >> 1]); } });
  mk('banda', function (q) { for (var i = 0; i < 6; i++) { var o = i * .026; q([-.17 + o, 1.41, .1], [-.144 + o, 1.41, .1], [.09 + o * .9, .97, .125], [.066 + o * .9, .97, .125], RBW[i]); } });
  set('falda', white(new T.LatheGeometry([[.13, 1.02], [.17, .93], [.27, .7], [.36, .5]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 16)));
  function parts(L) { var P = [], N = [], C = [], I = []; L.forEach(function (q) { var g = q[0], m = new T.Matrix4().makeRotationX(q[5] || 0), o = P.length / 3, a, c = lin(q[4]), i; m.setPosition(q[1], q[2], q[3]); g.applyMatrix4(m); a = g.attributes; for (i = 0; i < a.position.count; i++) { P.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); N.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); C.push(c.r, c.g, c.b); } for (i = 0; i < g.index.count; i++) I.push(o + g.index.getX(i)); }); var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; }
  function cy(r, h) { return new T.CylinderGeometry(r, r, h, 10); }
  set('baston', parts([[cy(.016, .82), 0, -.38, .02, '#6b4630'], [new T.TorusGeometry(.055, .015, 6, 10, 3.2), .055, .03, .02, '#6b4630']]));
  set('oxigeno', parts([[cy(.075, .5), -.36, .42, -.12, '#3f8f6a'], [cy(.03, .09), -.36, .71, -.12, '#b9bfc2'], [new T.BoxGeometry(.2, .03, .2), -.36, .15, -.12, '#33363a'], [cy(.012, .75), -.36, .55, -.23, '#33363a'], [cy(.009, .72), -.25, 1.08, -.02, '#cfe3e6', .12], [new T.TorusGeometry(.1, .007, 5, 14), 0, 1.565, .025, '#cfe3e6', 1.45], [new T.BoxGeometry(.05, .016, .02), 0, 1.57, .125, '#cfe3e6']]));
  // barba con bigote y patillas; el color lo pone el pelo de cada uno
  function bola(x, y, z) { return new T.SphereGeometry(1, 10, 8).scale(x, y, z); }
  set('barba', parts([[bola(.076, .068, .066), 0, 1.515, .047, '#ffffff'], [bola(.046, .05, .042), 0, 1.468, .072, '#ffffff'], [bola(.04, .012, .02), 0, 1.572, .108, '#ffffff'], [bola(.017, .055, .035), -.083, 1.565, .03, '#ffffff'], [bola(.017, .055, .035), .083, 1.565, .03, '#ffffff']]));
  // camiseta del Trangol: estampado curvo en pecho y espalda, pegado al torso
  (function () {
    var pf = [[1.13, .152], [1.2, .158], [1.32, .178], [1.37, .174]], p = [], u = [], c = [], ix = [], n = 8, r = function (y) { for (var i = 1; i < pf.length; i++) if (y <= pf[i][0]) { var a = pf[i - 1], b = pf[i]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); } return pf[3][1]; };
    [0, 1].forEach(function (back) { var o = p.length / 3; for (var j = 0; j < 4; j++) for (var i = 0; i <= n; i++) { var y = 1.17 + j * .06, t = (i / n - .5) * 1.7 + back * Math.PI, R = r(y) + .005; p.push(Math.sin(t) * R, y, Math.cos(t) * R * .66); u.push(i / n, j / 3); c.push(1, 1, 1); if (i < n && j < 3) { var q = o + j * (n + 1) + i; ix.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1); } } });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); set('camiseta', g);
    var m = ACC.camiseta.m.material; m.map = tex(canvas(256, 192, function (g) { g.fillStyle = '#17363d'; g.fillRect(0, 0, 256, 192); g.textAlign = 'center'; g.fillStyle = '#ffe6b5'; g.font = '700 24px sans-serif'; g.fillText('CHIRINGUITO', 128, 58); g.font = '900 52px sans-serif'; g.fillText('TRANGOL', 128, 112, 236); g.fillRect(30, 126, 196, 5); g.font = '700 24px sans-serif'; g.fillText('DAIMÚS', 128, 160); })); m.polygonOffset = true; m.polygonOffsetFactor = -1; ACC.camiseta.m.castShadow = false;
  })();
  var P = [], N = [], I = [], sp = new T.SphereGeometry(1, 9, 7); [[0, 1.78, -.02, .17], [-.12, 1.7, -.04, .13], [.12, 1.7, -.04, .13], [-.14, 1.54, -.06, .11], [.14, 1.54, -.06, .11], [0, 1.6, -.13, .16], [0, 1.9, -.03, .11]].forEach(function (s) { var o = P.length / 3, a = sp.attributes.position, n = sp.attributes.normal; for (var i = 0; i < a.count; i++) { P.push(a.getX(i) * s[3] + s[0], a.getY(i) * s[3] + s[1], a.getZ(i) * s[3] + s[2]); N.push(n.getX(i), n.getY(i), n.getZ(i)); } for (i = 0; i < sp.index.count; i++) I.push(o + sp.index.getX(i)); }); var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); set('peluca', white(g));
}
var am = new T.Matrix4(), am2 = new T.Matrix4();
function accDraw(p) { for (var i = 0; i < p.acc.length; i++) { var k = p.acc[i], A1 = ACC[k[0]]; if (A1.n >= ACN) continue; am.copy(mm); if (k[0] === 'abanico') { var a = p.arm; am2.makeRotationZ(Math.sin(p.ph * 1.6) * .5); am2.setPosition(.212, 1.36 - .58 * Math.cos(a), .58 * Math.sin(a) + .03); am.multiply(am2); } if (k[0] === 'baston') { var e = p.arm; am2.makeRotationX(-e); am2.setPosition(.23, 1.36 - .56 * Math.cos(e), .56 * Math.sin(e) + .05); am.multiply(am2); } A1.m.setMatrixAt(A1.n, am); A1.m.setColorAt(A1.n, k[1] || WHT); A1.n++; } }
var WHT = new T.Color(1, 1, 1);
function accEnd() { for (var k in ACC) { var a = ACC[k]; a.m.count = a.n; a.m.visible = a.n > 0; a.m.instanceMatrix.needsUpdate = true; if (a.m.instanceColor) a.m.instanceColor.needsUpdate = true; a.n = 0; } }
function clubAI(p, dt) {
  var o = W.arena, t = p.t0 = (p.t0 || 0) + dt, q;
  if (p.act === 'dance') { q = o.at(p.u + Math.sin(t * 1.1 + p.k) * .22, p.b + Math.cos(t * .9 + p.k) * .18); p.x = q[0]; p.z = q[1]; p.y = p.fl + Math.abs(Math.sin(t * 6.4 + p.k)) * .07; p.h = p.h0 + Math.sin(t * 1.6 + p.k) * .9; p.sp = 1.3; p.arm = 1.5 + Math.sin(t * 3.2 + p.k) * 1.1; }
  else if (p.act === 'chat') { q = o.at(p.u, p.b); p.x = q[0]; p.z = q[1]; p.y = p.fl; p.h = p.h0 + Math.sin(t * .7 + p.k) * .12; p.sp = 0; p.arm = Math.max(0, Math.sin(t * 1.3 + p.k)) * .9; }
  else { // parejas de la mano: la segunda persona va pegada a la primera
    if (p.mate) { var m = p.mate, s = Math.sin(m.h), c = Math.cos(m.h); p.h = m.h; p.x = m.x + c * .47; p.z = m.z - s * .47; p.y = m.fl; p.sp = m.sp; p.arm = 0; p.ph = m.ph; return; }
    p.st = (p.st || 0) - dt; var g = p.way[p.wi]; q = o.at(g[0], g[1]); var dx = q[0] - p.x, dz = q[1] - p.z, d = Math.hypot(dx, dz); if (p.st > 0) { p.sp = 0; } else if (d < .3) { p.wi = (p.wi + 1) % p.way.length; if (Math.random() < .35) p.st = 2 + Math.random() * 4; } else { p.h += angDiff(Math.atan2(dx, dz), p.h) * Math.min(1, dt * 5); p.x += dx / d * 1.05 * dt; p.z += dz / d * 1.05 * dt; p.sp = 1.05; } p.y = p.fl; p.arm = 0;
  }
}
var clubOn = false;
A.club = function (dt, x, z, weak) {
  var o = W.arena, d = Math.hypot(x - o.ox, z - o.oz); if (clubOn && d > 135) { A.peds = A.peds.filter(function (p) { return p.ai !== 'club'; }); clubOn = false; } if (clubOn || d > 110) return; clubOn = true;
  var C = function (a) { return lin(a[Math.floor(Math.random() * a.length)]); }, U = o.H1, vivo = ['#ff4fa3', '#ffd23f', '#35c4c9', '#8f5bd6', '#ff6b35', '#fafafa', '#e02f5a', '#59c36a'], jean = ['#5b7fa8', '#2f3e52', '#f0ede4', '#d66ba0', '#22232a', '#c9b28a'], pelo = ['#2b1d16', '#5a3a22', '#ff5bb0', '#4bc6e8', '#d9c36a', '#8f8a86', '#7a3fc0', '#1a1614'], list = [];
  function add(u, b, fl, act, h, e) { var q = o.at(u, b), p = A.newPed({ x: q[0], z: q[1], y: fl, ai: 'club', keep: true, h: h, cSh: C(vivo), cPa: C(jean), cHa: C(pelo) }); p.u = u; p.b = b; p.fl = fl; p.act = act; p.h0 = h; p.k = Math.random() * 6; for (var k in e) p[k] = e[k]; list.push(p); return p; }
  function face(u, b, u2, b2) { var a = o.at(u, b), c = o.at(u2, b2); return Math.atan2(c[0] - a[0], c[1] - a[1]); }
  function duo(way, fl, a, b) { var p = add(way[0][0], way[0][1], fl, 'walk', 0, { way: way, wi: 1 }), q = add(way[0][0] + .5, way[0][1], fl, 'walk', 0, { mate: p }); if (a) p.acc = a; if (b) q.acc = b; p.sc = .98 + Math.random() * .06; q.sc = p.sc - .05 + Math.random() * .08; }
  // plaza: parejas paseando
  duo([[-9, 6], [6, 8], [12, 11], [-4, 9.2]], 0, [['banda']]); duo([[10, 3], [5, 7], [-8, 8], [-9, 2]], 0, null, [['capa']]); duo([[-6, 1], [-6, 7.6], [9, 7], [9, 1]], 0); if (!weak) duo([[11, 9], [-7, 9], [-3.5, 7.4], [8, 5]], 0, [['capa']], [['banda']]);
  // planta alta
  duo([[-3.6, 3], [3.6, 3.2], [4, -3], [-3.4, -3]], U, null, [['banda']]); if (!weak) duo([[-1, -7], [-1, -21], [3, -22], [-.6, -15]], U, [['banda']]);
  // drags con peluca, falda y abanico
  [[-1.2, -8, '#ff5bb0', '#c22a8a'], [2.9, -10.4, '#ffd23f', '#5a2fc0'], [2.6, 5, '#4bc6e8', '#e0245e']].forEach(function (g, i) { var p = add(g[0], g[1], i < 2 ? U : U, 'dance', face(g[0], g[1], g[0], 9), { acc: [['peluca', lin(g[2])], ['falda', lin(g[3])], ['abanico']], sc: 1.08 }); p.cHa = lin(g[2]); p.cSh = lin(g[3]); p.cPa = lin('#2a1a30'); });
  // pista de baile
  var n = weak ? 5 : 10; for (var i = 0; i < n; i++) { var u = .9 + (i % 4) * 1.55 + Math.random() * .4, b = -9.6 - Math.floor(i / 4) * 2 - Math.random() * .7, p = add(u, b, U, 'dance', Math.random() * 6); if (i % 4 === 0) p.acc = [['abanico']]; else if (i % 4 === 2) p.acc = [['capa']]; else if (i % 4 === 3) { p.cSh = p.cSk; p.acc = [['banda']]; } }
  // corrillos en las mesas altas y en la terraza
  [[-2, -16.5, U], [1.5, -18.2, U], [4.6, 1.2, U], [-8.5, 4, 0]].slice(0, weak ? 2 : 4).forEach(function (m, i) { for (var j = 0; j < 2 + i % 2; j++) { var a = j * 2.2 + i, u = m[0] + Math.cos(a) * .85, b = m[1] + Math.sin(a) * .85, p = add(u, b, m[2], 'chat', face(u, b, m[0], m[1])); if (j === 1) p.acc = [['banda']]; } });
};
