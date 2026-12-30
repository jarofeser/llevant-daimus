// ---------- mapa grande: arrastrar, pellizcar y ver más detalle al acercarse ----------
var MP = { on: false, x: 0, z: 0, k: 1, pt: {}, n: 0, vx: 0, vy: 0, pins: [], raf: 0, bb: null }, MPX = 11;
var CORTO = { 'Supermercado Charter': 'Charter', 'Chiringuito Trangol': 'Trangol', 'Restaurante Daimuz': 'Daimuz', 'Heladería Río 2.0': 'Río 2.0', 'Heladería Jijona Daimús': 'Jijona', 'Heladería Niza': 'Niza', 'Poliesportiu Els Xops': 'Els Xops', 'Farmàcia Guardamar': 'Farmacia' };
function mpMin() { var B = W.map.box; var a = MP.w / (B[1] - B[0]), b = MP.h / (B[3] - B[2]); return Math.min(Math.max(a, b), Math.min(a, b) * 1.7); }
function mpFija() { var B = W.map.box, m = mpMin(), hw, hh; MP.k = clamp(MP.k, m, MPX); hw = MP.w / 2 / MP.k; hh = MP.h / 2 / MP.k; MP.x = hw * 2 >= B[1] - B[0] ? (B[0] + B[1]) / 2 : clamp(MP.x, B[0] + hw, B[1] - hw); MP.z = hh * 2 >= B[3] - B[2] ? (B[2] + B[3]) / 2 : clamp(MP.z, B[2] + hh, B[3] - hh); }
function mpMide() { var w = $('mapw'), c = $('big'); MP.w = w.clientWidth; MP.h = w.clientHeight; MP.d = Math.min(2.5, window.devicePixelRatio || 1); c.width = Math.round(MP.w * MP.d); c.height = Math.round(MP.h * MP.d); }
function mpZoom(f, sx, sy) { var x = MP.x + (sx - MP.w / 2) / MP.k, z = MP.z + (sy - MP.h / 2) / MP.k; MP.k = clamp(MP.k * f, mpMin(), MPX); MP.x = x - (sx - MP.w / 2) / MP.k; MP.z = z - (sy - MP.h / 2) / MP.k; mpFija(); mpPide(); }
function mpPide() { if (!MP.raf) MP.raf = requestAnimationFrame(function (t) { MP.raf = 0; mpAnima(t); }) || 0; }
function mpVa(x, z, k) { MP.a = { t: 0, x0: MP.x, z0: MP.z, k0: MP.k, x: x, z: z, k: k || MP.k, l: 0 }; mpPide(); }
function mpAnima(t) {
  if (!MP.on) return; var a = MP.a, dt = Math.min(.05, (t - (MP.lt || t)) / 1000); MP.lt = t;
  if (a) { if (a.l) a.t += dt / .32; a.l = 1; var u = Math.min(1, a.t), e = u * (2 - u); MP.k = a.k0 * Math.pow(a.k / a.k0, e); if (a.sx !== undefined) { MP.x = a.ax - (a.sx - MP.w / 2) / MP.k; MP.z = a.az - (a.sy - MP.h / 2) / MP.k; } else { MP.x = lerp(a.x0, a.x, e); MP.z = lerp(a.z0, a.z, e); } mpFija(); if (u >= 1) MP.a = null; else mpPide(); }
  else if (!MP.n && (Math.abs(MP.vx) > 12 || Math.abs(MP.vy) > 12)) { MP.x -= MP.vx * dt / MP.k; MP.z -= MP.vy * dt / MP.k; var f = Math.exp(-dt * 4.5); MP.vx *= f; MP.vy *= f; mpFija(); mpPide(); }
  mpPinta();
}
function bigMap(on) {
  if (G.state !== 'play') return; G.pause = on; MP.on = on; $('map').className = on ? 'on' : ''; if (!on) { MP.a = null; clearTimeout(MP.tt); last = performance.now(); return; }
  var m = A.pcar || P; MP.pt = {}; MP.n = 0; MP.vx = MP.vy = 0; MP.lt = 0; MP.a = null; mpMide(); MP.x = m.x; MP.z = m.z; MP.k = Math.max(mpMin(), Math.min(MP.w, MP.h) / 330); mpFija(); mpTexto(); mpPinta();
}
function mpTexto(t) { $('mapt').textContent = t || (G.way ? 'Ruta marcada. Toca el destino para quitarla' : 'Pellizca para ampliar. Toca para ir'); }
function drawBig() { if (MP.on) mpPinta(); }

// lo que se señala: sitios, gente con estrella y encargos. p = prioridad, k = zoom desde el que sale
function mpLista() {
  var L = [], m = A.pcar || P; function ad(x, z, t, c, r, p, k, g, s) { L.push({ x: x, z: z, t: t, c: c, r: r, p: p, k: k, g: g, s: s }); }
  W.locs.forEach(function (l) { var b = l.k === 'rest' || l.k === 'bar'; ad(l.x, l.z, l.n, l.k === 'gel' ? '#1d7f9c' : b ? '#b5402b' : '#3d7a4a', 9, l.m ? 3 : 5, l.m ? 0 : .5, l.n === 'El 24 horas' ? '24' : (CORTO[l.n] || l.n)[0], CORTO[l.n]); });
  if (W.barca) ad(W.barca.x, W.barca.z, 'Plaça de la Barca', '#1d7f9c', 9, 3, 0, 'B', 'La Barca'); if (W.nobar) ad(W.nobar.at(3, 3)[0], W.nobar.at(3, 3)[1], 'Bar No Bar', '#b5402b', 9, 3, 0, 'N');
  STARS.forEach(function (p) { if (p.anc || p.hide || p.gol) return; var t = p.nom === 'Tete'; ad(p.x, p.z, t ? '' : p.nom, '#d99a00', t ? 6 : 9, 4, t ? 3 : /tetes|Iván|Maricamala|Salva/.test(p.nom) ? 1.6 : .8, '★'); });
  RK.m.forEach(function (q) { ad(q.position.x, q.position.z, MP.k > 4 ? 'Calzoncillo' : '', '#2f7d45', 5, 8, 1.4, ''); });
  blips().forEach(function (b) { ad(b[0], b[1], b[3] === 'E' ? 'Tía Empar' : b[3] === 'T' ? 'Pasajero' : b[2] === '#c22a5a' ? 'Destino' : b[2] === '#e8740c' ? 'Encargo' : '', b[2], 10, 1, 0, b[3] || (b[2] === '#c22a5a' ? '⚑' : '')); }); ad(m.x, m.z, 'Tú', '#123a5c', 10, 0, 0, ''); L[L.length - 1].yo = m.h; return L.sort(function (a, b) { return a.p - b.p; });
}
function mpPinta() {
  if (!MP.w) return; var c = $('big'), g = c.getContext('2d'), B = W.map.box, k = MP.k, d = MP.d, hw = MP.w / 2, hh = MP.h / 2, X0 = MP.x - hw / k, X1 = MP.x + hw / k, Z0 = MP.z - hh / k, Z1 = MP.z + hh / k, i, fino = k * d > .95;
  function SX(x) { return (x - MP.x) * k + hw; } function SY(z) { return (z - MP.z) * k + hh; } function mundo() { g.setTransform(k * d, 0, 0, k * d, (hw - MP.x * k) * d, (hh - MP.z * k) * d); } function pant() { g.setTransform(d, 0, 0, d, 0, 0); }
  function ve(b) { return b[1] > X0 && b[0] < X1 && b[3] > Z0 && b[2] < Z1; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#17384f'; g.fillRect(0, 0, c.width, c.height); mundo(); g.lineCap = g.lineJoin = 'round'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  if (!fino) g.drawImage(W.mini, B[0], B[2], B[1] - B[0], B[3] - B[2]);
  else {
    if (!MP.bb) { MP.bb = W.map.b.map(function (b) { return mpCaja(b[3]); }); MP.wb = W.map.w.map(function (w) { var q = mpCaja(w.p); return [q[0] - 8, q[1] + 8, q[2] - 8, q[3] + 8]; }); }
    g.fillStyle = '#d3c7b1'; g.fillRect(B[0], B[2], B[1] - B[0], B[3] - B[2]);
    W.map.ot.forEach(function (t) { var x = B[0] + (+t[1]) * 600, z = B[2] + (+t[0]) * 490; if (ve([x, x + 600, z, z + 490])) g.drawImage(W.tiles[t], x, z, 600.4, 490.4); });
    var al = clamp((k - .8) / 1.6, 0, 1); g.fillStyle = 'rgba(255,250,240,' + (.14 + .2 * al) + ')'; g.fillRect(X0, Z0, X1 - X0, Z1 - Z0);
    // calles
    function via(w) { var p = w.p; g.beginPath(); for (var j = 0; j < p.length; j += 2) g[j ? 'lineTo' : 'moveTo'](p[j], p[j + 1]); g.stroke(); } var V = W.map.w.filter(function (w, j) { return ve(MP.wb[j]); });
    g.strokeStyle = 'rgba(70,60,50,.6)'; V.forEach(function (w) { if (w.t !== 2) { g.lineWidth = w.w + Math.min(2.6, 2.4 / k + .6); via(w); } }); V.forEach(function (w) { g.strokeStyle = ['#fffdf7', '#f2c9ae', '#c2a878', '#77727a'][w.t] || '#fffdf7'; g.lineWidth = w.w; via(w); });
    // edificios y piscinas, más marcados cuanto más cerca
    if (k > .9) {
      var cl = [['v', '#ecd9bd'], ['a', '#e3b89a'], ['t', '#e9dcc8'], ['i', '#cfd3d6']]; g.lineWidth = 1.2 / k;
      function pol(p) { g.moveTo(p[0], p[1]); for (var j = 2; j < p.length; j += 2) g.lineTo(p[j], p[j + 1]); g.closePath(); }
      cl.forEach(function (q) { g.beginPath(); W.map.b.forEach(function (b, j) { if (b[1] === q[0] && ve(MP.bb[j])) pol(b[3]); }); if (q[0] === 'a') mpBloques().forEach(function (p) { if (ve(mpCaja(p))) pol(p); }); g.globalAlpha = .35 + .5 * al; g.fillStyle = q[1]; g.fill(); g.globalAlpha = .4 + .5 * al; g.strokeStyle = '#8d6a4d'; g.stroke(); }); g.globalAlpha = 1;
      g.beginPath(); W.map.pools.forEach(function (p) { if (ve(mpCaja(p))) pol(p); }); g.fillStyle = '#4fc0dc'; g.fill(); g.strokeStyle = '#fff'; g.stroke();
    }
  }
  g.fillStyle = '#3f93b1'; g.beginPath(); g.moveTo(B[1], B[2]); W.map.coast.forEach(function (q) { g.lineTo(q[0] + 5, q[1]); }); g.lineTo(B[1], B[3]); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2.5; g.beginPath(); W.map.coast.forEach(function (q, j) { g[j ? 'lineTo' : 'moveTo'](q[0] + 5, q[1]); }); g.stroke();
  if (G.gps) { [['#fff', 9], ['#e8740c', 5.5]].forEach(function (q) { g.strokeStyle = q[0]; g.lineWidth = q[1] / k; g.beginPath(); G.gps.forEach(function (p, j) { g[j ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.stroke(); }); }
  // rótulos en tamaño de pantalla: el que no cabe, espera a que te acerques
  pant(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; var oc = []; function cabe(b) { for (var j = 0; j < oc.length; j++) { var o = oc[j]; if (b[0] < o[1] && b[1] > o[0] && b[2] < o[3] && b[3] > o[2]) return false; } return true; }
  var L = mpLista().filter(function (q) { q.sx = SX(q.x); q.sy = SY(q.z); return k >= q.k && q.sx > -30 && q.sx < MP.w + 30 && q.sy > -30 && q.sy < MP.h + 30; }); MP.pins = L; L.forEach(function (q) { if (k < .5) q.r *= .72; oc.push([q.sx - q.r, q.sx + q.r, q.sy - q.r, q.sy + q.r]); });
  var fs = k > 2.2 ? 14 : 12.5; L.forEach(function (q) {
    q.lb = null; if (!q.t) return; var t = k < 1.1 && q.s || q.t; g.font = '700 ' + fs + 'px Rubik,sans-serif'; var w = g.measureText(t).width / 2 + 3, h = fs / 2 + 2, r = q.r + 3, C = [[0, r + h], [0, -r - h], [r + w, 0], [-r - w, 0]];
    for (var j = 0; j < 4; j++) { var x = q.sx + C[j][0], y = q.sy + C[j][1], b = [x - w, x + w, y - h, y + h]; if (cabe(b)) { oc.push(b); q.lb = [t, x, y]; break; } }
  });
  var se = {}; g.font = '500 ' + (k > 2.2 ? 13 : 11.5) + 'px Rubik,sans-serif'; if (k > .42) W.map.w.forEach(function (w) {
    if (!w.n || w.len * k < 60) return; var tw = g.measureText(w.n).width; if (w.len * k < tw * .9) return; var paso = Math.max(70, 330 / k), n = Math.max(1, Math.floor(w.len / paso));
    for (var j = 0; j < n; j++) { var q = W.wayAt(w, w.len * (j + .5) / n), x = SX(q.x), y = SY(q.z); if (x < 10 || x > MP.w - 10 || y < 10 || y > MP.h - 10) continue; if (se[w.n] && se[w.n].some(function (p) { return Math.hypot(p[0] - x, p[1] - y) < 230; })) continue;
      var a = Math.atan2(q.dz, q.dx); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI; var ca = Math.cos(a), sa = Math.sin(a), M = Math.max(2, Math.ceil(tw / 14)), bs = [], ok = true; for (var e = 0; e <= M && ok; e++) { var u = (e / M - .5) * tw, b = [x + ca * u - 7, x + ca * u + 7, y + sa * u - 7, y + sa * u + 7]; ok = cabe(b); bs.push(b); } if (!ok) continue; oc = oc.concat(bs); (se[w.n] = se[w.n] || []).push([x, y]);
      g.save(); g.translate(x, y); g.rotate(a); g.lineWidth = 3.5; g.strokeStyle = 'rgba(255,253,247,.95)'; g.strokeText(w.n, 0, 0); g.fillStyle = '#4a4238'; g.fillText(w.n, 0, 0); g.restore(); }
  });
  for (i = L.length - 1; i >= 0; i--) { var q = L[i]; g.fillStyle = '#fff'; g.beginPath(); g.arc(q.sx, q.sy, q.r + 2, 0, 7); g.fill(); g.fillStyle = q.c; g.beginPath(); g.arc(q.sx, q.sy, q.r, 0, 7); g.fill(); if (q.yo !== undefined) { g.save(); g.translate(q.sx, q.sy); g.rotate(Math.PI - q.yo); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 5.5); g.lineTo(0, 3); g.lineTo(-5, 5.5); g.fill(); g.restore(); } else if (q.g) { g.fillStyle = '#fff'; g.font = '700 ' + Math.round(q.r * 1.25) + 'px Rubik,sans-serif'; g.fillText(q.g, q.sx, q.sy + .7); } }
  g.font = '700 ' + fs + 'px Rubik,sans-serif'; L.forEach(function (q) { if (!q.lb) return; g.lineWidth = 4; g.strokeStyle = '#fff'; g.strokeText(q.lb[0], q.lb[1], q.lb[2]); g.fillStyle = '#23313d'; g.fillText(q.lb[0], q.lb[1], q.lb[2]); });
  // escala
  var me = [5, 10, 20, 50, 100, 200, 500].filter(function (v) { return v * k <= 110; }).pop() || 5, ew = me * k, ey = MP.h - 18 - (MP.pb || 0); g.fillStyle = 'rgba(18,58,92,.82)'; g.fillRect(12, ey - 16, ew + 16, 27); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(20, ey + 1); g.lineTo(20, ey + 6); g.lineTo(20 + ew, ey + 6); g.lineTo(20 + ew, ey + 1); g.stroke(); g.fillStyle = '#fff'; g.font = '600 11px Rubik,sans-serif'; g.fillText(me + ' m', 20 + ew / 2, ey - 5);
  $('mzm').disabled = k <= mpMin() * 1.001; $('mza').disabled = k >= MPX * .999;
}
function mpCaja(p) { var a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (var i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); c = Math.min(c, p[i + 1]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; }
// bloques rehechos a mano, que no están en el catastro del mapa
function mpBloques() { if (MP.bl) return MP.bl; function R(at, s, t) { return [].concat(at(0, 0), at(s, 0), at(s, t), at(0, t)); } MP.bl = []; if (W.nobar) MP.bl.push(R(W.nobar.at, 17.85, 12.4)); if (W.portal) MP.bl.push(R(W.portal.at, 10.3, 8)); if (W.h24) MP.bl.push(R(W.h24.at, 8.1, 8.3)); return MP.bl; }

// toque: un sitio, o la calle más cercana; repetido sobre el destino, lo quita
function mpToca(sx, sy) {
  var x = MP.x + (sx - MP.w / 2) / MP.k, z = MP.z + (sy - MP.h / 2) / MP.k, b = null, bd = 24;
  if (G.way && Math.hypot(G.way[0] - x, G.way[1] - z) * MP.k < 26) { G.way = null; G.gps = null; mpTexto(); }
  else {
    MP.pins.forEach(function (q) { if (q.yo !== undefined || q.t === 'Destino') return; var e = Math.hypot(q.sx - sx, q.sy - sy); if (q.lb && Math.abs(q.lb[1] - sx) < q.lb[0].length * 4 && Math.abs(q.lb[2] - sy) < 11) e = Math.min(e, 12); if (e < bd) { bd = e; b = q; } });
    if (b) G.way = [b.x, b.z]; else { var w = W.nearWay(x, z, true); G.way = w ? [w.x, w.z] : [x, z]; } mpTexto(b && b.t ? 'Ruta a ' + b.t + '. Tócalo otra vez para quitarla' : '');
  var hay = !!G.way; } G.gt = 0; gpsTick(1); if (hay && !G.way) mpTexto('Ya estás ahí'); mpPide(); if (!MP.raf) mpPinta();
}
function mapaInit() {
  var c = $('big'), r; function pos(e) { r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; } function dos() { var q = Object.keys(MP.pt).map(function (i) { return MP.pt[i]; }), a = q[0], b = q[1]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1]))]; }
  c.addEventListener('pointerdown', function (e) { if (MP.n >= 2) return; try { c.setPointerCapture(e.pointerId); } catch (x) { } var p = pos(e); MP.pt[e.pointerId] = p; MP.n = Object.keys(MP.pt).length; MP.a = null; MP.vx = MP.vy = 0; if (MP.n === 1) { MP.ini = [p[0], p[1], performance.now()]; MP.mov = false; } else { MP.mov = true; MP.dd = dos(); } MP.lm = performance.now(); });
  c.addEventListener('pointermove', function (e) {
    if (!MP.pt[e.pointerId]) return; var p = pos(e), q = MP.pt[e.pointerId], t = performance.now(), dt = Math.max(4, t - MP.lm); MP.lm = t; MP.pt[e.pointerId] = p;
    if (MP.n === 1) { if (!MP.mov && Math.hypot(p[0] - MP.ini[0], p[1] - MP.ini[1]) < 9) { MP.pt[e.pointerId] = q; return; } MP.mov = true; var dx = p[0] - q[0], dy = p[1] - q[1]; MP.x -= dx / MP.k; MP.z -= dy / MP.k; MP.vx = lerp(MP.vx, dx / dt * 1000, .4); MP.vy = lerp(MP.vy, dy / dt * 1000, .4); mpFija(); mpPide(); }
    else { var a = MP.dd, b = MP.dd = dos(); MP.x -= (b[0] - a[0]) / MP.k; MP.z -= (b[1] - a[1]) / MP.k; mpZoom(b[2] / a[2], b[0], b[1]); }
  });
  function sube(e) {
    if (!MP.pt[e.pointerId]) return; delete MP.pt[e.pointerId]; MP.n = Object.keys(MP.pt).length; if (MP.n) { MP.vx = MP.vy = 0; return; } var t = performance.now(); if (MP.mov) { if (t - MP.lm > 90) MP.vx = MP.vy = 0; MP.lt = 0; mpPide(); return; }
    if (e.type === 'pointercancel' || t - MP.ini[2] > 600) return; var p = MP.ini; if (MP.ut && t - MP.ut[2] < 320 && Math.hypot(p[0] - MP.ut[0], p[1] - MP.ut[1]) < 34) { clearTimeout(MP.tt); MP.ut = null; mpCerca(2.2, p[0], p[1]); return; } MP.ut = [p[0], p[1], t]; clearTimeout(MP.tt); MP.tt = setTimeout(function () { MP.ut = null; if (MP.on) mpToca(p[0], p[1]); }, 270);
  }
  c.addEventListener('pointerup', sube); c.addEventListener('pointercancel', sube);
  c.addEventListener('wheel', function (e) { e.preventDefault(); var p = pos(e); MP.a = null; MP.vx = MP.vy = 0; mpZoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1), -160, 160) * .0032), p[0], p[1]); }, { passive: false });
  ['gesturestart', 'gesturechange'].forEach(function (n) { $('map').addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });
  $('mza').addEventListener('click', function () { mpCerca(1.9); }); $('mzm').addEventListener('click', function () { mpCerca(1 / 1.9); }); $('mzy').addEventListener('click', function () { var m = A.pcar || P; mpVa(m.x, m.z, Math.max(MP.k, 2.4)); });
  window.addEventListener('resize', function () { if (MP.on) setTimeout(function () { mpMide(); mpFija(); mpPinta(); }, 60); });
}
function mpCerca(f, sx, sy) { if (sx === undefined) { sx = MP.w / 2; sy = MP.h / 2; } var k0 = MP.a ? MP.a.k : MP.k; MP.vx = MP.vy = 0; MP.a = { t: 0, l: 0, k0: MP.k, k: clamp(k0 * f, mpMin(), MPX), sx: sx, sy: sy, ax: MP.x + (sx - MP.w / 2) / MP.k, az: MP.z + (sy - MP.h / 2) / MP.k }; mpPide(); }
