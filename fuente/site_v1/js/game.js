// Llevant · juego: controles, cámara, misiones, sonido e interfaz
'use strict';
var $ = function (i) { return document.getElementById(i); };
var G = { t: 0, hour: 9.4, state: 'load', cash: 40, alert: 0, energy: 100, done: 0, pages: {}, q: 'auto', vol: .7, yaw: 2.2, pit: .22, look: 0, gps: null, way: null };
var SAVE = 'llevant-daimus-1';
try { var sv = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (sv) { G.cash = sv.cash; G.done = sv.done; G.pages = sv.pages || {}; G.q = sv.q || 'auto'; G.vol = sv.vol === undefined ? .7 : sv.vol; G.had = true; } } catch (e) { }
function save() { try { localStorage.setItem(SAVE, JSON.stringify({ cash: Math.round(G.cash), done: G.done, pages: G.pages, q: G.q, vol: G.vol })); } catch (e) { } }

var renderer, scene, cam, P, last = 0, touch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
function fatal(m) { $('loadt').textContent = m; $('bar').style.display = 'none'; }
function boot() {
  if (!window.THREE) return fatal('No se ha podido cargar la biblioteca 3D. Revisa la conexión y recarga la página.');
  try { renderer = new T.WebGLRenderer({ canvas: $('c'), antialias: (window.devicePixelRatio || 1) < 2, powerPreference: 'high-performance' }); } catch (e) { return fatal('Este navegador no tiene WebGL activado, necesario para el 3D.'); }
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.type = T.PCFShadowMap;
  scene = new T.Scene(); cam = new T.PerspectiveCamera(62, 1, .3, 4200); W.sky(scene);
  var img = new Image(), map = null, ok = 0, go = function () { if (++ok < 2) return; step(function () { W.build(map, img, scene, ready, function (p) { $('fill').style.width = 30 + p * 70 + '%'; }); }); };
  img.onload = go; img.onerror = function () { fatal('No se ha podido cargar el mapa. Recarga la página.'); }; img.src = 'ground.png';
  fetch('map.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (m) { map = m; $('fill').style.width = '30%'; go(); }).catch(function () { fatal('No se ha podido cargar el mapa. Recarga la página.'); });
  window.addEventListener('resize', size); size();
}
function step(f) { $('loadt').textContent = 'Levantando Daimús…'; setTimeout(f, 40); }
var pr = 1;
function size() { var w = window.innerWidth, h = window.innerHeight; pr = Math.min(window.devicePixelRatio || 1, G.q === 'alta' ? 2 : G.q === 'baja' ? 1 : G.auto || 1.5); renderer.setPixelRatio(pr); renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 72 : 60; cam.updateProjectionMatrix(); G.port = w < h; }
function quality() { var low = G.q === 'baja', sh = !low && !(G.q === 'auto' && G.weak); renderer.shadowMap.enabled = sh; W.sun.castShadow = sh; scene.traverse(function (o) { if (o.material && !o.isPoints) o.material.needsUpdate = true; }); G.far = low || G.weak ? 420 : G.q === 'alta' ? 900 : 680; scene.fog.near = G.far * .22; scene.fog.far = G.far; size(); }

// ---------- arranque ----------
var EMP, MARK, ARROW, pageMesh = [];
function ready() {
  A.init(scene); quality();
  P = A.player = A.newPed({ x: 26, z: 22, h: 2.4, sc: 1, safe: true, cSh: lin('#f08a24'), cPa: lin('#e9dfc8'), cSk: lin('#c98d63'), cHa: lin('#241812') }); P.vy = 0;
  var e = W.push(38, 4, .6); EMP = A.newPed({ x: e.x, z: e.z, h: 3.6, sc: .93, safe: true, cSh: lin('#2f6f9f'), cPa: lin('#3a3340'), cSk: lin('#dba884'), cHa: lin('#c9c5c0'), ai: 'race' });
  var g = new T.CylinderGeometry(2.4, 2.4, 9, 24, 1, true); MARK = new T.Mesh(g, new T.MeshBasicMaterial({ map: (function () { var t = tex(canvas(4, 64, function (g) { var q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(255,255,255,.95)'); g.fillStyle = q; g.fillRect(0, 0, 4, 64); })); return t; })(), color: 0xff8a1f, transparent: true, side: T.DoubleSide, depthWrite: false, fog: false })); MARK.visible = false; scene.add(MARK);
  makePages(); parkedInit();
  window.addEventListener('keydown', key); window.addEventListener('keyup', key); pointer();
  $('load').className = 'off'; G.state = 'menu'; $('menu').className = 'on'; if (G.had) $('cont').textContent = 'Seguir jugando · ' + Math.round(G.cash) + ' €';
  if (touch) document.body.classList.add('touch'); requestAnimationFrame(loop); window.__ready = true;
}
function start() { if (G.state === 'play') return; G.state = 'play'; $('menu').className = ''; $('hud').className = 'on'; Snd.start(); last = performance.now(); if (!G.had && !G.done) toast('Habla con la tía Empar', 'Está en la plaza Colón, bajo la señal naranja'); if (touch && document.documentElement.requestFullscreen) try { var p = document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(function () { }); } catch (e) { } }

// ---------- controles ----------
var K = {}, joy = { x: 0, y: 0, id: null }, btn = {};
function key(e) { var d = e.type === 'keydown', k = e.key.toLowerCase(); if (k.indexOf('arrow') === 0 || k === ' ') e.preventDefault(); if (d && !K[k] && G.state === 'play') { if (k === 'e' || k === 'enter') act(); if (k === 'f') useCar(); if (k === 'm') bigMap(true); if (k === 'r') Snd.next(); if (k === 'h') horn(); if (k === ' ' && !A.pcar) jump(); } else if (d && k === 'escape') { bigMap(false); closeMenu(); } K[k] = d; }
function pointer() {
  var c = $('c'), lookId = null, lx = 0, ly = 0, J = $('joy'), nub = $('nub');
  function end(e) { if (e.pointerId === lookId) lookId = null; if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; nub.style.transform = ''; } }
  c.addEventListener('pointerdown', function (e) { if (lookId === null) { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; } });
  window.addEventListener('pointermove', function (e) { if (e.pointerId === lookId) { var s = e.pointerType === 'touch' ? .0062 : .0042; G.yaw -= (e.clientX - lx) * s; G.pit = clamp(G.pit + (e.clientY - ly) * s * .7, -.12, 1.15); lx = e.clientX; ly = e.clientY; G.look = 1.8; } else if (e.pointerId === joy.id) { var r = J.getBoundingClientRect(), R = r.width / 2, x = (e.clientX - r.left - R) / (R * .72), y = (e.clientY - r.top - R) / (R * .72), l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = y; nub.style.transform = 'translate(' + x * R * .55 + 'px,' + y * R * .55 + 'px)'; } });
  window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  J.addEventListener('pointerdown', function (e) { e.preventDefault(); if (J.releasePointerCapture) try { J.releasePointerCapture(e.pointerId); } catch (x) { } joy.id = e.pointerId; });
  function hold(id, k) { var b = $(id); b.addEventListener('pointerdown', function (e) { e.preventDefault(); btn[k] = true; b.classList.add('dn'); try { b.setPointerCapture(e.pointerId); } catch (x) { } }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { b.addEventListener(n, function () { btn[k] = false; b.classList.remove('dn'); }); }); }
  hold('bgas', 'gas'); hold('bbrk', 'brk'); hold('bhand', 'hand'); hold('brun', 'run');
  function tap(id, f) { $(id).addEventListener('click', function (e) { e.preventDefault(); f(); }); }
  tap('bcar', useCar); tap('bout', useCar); tap('bact', act); tap('bjump', jump); tap('bhorn', horn); tap('cont', start); tap('mini', function () { bigMap(true); }); tap('mapx', function () { bigMap(false); }); tap('bmenu', openMenu); tap('setx', closeMenu); tap('bradio', function () { Snd.next(); }); tap('dlg', dlgNext);
  tap('sq', function () { G.q = { auto: 'alta', alta: 'baja', baja: 'auto' }[G.q]; quality(); setTxt(); save(); }); tap('sv', function () { G.vol = G.vol > .6 ? 0 : G.vol ? .7 : .35; Snd.vol(); setTxt(); save(); }); tap('sh', function () { G.hour = (G.hour + 3) % 24; setTxt(); }); tap('sr', function () { closeMenu(); mis = null; clearMission(); respawn(26, 22); }); tap('swipe', function () { if (!G.sure) { G.sure = 1; $('swipe').textContent = '¿Seguro? Pulsa otra vez'; return; } G.cash = 40; G.done = 0; G.pages = {}; save(); location.reload(); });
  $('big').addEventListener('click', mapTap); document.addEventListener('contextmenu', function (e) { e.preventDefault(); }); document.addEventListener('gesturestart', function (e) { e.preventDefault(); }); document.addEventListener('touchmove', function (e) { if (!e.target.closest('.scr')) e.preventDefault(); }, { passive: false }); document.addEventListener('visibilitychange', function () { Snd.mute(document.hidden); K = {}; btn = {}; });
}
function openMenu() { G.pause = true; $('set').className = 'on'; setTxt(); } function closeMenu() { G.pause = false; $('set').className = ''; G.sure = 0; $('swipe').textContent = 'Empezar de cero'; last = performance.now(); }
function setTxt() { $('sq').textContent = 'Calidad: ' + { auto: 'automática', alta: 'alta', baja: 'baja' }[G.q]; $('sv').textContent = 'Sonido: ' + (G.vol > .6 ? 'alto' : G.vol ? 'bajo' : 'apagado'); $('sh').textContent = 'Son las ' + clock() + ' · avanzar 3 h'; $('stat').textContent = 'Encargos ' + Math.min(G.done, MIS.length) + ' de ' + MIS.length + ' · Páginas ' + Object.keys(G.pages).length + ' de ' + pageMesh.length; }
function clock() { var h = Math.floor(G.hour), m = Math.floor((G.hour - h) * 60); return h + ':' + (m < 10 ? '0' : '') + m; }

// ---------- avisos y diálogo ----------
var tt = 0; function toast(a, b, s) { $('ta').textContent = a; $('tb').textContent = b || ''; $('toast').className = 'on'; tt = s || 4.5; }
var dq = [], dcb = null; function talk(lines, cb) { dq = lines.slice(); dcb = cb; dlgNext(); } function dlgNext() { if (!dq.length) { $('dlg').className = ''; G.talk = false; var f = dcb; dcb = null; if (f) f(); return; } var l = dq.shift(); G.talk = true; $('dn').textContent = l[0]; $('dt').textContent = l[1]; $('dlg').className = 'on'; }

// ---------- jugador ----------
function nearCar() { var b = null, bd = 4.2; A.cars.forEach(function (c) { if (c.lock) return; var d = Math.hypot(c.x - P.x, c.z - P.z); if (d < bd) { bd = d; b = c; } }); return b; }
function useCar() {
  if (G.state !== 'play' || G.talk || P.fall > 0) return; var c = A.pcar;
  if (c) { if (Math.abs(A.speed(c)) > 9) return toast('Frena un poco antes de bajar', '', 1.6); var ex = c.x + Math.cos(c.h) * 1.9, ez = c.z - Math.sin(c.h) * 1.9, h = W.push(ex, ez, .4); if (Math.hypot(h.x - ex, h.z - ez) > 1.4) { ex = c.x - Math.cos(c.h) * 1.9; ez = c.z + Math.sin(c.h) * 1.9; h = W.push(ex, ez, .4); } P.x = h.x; P.z = h.z; P.h = c.h; P.hide = false; P.arm = 0; c.mode = 'left'; c.onHit = null; A.pcar = null; G.yaw = c.h + Math.PI; document.body.classList.remove('drv'); Snd.door(); return; }
  c = nearCar(); if (!c) return toast('No hay ningún coche cerca', 'Acércate a uno aparcado o para uno en la calle', 2.2);
  if (c.mode === 'traffic') { var d = A.newPed({ x: c.x + Math.cos(c.h) * 1.7, z: c.z - Math.sin(c.h) * 1.7, ai: 'beach', h: c.h }); d.fear = 5; toast('«Xe! El meu cotxe!»', 'Al dueño no le ha hecho gracia', 2.4); if (W.ground(d.x, d.z) !== 3) { var w = W.nearWay(d.x, d.z); if (w) { d.ai = 'walk'; d.w = w.w; d.o = w.w.w / 2 + 1.7; d.dir = 1; d.pace = 1.4; d.s = nearestS(w.w, d.x, d.z); } } raise(1); } else if (c.mode === 'patrol') { raise(3); c.siren = false; }
  c.mode = 'player'; c.vx *= .4; c.vz *= .4; A.pcar = c; P.hide = true; P.seat = c.type === 'descapotable' || c.type === 'buggy' ? c : null; P.fall = 0; P.swim = false; G.yaw = c.h + Math.PI; G.pit = .2; G.look = 0; P.sp = 0; c.onHit = function (v) { Snd.crash(v); shake = Math.min(.5, v * .03); if (c.hp <= 0) toast('Coche averiado', 'Baja y busca otro', 3); }; document.body.classList.add('drv'); Snd.door(); $('cn').textContent = c.K.n; toast(c.K.n, touch ? 'Palanca para girar, pedales a la derecha' : 'WASD o flechas · espacio: freno de mano · F: bajar', 2.6);
}
function nearestS(w, x, z) { var b = 0, bd = 1e9; for (var s = 0; s < w.len; s += 3) { var p = W.wayAt(w, s), d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = s; } } return b; }
function jump() { if (!A.pcar && P.y <= W.height(P.x, P.z) + .02 && !P.swim && !G.talk) { P.vy = 4.7; P.y += .03; } }
function horn() { if (A.pcar) { Snd.horn(); A.peds.forEach(function (p) { if (Math.hypot(p.x - A.pcar.x, p.z - A.pcar.z) < 14) p.fear = 2.5; }); } }
function walk(dt) {
  var ix = joy.x + (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0), iy = -joy.y + (K.w || K.arrowup ? 1 : 0) - (K.s || K.arrowdown ? 1 : 0), l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; l = 1; } if (G.talk || l < .12) l = 0;
  if (P.fall > 0) { A.pedAI(P, dt, []); return; }
  var run = K.shift || btn.run || (joy.id !== null && l > .93), top = P.swim ? 2 : run ? (G.sugar > 0 ? 9 : 6.3) : 2.7, sp = l * top; P.sp += (sp - P.sp) * Math.min(1, dt * 9);
  if (l) { var a = Math.atan2(ix, iy), dir = G.yaw + Math.PI - a; P.h += angDiff(dir, P.h) * Math.min(1, dt * 11); }
  P.x += Math.sin(P.h) * P.sp * dt; P.z += Math.cos(P.h) * P.sp * dt; var h = W.push(P.x, P.z, .36); P.x = h.x; P.z = h.z; var t = A.trunkHit(P.x, P.z, .3); if (t) { P.x += t[2]; P.z += t[3]; }
  A.cars.forEach(function (c) { var dx = P.x - c.x, dz = P.z - c.z, f = dx * Math.sin(c.h) + dz * Math.cos(c.h), s = dx * Math.cos(c.h) - dz * Math.sin(c.h), hw = c.K.w / 2 + .3, hl = c.K.L / 2 + .3; if (Math.abs(f) < hl && Math.abs(s) < hw) { var v = Math.hypot(c.vx, c.vz); if (v > 5.5) { P.fall = .15; P.ft = 1.3; P.kx = c.vx * .7; P.kz = c.vz * .7; G.energy -= v * 2.2; Snd.crash(v); return; } if (hw - Math.abs(s) < hl - Math.abs(f)) { var q = (hw - Math.abs(s)) * Math.sign(s || 1); P.x += Math.cos(c.h) * q; P.z -= Math.sin(c.h) * q; } else { q = (hl - Math.abs(f)) * Math.sign(f || 1); P.x += Math.sin(c.h) * q; P.z += Math.cos(c.h) * q; } } });
  var B = W.map.box; P.x = Math.max(B[0] + 3, Math.min(P.x, W.coastX(P.z) + 170)); P.z = clamp(P.z, B[2] + 3, B[3] - 3);
  var gy = W.height(P.x, P.z), sea = gy < W.SEA - .85; P.swim = sea; if (sea) { P.y += (W.SEA - .12 + Math.sin(G.t * 2) * .05 - P.y) * Math.min(1, dt * 5); P.vy = 0; } else { P.vy -= 13 * dt; P.y += P.vy * dt; if (P.y <= gy) { P.y = gy; P.vy = 0; } }
  if (G.energy < 100) G.energy += dt * 1.6;
}
function respawn(x, z) { if (A.pcar) { P.hide = false; A.pcar.mode = 'left'; A.pcar = null; document.body.classList.remove('drv'); } var h = W.push(x, z, .6); P.x = h.x; P.z = h.z; P.y = 0; P.fall = 0; P.vy = 0; G.energy = 100; setAlert(0); G.bust = 0; A.cars.slice().forEach(function (c) { if (c.mode === 'patrol') A.delCar(c); }); }

// ---------- patrullas ----------
function raise(n) { if (n > G.alert) { setAlert(n); toast('La patrulla te busca', 'Piérdelos de vista hasta que se apaguen las luces', 3.4); } G.cool = 0; }
function setAlert(n) { G.alert = n; G.cool = 0; for (var i = 1; i < 4; i++) $('p' + i).className.baseVal = i <= n ? 'on' : ''; $('pat').style.opacity = n ? 1 : 0; Snd.siren(n > 0); }
function patrols(dt, tx, tz) {
  var L = A.cars.filter(function (c) { return c.mode === 'patrol'; }), nd = 1e9, me = A.pcar || P, v = A.pcar ? Math.hypot(me.vx, me.vz) : P.sp;
  L.forEach(function (c) { var d = Math.hypot(c.x - tx, c.z - tz); nd = Math.min(nd, d); c.siren = G.alert > 0; if (G.alert) A.chase(c, tx, tz, dt, d < 9 && v < 3 ? 2 : 17 + G.alert * 5); else { if (!c.e) A.hop(c); A.traffic(c, dt, foes); } if (d > 330 || c.hp <= 0 && d > 60 || !G.alert && d > 170) A.delCar(c); });
  if (!G.alert) return; G.pt = (G.pt || 0) - dt; if (L.length < G.alert && G.pt < 0) { G.pt = 3.5; var c = A.spawnTraffic(tx, tz, 95, 165, 'patrulla'); if (c) { c.mode = 'patrol'; c.jam = 0; } }
  if (nd > 78) { G.cool += dt; if (G.cool > 9) { setAlert(G.alert - 1); if (!G.alert) toast('Los has despistado', '', 2.4); } } else G.cool = 0;
  if (nd < 8.5 && v < 1.6) { G.bust = (G.bust || 0) + dt; if (G.bust > 2.3) { var f = Math.min(120, Math.round(20 + G.cash * .15)); G.cash = Math.max(0, G.cash - f); fade(function () { respawn(26, 22); toast('Multa de ' + f + ' €', 'Te dejan en la plaza Colón con una charla sobre civismo', 4.5); if (mis) failM('Te ha parado la patrulla'); }); G.bust = -5; } } else G.bust = Math.max(Math.min(G.bust || 0, 0), (G.bust || 0) - dt);
}
function fade(f) { $('fade').className = 'on'; setTimeout(function () { f(); $('fade').className = ''; }, 650); }

// ---------- páginas de la receta ----------
function makePages() {
  var pts = [], N = W.map.N, ids = Object.keys(W.adj), r = rng(77), i; W.locs.forEach(function (l) { pts.push([l.x + 3, l.z + 5]); }); while (pts.length < 24) { var n = N[ids[Math.floor(r() * ids.length)]], x = n[0] + 7 + r() * 9, z = n[1] + r() * 14 - 7; if (pts.every(function (p) { return Math.hypot(p[0] - x, p[1] - z) > 170; })) pts.push([x, z]); }
  var g = new T.BoxGeometry(.62, .84, .04), t = tex(canvas(64, 88, function (g) { g.fillStyle = '#fff3d0'; g.fillRect(0, 0, 64, 88); g.fillStyle = '#e07a1f'; g.fillRect(8, 8, 48, 8); g.fillStyle = '#8a7a60'; for (var i = 0; i < 9; i++) g.fillRect(8, 24 + i * 6, 34 + (i * 13) % 14, 2); })), m = new T.MeshLambertMaterial({ map: t, emissive: 0xffa040, emissiveIntensity: .35 });
  pts.forEach(function (p, i) { var h = W.push(p[0], p[1], 1.2), q = new T.Mesh(g, m); h = W.push(h.x, h.z, 1.2); q.position.set(h.x, 1.2 + W.height(h.x, h.z), h.z); q.userData.i = i; q.visible = !G.pages[i]; scene.add(q); pageMesh.push(q); });
}
function pagesTick(x, z) { for (var i = 0; i < pageMesh.length; i++) { var m = pageMesh[i]; if (G.pages[i]) continue; m.rotation.y = G.t * 1.8 + i; m.position.y = W.height(m.position.x, m.position.z) + 1.2 + Math.sin(G.t * 2 + i) * .12; if (Math.hypot(m.position.x - x, m.position.z - z) < 2.3) { G.pages[i] = 1; m.visible = false; pay(25); Snd.ding(); var n = Object.keys(G.pages).length; toast('Página ' + n + ' de ' + pageMesh.length, n === pageMesh.length ? '¡Receta completa! +500 €' : 'De la libreta de Empar · +25 €', 3); if (n === pageMesh.length) pay(500); save(); } } }
function pay(n) { G.cash += n; $('cash').classList.remove('pop'); void $('cash').offsetWidth; $('cash').classList.add('pop'); }

// ---------- misiones ----------
function ll(la, lo) { return [(-lo / 1e5 + .1404) * 86546, -(38 + la / 1e5 - 38.9742) * 110990]; }
function road(la, lo) { var p = ll(la, lo), w = W.nearWay(p[0], p[1], true); return w ? [w.x, w.z] : p; }
function goal(p, r, txt) { G.goal = { x: p[0], z: p[1], r: r || 5 }; if (txt) { $('obj').textContent = txt; $('obj').className = 'on'; } G.gps = null; G.gt = 0; }
function noGoal() { G.goal = null; $('obj').className = ''; G.gps = null; }
var mis = null, mt = 0, rivals = [];
function clearMission() { noGoal(); G.timer = null; $('tim').className = ''; rivals.forEach(function (c) { c.lock = false; c.mode = 'left'; }); rivals = []; mis = null; }
function endM(cash, msg) { var n = G.done + 1; clearMission(); G.done = n; pay(cash); save(); Snd.win(); toast('Encargo cumplido · +' + cash + ' €', msg || '', 5.5); }
function failM(why) { if (!mis) return; clearMission(); Snd.lose(); toast('Encargo fallido', why + '. Vuelve con Empar para repetirlo', 5); }
function here(needCar) { var g = G.goal, m = A.pcar || P; return g && Math.hypot(m.x - g.x, m.z - g.z) < g.r + (A.pcar ? 1.5 : 0) && (!needCar || A.pcar) && (!A.pcar || Math.abs(A.speed(A.pcar)) < 60); }
var MIS = [
  { n: 'La libreta al viento', say: [['Tía Empar', 'Xiquet, el llevant se ha llevado la libreta de recetas de mi madre. Las páginas están volando por todo Daimús.'], ['Tía Empar', 'Coge mi Taronjeta, está aparcada ahí al lado, y sube al pueblo. Quelo dice que ha visto las tapas en la plaza de la iglesia.']],
    go: function () { var p = road(97353, 14037), c = A.newCar('utilitario', p[0], p[1], 2.5, '#e58a1c'); c.keep = true; this.c = c; mt = 0; goal([c.x, c.z], 4, 'Sube a la Taronjeta naranja'); },
    up: function () { if (mt === 0) { goalMove(this.c); if (A.pcar === this.c) { mt = 1; goal(road(96848, 15230), 7, 'Conduce hasta la plaza Rector Pons, en el pueblo'); } } else if (mt === 1 && here()) { mt = 2; talk([['Quelo', '¡Menudo aire! Toma, las tapas de la libreta. Las páginas las verás brillar por la calle.'], ['Quelo', 'Corre, que Empar ya tiene el caldo en marcha.']], function () { goal(road(97385, 14065), 7, 'Vuelve a la plaza Colón'); }); } else if (mt === 2 && !G.talk && here()) endM(150, 'Empar tiene más trabajo para ti'); } },
  { n: 'Se derrite el hielo', say: [['Tía Empar', 'Hay cuatro terrazas sin hielo y un sol de justicia. Tú repartes, yo cobro. Bueno, y te doy algo.'], ['Tía Empar', 'Necesitas un coche. Y prisa: tienes tres minutos.']],
    pts: [[97581, 14125], [97778, 14410], [98055, 14645], [97248, 13854]], go: function () { mt = 0; G.timer = 180; this.set(); }, set: function () { var q = this.pts[mt]; goal(road(q[0], q[1]), 6, 'Entrega de hielo ' + (mt + 1) + ' de 4'); },
    up: function () { if (here(true)) { mt++; Snd.ding(); if (mt > 3) return endM(220, 'Ni un cubito perdido'); G.timer += 8; this.set(); } if (G.timer <= 0) failM('El hielo ya es agua'); } },
  { n: 'La vuelta a Neptú', say: [['Tía Empar', 'Los del karting dicen que en este pueblo nadie conduce como ellos. Me he apostado una paella.'], ['Tía Empar', 'Ve a la avenida Neptú con algo rápido y no me dejes en ridículo.']],
    cps: [[97620, 14270], [97818, 14433], [97988, 14588], [98100, 14700], [98087, 14857], [98034, 14947], [97770, 14705], [97585, 14552], [97366, 14379], [97324, 14214], [97391, 14070]],
    go: function () { mt = -1; this.i = 0; goal(road(97410, 14075), 7, 'Ponte en la salida de avinguda Neptú con un coche'); },
    up: function (dt) {
      var T1 = this; if (mt === -1) { if (here(true)) { mt = 0; var c = A.pcar, w = W.nearWay(c.x, c.z, true); c.vx = c.vz = 0; c.h = Math.atan2(-.72, -.69); ['descapotable', 'berlina', 'buggy'].forEach(function (t, i) { var b = 7 + i * 6.5, r = A.newCar(t, c.x + .72 * b * (i ? .9 : 1) + (i % 2 ? 1 : -1) * .6, c.z + .69 * b, c.h, ['#2b8a8f', '#8e3b6f', '#f2c230'][i]); r.lock = true; r.mode = 'rival'; r.cp = 0; r.top = 25 + i * 1.4; rivals.push(r); }); G.cd = 3.4; goal(road.apply(null, this.cps[0]), 11, 'Prepárate…'); } return; }
      if (G.cd > 0) { var a = Math.ceil(G.cd); G.cd -= dt; if (A.pcar) { A.pcar.vx = A.pcar.vz = 0; } var b = Math.ceil(G.cd); if (b !== a) { Snd.beep(b > 0 ? 440 : 880); if (b < 4) toast(b > 0 ? String(b) : '¡Ya!', '', .9); } if (G.cd <= 0) this.t0 = G.t; return; }
      if (!A.pcar) { this.out = (this.out || 0) + dt; if (this.out > 12) return failM('Has abandonado la carrera'); } else this.out = 0;
      rivals.forEach(function (r) { var q = road.apply(null, T1.cps[Math.min(r.cp, 10)]); if (r.cp < 11) { var me = Math.hypot(r.x - (A.pcar || P).x, r.z - (A.pcar || P).z), ah = r.cp > T1.i; A.chase(r, q[0], q[1], dt, r.top * (ah && me > 60 ? .74 : !ah && me > 50 ? 1.2 : 1)); if (Math.hypot(r.x - q[0], r.z - q[1]) < 13) { r.cp++; r.path = null; } } else A.drive(r, dt, -.3, 0, true); });
      var pos = 1 + rivals.filter(function (r) { if (r.cp !== T1.i) return r.cp > T1.i; var q = G.goal, m = A.pcar || P; return Math.hypot(r.x - q.x, r.z - q.z) < Math.hypot(m.x - q.x, m.z - q.z); }).length; $('obj').textContent = 'Posición ' + pos + ' de 4 · Control ' + (this.i + 1) + ' de 11';
      if (here(true)) { this.i++; Snd.ding(); if (this.i > 10) { if (pos <= 2) endM(pos === 1 ? 400 : 250, pos === 1 ? '¡Primera posición! La paella la pagan ellos' : 'Segundo puesto, Empar lo da por bueno'); else failM('Has llegado ' + pos + '.º y había que quedar entre los dos primeros'); return; } goal(road.apply(null, this.cps[this.i]), 11, 'Control'); }
    } },
  { n: 'La furgoneta blanca', say: [['Tía Empar', '¡Un tal Ximo quiere vender mi arroz como si fuera suyo! Va en una furgoneta blanca con media libreta dentro.'], ['Tía Empar', 'Pégate a él o dale unos toquecitos hasta que pare. Toquecitos, ¿eh?']],
    go: function () { var c = A.spawnTraffic(P.x, P.z, 70, 130, 'furgo') || A.spawnTraffic(P.x, P.z, 40, 260, 'furgo'); this.c = c; c.lock = true; c.keep = true; c.mode = 'rival'; c.hp = 400; c.mood = 1; A.scene.remove(c.m); c.m = new T.Mesh(carGeometry('furgo', '#ffffff'), A.carMat); c.m.castShadow = true; A.scene.add(c.m); rivals.push(c); this.h = 0; this.near = 0; mt = 0; goal([c.x, c.z], 0, 'Alcanza la furgoneta de Ximo'); },
    hit: function () { if (G.t - (this.lt || 0) > 1) { this.h++; this.lt = G.t; } },
    up: function (dt) { var c = this.c, m = A.pcar || P, d = Math.hypot(c.x - m.x, c.z - m.z); if (mt === 0) { c.stun = Math.min(c.stun || 0, .35); A.traffic(c, dt, [], d < 90 ? 16.5 : 9); goalMove(c); if (d < 15) this.near += dt; $('obj').textContent = 'Persecución ' + Math.min(100, Math.round(this.near / 14 * 60 + this.h * 25)) + ' %'; if (this.near / 14 * 60 + this.h * 25 >= 100) { mt = 1; $('obj').textContent = 'Habla con Ximo'; } if (d > 420) failM('Ximo se ha escapado'); } else { A.drive(c, dt, -.6, 0, true); if (Math.hypot(c.vx, c.vz) < 1) { c.vx = c.vz = 0; } goalMove(c); G.goal.r = 9; if (mt === 1 && d < 9) { mt = 2; talk([['Ximo', '¡Vale, vale! Toma la libreta. Si yo solo quería saber por qué el mío sale pasado…'], ['Tú', 'Menos agua, Ximo. Menos agua.']], function () { endM(350, 'Solo falta celebrarlo'); }); } } } },
  { n: 'Nit de mascletà', say: [['Tía Empar', 'Esta noche hay arroz para todo el pueblo en els Pedregals. Falta la traca, y la autorización… está en trámite.'], ['Tía Empar', 'Recoge las tres cajas de cohetes. La patrulla andará detrás, así que despístalos antes de llegar a la playa.']],
    pts: [[97189, 14020], [97324, 14600], [97700, 14893]], go: function () { mt = 0; if (G.hour > 6 && G.hour < 20.6) G.hour = 20.7; this.set(); }, set: function () { var q = this.pts[mt]; goal(road(q[0], q[1]), 6, 'Caja de cohetes ' + (mt + 1) + ' de 3'); },
    up: function (dt) { if (mt < 3) { if (here()) { mt++; Snd.ding(); raise(Math.min(2, mt)); if (mt < 3) this.set(); else goal(road(97988, 14588), 9, 'Despista a la patrulla y ve a els Pedregals'); } } else if (mt === 3) { $('obj').textContent = G.alert ? 'Despista a la patrulla antes de llegar' : 'Ve a els Pedregals'; if (here() && !G.alert) { mt = 4; talk([['Tía Empar', '¡Ara sí! Señor pirotécnico, pot començar la mascletà!']], function () { G.fire = 26; endM(800, 'Daimús es tuyo. Sigue explorando, haz carreras de taxi y encuentra todas las páginas'); }); } } } }
];
function goalMove(c) { if (G.goal) { G.goal.x = c.x; G.goal.z = c.z; } }
function act() {
  if (G.talk) return dlgNext(); if (G.state !== 'play') return;
  var a = G.actn; if (!a) return; if (a.k === 'emp') { if (G.done >= MIS.length) return talk([['Tía Empar', Object.keys(G.pages).length < pageMesh.length ? 'Aún faltan páginas de la libreta, xiquet. Mira en los locales y en las esquinas del pueblo.' : 'La receta está completa. ¿Quieres que te diga el secreto? Menos agua.']]); var m = MIS[G.done]; talk(m.say, function () { mis = m; toast(m.n, 'Encargo ' + (G.done + 1) + ' de ' + MIS.length, 3); m.go(); }); }
  else if (a.k === 'shop') { if (G.cash < a.p) return toast('No te llega', 'Cuesta ' + a.p + ' €', 2); G.cash -= a.p; G.energy = 100; Snd.ding(); if (a.g) { G.sugar = 40; toast('Helado de turrón', 'Corres más rápido durante un rato', 3); } else toast('Arròs del senyoret', 'Energía al máximo', 3); save(); }
}
// carreras de taxi
function taxi(dt, x, z) {
  if (mis || G.talk) { if (G.tx) G.tx.p.hide = !!G.tx.on; return; } var t = G.tx;
  if (!t) { G.tw = (G.tw === undefined ? 5 : G.tw) - dt; if (A.pcar && G.tw < 0) { G.tw = 3; var p = A.spawnPed(x, z, 45, 110); if (p && p.ai === 'walk') { p.ai = 'race'; p.arm = 2.7; p.safe = true; p.keep = true; G.tx = { p: p }; } else if (p) A.peds.splice(A.peds.indexOf(p), 1); } return; }
  if (!t.on) { var d = Math.hypot(t.p.x - x, t.p.z - z); if (d > 190) { A.peds.splice(A.peds.indexOf(t.p), 1); G.tx = null; return; } if (A.pcar && d < 7 && Math.abs(A.speed(A.pcar)) < 2) { t.on = true; t.p.hide = true; var ids = Object.keys(W.adj), n, k = 0; do { n = W.map.N[ids[Math.floor(Math.random() * ids.length)]]; k++; } while (k < 50 && (Math.hypot(n[0] - x, n[1] - z) < 250 || Math.hypot(n[0] - x, n[1] - z) > 900)); var w = W.nearWay(n[0], n[1], true); t.f = Math.round(12 + Math.hypot(n[0] - x, n[1] - z) * .07); G.timer = 18 + Math.hypot(n[0] - x, n[1] - z) / 8.5; goal(n, 7, 'Lleva al pasajero a ' + (w && w.w.n || 'su casa')); toast('Pasajero a bordo', 'Carrera de ' + t.f + ' €', 2.6); } return; }
  if (!A.pcar || G.timer <= 0) { toast('Carrera perdida', A.pcar ? 'El pasajero llega tarde' : 'Has dejado tirado al pasajero', 3); drop(); return; }
  if (here(true) && Math.abs(A.speed(A.pcar)) < 4) { pay(t.f); Snd.ding(); toast('Carrera cobrada · +' + t.f + ' €', '', 3); save(); drop(); }
  function drop() { t.p.hide = false; t.p.x = x + 2; t.p.z = z + 1.5; t.p.arm = 0; t.p.keep = t.p.safe = false; t.p.ai = 'walk'; var w = W.nearWay(x, z); t.p.w = w.w; t.p.s = nearestS(w.w, x, z); t.p.o = w.w.w / 2 + 1.7; G.tx = null; G.tw = 14; G.timer = null; $('tim').className = ''; noGoal(); }
}

// ---------- población ----------
var parked = {}, foes = [], spT = 0;
function parkedInit() { }
function populate(x, z, dt) {
  spT -= dt; if (spT > 0) return; spT = .25; var weak = G.q === 'baja' || G.weak, nT = weak ? 9 : 15, nP = weak ? 20 : 34, nK = weak ? 14 : 24, tr = 0, pk = 0, hr = G.hour; if (hr < 6 || hr > 23.5) { nP = Math.round(nP * .35); nT = Math.round(nT * .5); }
  A.cars.slice().forEach(function (c) { var d = Math.hypot(c.x - x, c.z - z); if (c === A.pcar || c.keep && d < 500 || c.mode === 'rival' || c.mode === 'patrol') return; if (c.mode === 'traffic') { if (d > 230 || c.stuck > 14 && d > 50 || c.hp <= 0 && d > 80) return A.delCar(c); tr++; } else if (c.mode === 'idle') { if (d > 125) { delete parked[c.pid]; return A.delCar(c); } pk++; } else if (d > 170) A.delCar(c); });
  if (tr < nT) A.spawnTraffic(x, z, G.t < 3 ? 25 : 90, 200);
  if (pk < nK) { for (var i = 0; i < W.parks.length; i++) { var p = W.parks[i], d = Math.hypot(p.x - x, p.z - z); if (d < 110 && (d > 55 || G.t < 3 || G.tp) && !parked[i]) { if (A.cars.some(function (o) { return Math.hypot(o.x - p.x, o.z - p.z) < 5; })) continue; var c = A.newCar(['utilitario', 'berlina', 'utilitario', 'furgo', 'berlina', 'descapotable', 'utilitario', 'buggy'][p.s % 8], p.x, p.z, p.h, PAINT[p.s % 10]); c.pid = i; parked[i] = 1; if (++pk >= nK) break; } } }
  A.peds.slice().forEach(function (p) { if (p === P || p === EMP || p.keep) return; if (Math.hypot(p.x - x, p.z - z) > 95) A.peds.splice(A.peds.indexOf(p), 1); }); if (A.peds.length < nP) { A.spawnPed(x, z, G.t < 3 ? 8 : 38, 75); A.spawnPed(x, z, G.t < 3 ? 8 : 38, 75); } G.tp = false;
}

// ---------- cámara ----------
var cp = new T.Vector3(40, 9, 40), ct = new T.Vector3(), shake = 0, cdist = 6;
function camera(dt) {
  var c = A.pcar, m = c || P, ty = (c ? c.y + 1.35 : P.y + 1.5), v = c ? Math.abs(A.speed(c)) : 0; G.look -= dt;
  if (c) { if (G.look < 0 && v > 1.5) { var tgt = c.h + Math.PI + (A.speed(c) < -2 ? Math.PI : 0); G.yaw += angDiff(tgt, G.yaw) * Math.min(1, dt * 2.6); G.pit += (.2 - G.pit) * Math.min(1, dt * 1.5); } } else if (joy.id !== null && G.look < 0 && P.sp > 2) G.yaw += angDiff(P.h + Math.PI, G.yaw) * Math.min(1, dt * .55) * Math.abs(joy.x);
  var D = c ? (G.port ? 8.6 : 7.2) + v * .055 : G.port ? 5.4 : 4.6, dx = Math.sin(G.yaw) * Math.cos(G.pit), dz = Math.cos(G.yaw) * Math.cos(G.pit), dy = Math.sin(G.pit), ok = D;
  for (var s = .8; s <= D; s += .45) { var x = m.x + dx * s, z = m.z + dz * s, b = W.blocked(x, z); if (b && ty + dy * s < b.h + .3) { ok = Math.max(1, s - .7); break; } }
  cdist += (ok - cdist) * Math.min(1, dt * (ok < cdist ? 16 : 3)); var cx = m.x + dx * cdist, cz = m.z + dz * cdist, cy = Math.max(ty + dy * cdist + (c ? .5 : .15), Math.max(W.height(cx, cz), W.SEA) + .45);
  shake *= 1 - 5 * dt; cam.position.set(cx + (Math.random() - .5) * shake, cy + (Math.random() - .5) * shake, cz); ct.set(m.x, ty, m.z); cam.lookAt(ct); var f = (G.port ? 72 : 60) + v * .28; if (Math.abs(cam.fov - f) > .3) { cam.fov += (f - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); }
}

// ---------- fuegos artificiales y humo ----------
var FX = null; function fxInit() { var g = new T.BufferGeometry(), n = 1400; g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3).fill(-99), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3)); FX = { n: n, i: 0, p: [], pts: new T.Points(g, new T.PointsMaterial({ size: 1.1, map: tex(glow('255,255,255')), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })) }; FX.pts.frustumCulled = false; scene.add(FX.pts); }
function spark(x, y, z, vx, vy, vz, c, l, gr) { FX.p[FX.i] = { x: x, y: y, z: z, vx: vx, vy: vy, vz: vz, c: c, l: l, m: l, g: gr }; FX.i = (FX.i + 1) % FX.n; }
function fx(dt) {
  if (!FX) fxInit(); if (G.fire > 0) { G.fire -= dt; G.ft = (G.ft || 0) - dt; if (G.ft < 0) { G.ft = .25 + Math.random() * .5; var m = A.pcar || P, z0 = m.z + (Math.random() - .5) * 90, x0 = W.coastX(z0) + 35 + Math.random() * 60, y0 = 38 + Math.random() * 30, c = new T.Color().setHSL(Math.random(), .95, .6); for (var k = 0; k < 85; k++) { var a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), s = 11 + Math.random() * 5; spark(x0, y0, z0, Math.sin(b) * Math.cos(a) * s, Math.cos(b) * s, Math.sin(b) * Math.sin(a) * s, c, 1.7 + Math.random() * .7, 5); } Snd.boom(); } }
  var a1 = FX.pts.geometry.attributes, live = 0; for (var i = 0; i < FX.p.length; i++) { var p = FX.p[i]; if (!p) continue; if (p.l > 0) { p.l -= dt; p.vy -= p.g * dt; p.vx *= 1 - dt * .9; p.vy *= 1 - dt * .5; p.vz *= 1 - dt * .9; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; live++; } var q = Math.max(0, p.l / p.m); a1.position.setXYZ(i, p.x, p.l > 0 ? p.y : -99, p.z); a1.color.setXYZ(i, p.c.r * q, p.c.g * q, p.c.b * q); } FX.pts.visible = live > 0; if (live) a1.position.needsUpdate = a1.color.needsUpdate = true;
}
var white2 = new T.Color(.9, .85, .7), warm = new T.Color(1, .6, .2);

// ---------- mapa ----------
var mctx, mt2 = 0;
function blips() { var L = []; if (!mis && G.done <= MIS.length) L.push([EMP.x, EMP.z, '#e8740c', 'E']); if (G.goal) L.push([G.goal.x, G.goal.z, '#e8740c', '']); if (G.way) L.push([G.way[0], G.way[1], '#c22a5a', '']); if (G.tx && !G.tx.on && !mis) L.push([G.tx.p.x, G.tx.p.z, '#d9a800', 'T']); if (G.alert) A.cars.forEach(function (c) { if (c.mode === 'patrol') L.push([c.x, c.z, '#1d4f9f', '']); }); rivals.forEach(function (c) { L.push([c.x, c.z, '#8e3b6f', '']); }); return L; }
function minimap(x, z, h) {
  var c = $('mc'), s = c.width, g = mctx || (mctx = c.getContext('2d')), k = s / (A.pcar ? 260 : 170), M = W.mini, B = W.map.box; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#4fa9c9'; g.fillRect(0, 0, s, s); g.translate(s / 2, s * .6); g.rotate(G.yaw); g.scale(k, k); g.translate(-x, -z); g.drawImage(M, B[0], B[2], B[1] - B[0], B[3] - B[2]);
  if (G.gps) { g.strokeStyle = '#e8740c'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); G.gps.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.stroke(); }
  var ca = Math.cos(G.yaw), sa = Math.sin(G.yaw); g.setTransform(1, 0, 0, 1, 0, 0); blips().forEach(function (b) { var dx = (b[0] - x) * k, dz = (b[1] - z) * k, X = dx * ca - dz * sa, Y = dx * sa + dz * ca, cx = s / 2, cy = s * .6, r = Math.hypot(X, Y + s * .1), R = s * .43; X += cx; Y += cy; if (r > R) { X = cx + (X - cx) * R / r; Y = s / 2 + (Y - s / 2) * R / r; } g.fillStyle = '#fff'; g.beginPath(); g.arc(X, Y, s * .052, 0, 7); g.fill(); g.fillStyle = b[2]; g.beginPath(); g.arc(X, Y, s * .04, 0, 7); g.fill(); if (b[3]) { g.fillStyle = '#fff'; g.font = '700 ' + s * .06 + 'px Rubik,sans-serif'; g.textAlign = 'center'; g.fillText(b[3], X, Y + s * .022); } });
  g.translate(s / 2, s * .6); g.rotate(G.yaw - h + Math.PI); g.scale(1, 1); g.fillStyle = '#fff'; g.strokeStyle = '#123a5c'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -s * .06); g.lineTo(s * .042, s * .045); g.lineTo(0, s * .024); g.lineTo(-s * .042, s * .045); g.closePath(); g.stroke(); g.fill();
}
function bigMap(on) { if (G.state !== 'play') return; G.pause = on; $('map').className = on ? 'on' : ''; if (!on) { last = performance.now(); return; } drawBig(); setTimeout(function () { var m = A.pcar || P, w = $('mapw'), c = $('big'), B = W.map.box, sc = c.clientWidth / (B[1] - B[0]); w.scrollLeft = (m.x - B[0]) * sc - w.clientWidth / 2; w.scrollTop = (m.z - B[2]) * sc - w.clientHeight / 2; }, 30); }
function drawBig() {
  var c = $('big'), M = W.mini, B = W.map.box, k = 1.25 * M.width / (B[1] - B[0]); c.width = M.width * 1.25; c.height = M.height * 1.25; var g = c.getContext('2d'); g.setTransform(k, 0, 0, k, -B[0] * k, -B[2] * k); g.drawImage(M, B[0], B[2], B[1] - B[0], B[3] - B[2]);
  if (G.gps) { g.strokeStyle = '#e8740c'; g.lineWidth = 8; g.beginPath(); G.gps.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.stroke(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; var seen = {}; W.map.w.forEach(function (w) { if (!w.n || w.len < 70) return; var q = W.wayAt(w, w.len / 2), kk = w.n; if (seen[kk] && seen[kk].some(function (p) { return Math.hypot(p[0] - q.x, p[1] - q.z) < 420; })) return; (seen[kk] = seen[kk] || []).push([q.x, q.z]); var a = Math.atan2(q.dz, q.dx); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI; g.save(); g.translate(q.x, q.z); g.rotate(a); g.font = '500 9px Rubik,sans-serif'; g.lineWidth = 3; g.strokeStyle = 'rgba(255,253,247,.95)'; g.strokeText(w.n, 0, 0); g.fillStyle = '#4a4238'; g.fillText(w.n, 0, 0); g.restore(); });
  var li = 0; function lab(x, z, t, col, r) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, z, r + 2, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); if (t) { var ly = z + (li++ % 2 ? r + 8 : -r - 7); g.font = '700 9.5px Rubik,sans-serif'; g.lineWidth = 3; g.strokeStyle = '#fff'; g.strokeText(t, x, ly); g.fillStyle = '#23313d'; g.fillText(t, x, ly); } }
  W.locs.forEach(function (l) { lab(l.x, l.z, l.n, l.k === 'gel' ? '#1d7f9c' : l.k === 'rest' ? '#b5402b' : '#3d7a4a', 4.5); }); blips().forEach(function (b) { lab(b[0], b[1], b[3] === 'E' ? 'Tía Empar' : b[3] === 'T' ? 'Pasajero' : '', b[2], 8); }); var m = A.pcar || P; lab(m.x, m.z, 'Tú', '#123a5c', 8);
}
function mapTap(e) { var c = $('big'), r = c.getBoundingClientRect(), B = W.map.box, x = B[0] + (e.clientX - r.left) / r.width * (B[1] - B[0]), z = B[2] + (e.clientY - r.top) / r.height * (B[3] - B[2]); if (G.way && Math.hypot(G.way[0] - x, G.way[1] - z) < 40) { G.way = null; G.gps = null; } else { var w = W.nearWay(x, z, true); G.way = w ? [w.x, w.z] : [x, z]; } G.gt = 0; gpsTick(1); drawBig(); }
function gpsTick(dt) { G.gt = (G.gt || 0) - dt; if (G.gt > 0) return; G.gt = 1.4; var t = G.way || (G.goal && [G.goal.x, G.goal.z]), m = A.pcar || P; if (!t) { G.gps = null; return; } var d = Math.hypot(t[0] - m.x, t[1] - m.z); if (d < 25) { G.gps = null; if (G.way && d < 14) G.way = null; return; } var r = W.route(m.x, m.z, t[0], t[1]); r = r.slice(W.onPath(r, m.x, m.z)); r.unshift([m.x, m.z]); G.gps = r; }

// ---------- sonido, todo sintetizado ----------
var Snd = (function () {
  var c, out, eng, eg, ef, sea, sg, sir, sirg, mus, st = 1, nt = 0, step = 0, S = {};
  var ST = [{ n: 'Radio apagada' },
    { n: 'Ràdio Marjal', b: 84, ch: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], r: 50, k: [1, 0, 0, 0, 1, 0, 0, 1], w: 'triangle' },
    { n: 'Ona Taronja', b: 122, ch: [[0, 3, 7, 10], [5, 8, 12, 15], [8, 12, 15, 19], [10, 14, 17, 20]], r: 45, k: [1, 0, 1, 0, 1, 0, 1, 0], w: 'sawtooth' },
    { n: 'Pedregals FM', b: 104, ch: [[0, 4, 7, 9], [2, 5, 9, 12], [7, 11, 14, 16], [0, 4, 7, 12]], r: 48, k: [1, 0, 0, 1, 0, 0, 1, 0], w: 'square' }];
  function noiseB() { var b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; } var nb;
  function tone(f, t, d, v, w, dst, sl) { var o = c.createOscillator(), g = c.createGain(); o.type = w || 'sine'; o.frequency.setValueAtTime(f, t); if (sl) o.frequency.exponentialRampToValueAtTime(sl, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(dst || out); o.start(t); o.stop(t + d + .05); }
  function burst(t, d, v, f, q, ty, dst) { var s = c.createBufferSource(), g = c.createGain(), l = c.createBiquadFilter(); s.buffer = nb; l.type = ty || 'lowpass'; l.frequency.value = f; l.Q.value = q || 1; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(l); l.connect(g); g.connect(dst || out); s.start(t, Math.random()); s.stop(t + d); }
  function safe(f) { return function () { if (c && c.state === 'running') try { f.apply(null, arguments); } catch (e) { } }; }
  S.start = function () { try { if (c) return c.resume(); var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; c = new AC(); c.resume(); out = c.createGain(); out.connect(c.destination); S.vol(); nb = noiseB(); eng = c.createOscillator(); eng.type = 'sawtooth'; var e2 = c.createOscillator(); e2.type = 'square'; S.e2 = e2; ef = c.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 300; eg = c.createGain(); eg.gain.value = 0; eng.connect(ef); e2.connect(ef); ef.connect(eg); eg.connect(out); eng.start(); e2.start(); sea = c.createBufferSource(); sea.buffer = nb; sea.loop = true; var sf = c.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 520; sg = c.createGain(); sg.gain.value = 0; sea.connect(sf); sf.connect(sg); sg.connect(out); sea.start(); sir = c.createOscillator(); sir.type = 'triangle'; sirg = c.createGain(); sirg.gain.value = 0; sir.connect(sirg); sirg.connect(out); sir.start(); mus = c.createGain(); mus.gain.value = 0; mus.connect(out); nt = c.currentTime + .2; } catch (e) { c = null; } };
  S.vol = function () { if (out) out.gain.value = G.vol; }; S.mute = function (m) { if (c) m ? c.suspend() : c.resume(); };
  S.tick = function (dt) { if (!c || c.state !== 'running') return; var t = c.currentTime, car = A.pcar, v = car ? Math.abs(A.speed(car)) : 0, gear = Math.floor(v / 9.5), rv = car ? 42 + (v - gear * 9.5) * 7.5 + gear * 11 + (thrIn ? 14 : 0) : 40; eng.frequency.setTargetAtTime(rv, t, .06); S.e2.frequency.setTargetAtTime(rv * .503, t, .06); ef.frequency.setTargetAtTime(260 + v * 26 + (thrIn ? 300 : 0), t, .08); eg.gain.setTargetAtTime(car && car.hp > 0 ? .05 + (thrIn ? .035 : 0) : 0, t, .1); var m = car || P, d = Math.max(0, W.coastX(m.z) - m.x); sg.gain.setTargetAtTime(clamp(1 - d / 230, 0, 1) * (.09 + .05 * Math.sin(G.t * .7)), t, .3); sir.frequency.setTargetAtTime(700 + 260 * Math.sin(G.t * 4.2), t, .03); sirg.gain.setTargetAtTime(S.sn ? .022 : 0, t, .2); mus.gain.setTargetAtTime(car && st ? .5 : 0, t, .25);
    var q = ST[st]; if (st && car) while (nt < t + .25) { if (nt < t - .5) nt = t + .05; var e = 60 / q.b / 2, bar = Math.floor(step / 8) % 4, ch = q.ch[bar], i = step % 8, hz = function (n) { return 440 * Math.pow(2, (n + q.r - 69) / 12); }; if (q.k[i]) { tone(120, nt, .16, .34, 'sine', mus, 42); } if (i % 4 === 2) burst(nt, .13, .13, 1900, .8, 'bandpass', mus); burst(nt, .035, .035, 7000, 1, 'highpass', mus); if (i % 2 === 0 || q.b > 110) tone(hz(ch[0] - 12), nt, e * .9, .2, 'triangle', mus); if (i === 0 || i === 3 || i === 6) ch.forEach(function (n) { tone(hz(n + 12), nt, e * 2.2, .032, q.w, mus); }); var r = Math.sin(step * 12.9 + st * 7) * 43758; r -= Math.floor(r); if (r > .48) tone(hz(ch[Math.floor(r * 40) % 4] + 24), nt, e * 1.6, .06, 'sine', mus); nt += e * (i % 2 ? .92 : 1.08); step++; } };
  S.next = function () { st = (st + 1) % ST.length; toast(ST[st].n, st ? 'Radio del coche' : '', 1.6); }; S.siren = function (o) { S.sn = o; };
  S.horn = safe(function () { tone(392, c.currentTime, .4, .11, 'square'); tone(494, c.currentTime, .4, .1, 'square'); }); S.honk = safe(function (d) { tone(349, c.currentTime, .28, .07 / (1 + d * .08), 'square'); }); S.ding = safe(function () { tone(784, c.currentTime, .18, .16); tone(1175, c.currentTime + .09, .3, .16); }); S.beep = safe(function (f) { tone(f, c.currentTime, .22, .2, 'square'); }); S.win = safe(function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, c.currentTime + i * .13, .42, .16, 'triangle'); }); }); S.lose = safe(function () { [392, 330, 262].forEach(function (f, i) { tone(f, c.currentTime + i * .2, .4, .15, 'triangle'); }); }); S.door = safe(function () { burst(c.currentTime, .12, .4, 420); }); S.crash = safe(function (v) { burst(c.currentTime, .32, Math.min(.65, v * .05), 1500); tone(90, c.currentTime, .2, .3, 'sine', out, 40); }); S.skid = safe(function () { burst(c.currentTime, .12, .05, 2400, 5, 'bandpass'); }); S.boom = safe(function () { burst(c.currentTime + .12, .9, .55, 240); burst(c.currentTime + .4, .6, .05, 5000, 1, 'highpass'); });
  return S;
})();
var thrIn = false;

// ---------- bucle ----------
var fpsN = 0, fpsT = 0, slow = 0;
var EV = { crash: function (a, b, v) { var me = A.pcar, d = Math.min(Math.hypot(a.x - cam.position.x, a.z - cam.position.z)); if (d < 45) Snd.crash(v * 3 / (1 + d * .1)); [a, b].forEach(function (c) { if (c.mode === 'traffic') c.stun = 1.2 + Math.random(); if (c.mode === 'idle') c.mode = 'left'; }); if (a === me || b === me) { var o = a === me ? b : a; shake = Math.min(.45, v * .05); if (mis === MIS[3] && mis.c === o) mis.hit(); if (o.mode === 'patrol') raise(Math.max(1, G.alert)); else if (v > 9 && o.mode === 'traffic') { G.heat = (G.heat || 0) + 1; if (G.heat > 2) { raise(1); G.heat = 0; } } } }, bump: function (c, p, v) { if (c === A.pcar) { G.heat = (G.heat || 0) + 1.5; Snd.crash(6); if (G.heat >= 2) { raise(Math.min(3, G.alert + 1)); G.heat = 0; } } } };
function loop(now) { requestAnimationFrame(loop); var dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (G.pause) return; tick(dt); if (!window.__nodraw) renderer.render(scene, cam); perf(dt); }
function perf(dt) { if (G.q !== 'auto' || G.state !== 'play') return; fpsN++; fpsT += dt; if (fpsT > 3) { var f = fpsN / fpsT; fpsN = fpsT = 0; if (f < 34) slow++; else slow = Math.max(0, slow - 1); if (slow === 2 && (G.auto || 1.5) > 1) { G.auto = 1; size(); slow = 0; } else if (slow === 2 && !G.weak) { G.weak = true; quality(); slow = 0; } } }
function tick(dt) {
  G.t += dt; G.hour = (G.hour + dt / 60) % 24; var c = A.pcar, m = c || P;
  if (G.state === 'menu') { var a = G.t * .05 + 2.35; W.setTime(19.1, { x: 20, z: 0 }, G.t); cam.position.set(70 + Math.cos(a) * 120, 24, 10 + Math.sin(a) * 120); cam.lookAt(-10, 12, -10); W.update(20, 0, 900); populate(26, 10, dt); foes = A.cars.concat(A.peds); A.cars.forEach(function (q) { if (q.mode === 'traffic') A.traffic(q, dt, foes); }); A.peds.forEach(function (p) { if (p !== P && p !== EMP) A.pedAI(p, dt, A.cars); }); A.draw(dt, cam.position, W.night, G.t); return; }
  if (c) { var steer = (K.a || K.arrowleft ? 1 : 0) - (K.d || K.arrowright ? 1 : 0) - joy.x, thr = (K.w || K.arrowup || btn.gas ? 1 : 0) - (K.s || K.arrowdown || btn.brk ? 1 : 0), hand = K[' '] || btn.hand; if (G.talk) { thr = 0; hand = true; } thrIn = thr > 0; c.brk = thr < 0 || hand; A.drive(c, dt, thr, clamp(steer, -1, 1), hand); P.x = c.x; P.z = c.z; P.y = c.y; if (c.slip > 3.5 && Math.random() < .3) Snd.skid(); if (W.height(c.x, c.z) < -1.7) { toast('El coche se ha ahogado', 'La sal no perdona', 3); c.hp = 0; c.vx = c.vz = 0; P.hide = false; c.mode = 'left'; c.onHit = null; A.pcar = null; document.body.classList.remove('drv'); } if (c.hp < 35 && Math.random() < dt * 14) { if (!FX) fxInit(); spark(c.x + Math.sin(c.h) * 1.5, c.y + 1, c.z + Math.cos(c.h) * 1.5, (Math.random() - .5), 1.8, (Math.random() - .5), c.hp <= 0 ? warm : white2, .9, -1); } }
  else walk(dt);
  m = A.pcar || P; var x = m.x, z = m.z; populate(x, z, dt); foes = A.cars.concat(A.peds.filter(function (p) { return p !== P || !A.pcar; }));
  A.cars.forEach(function (q) { if (q === A.pcar) return; if (q.mode === 'traffic') { A.traffic(q, dt, foes); if (q.honk) { q.honk = false; var d = Math.hypot(q.x - x, q.z - z); if (d < 40) Snd.honk(d); } } else if (q.mode === 'left' || q.mode === 'idle') { if (Math.abs(q.vx) + Math.abs(q.vz) + Math.abs(q.spin) > .05) A.drive(q, dt, 0, 0, true); else q.v = 0; } });
  A.peds.forEach(function (p) { if (p !== P && p !== EMP && !(p.keep && p.hide)) A.pedAI(p, dt, A.cars); });
  EMP.h += angDiff(Math.atan2(x - EMP.x, z - EMP.z), EMP.h) * Math.min(1, dt * 3); EMP.arm = mis ? 0 : Math.max(0, 1.6 + Math.sin(G.t * 5) * .35) * (Math.hypot(x - EMP.x, z - EMP.z) > 6 ? 1 : 0);
  A.collide(EV); patrols(dt, x, z); if (mis && !G.talk) mis.up(dt); taxi(dt, x, z); pagesTick(x, z); G.heat = Math.max(0, (G.heat || 0) - dt * .06); G.sugar = Math.max(0, (G.sugar || 0) - dt);
  if (G.energy <= 0) { G.energy = 1; fade(function () { var q = ll(97470, 14460); respawn(q[0], q[1]); G.cash = Math.max(0, G.cash - 20); toast('Te has despertado en el consultorio', 'La cura son 20 €', 4); if (mis) failM('Necesitabas un descanso'); }); }
  // acciones de contexto
  G.actn = null; if (!A.pcar && !G.talk) { if (!mis && !(G.tx && G.tx.on) && Math.hypot(EMP.x - x, EMP.z - z) < 3.6) G.actn = { k: 'emp', t: 'Hablar' }; else W.locs.forEach(function (l) { if ((l.k === 'gel' || l.k === 'rest') && (Math.hypot(l.x - x, l.z - z) < 13 || (l.t || []).some(function (q) { return Math.hypot(q[0] - x, q[1] - z) < 3; }))) G.actn = { k: 'shop', t: l.k === 'gel' ? 'Helado 3 €' : 'Comer 12 €', p: l.k === 'gel' ? 3 : 12, g: l.k === 'gel' }; }); }
  var mk = G.goal && G.goal.r ? G.goal : !mis && !(G.tx && G.tx.on) ? G.tx && A.pcar ? G.tx.p : Math.hypot(EMP.x - x, EMP.z - z) > 4 ? EMP : null : null; MARK.visible = !!mk; if (mk) { MARK.position.set(mk.x, W.height(mk.x, mk.z) + 4.4, mk.z); var q = mk === EMP || G.tx && mk === G.tx.p ? .45 : clamp(mk.r / 5, .7, 2.6); MARK.scale.set(q, 1, q); MARK.rotation.y = G.t; MARK.material.opacity = .55 + .2 * Math.sin(G.t * 4); }
  camera(dt); W.setTime(G.hour, m, G.t); W.update(x, z, G.far); fx(dt); A.draw(dt, cam.position, W.night, G.t); if (!G.pause) { gpsTick(dt); hud(dt, x, z); Snd.tick(dt); }
}
var ht = 0, sn = '';
function hud(dt, x, z) {
  if (tt > 0 && (tt -= dt) <= 0) $('toast').className = ''; if (G.timer !== null && G.timer !== undefined) { G.timer -= G.talk ? 0 : dt; var s = Math.max(0, Math.ceil(G.timer)); $('tim').textContent = Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + s % 60; $('tim').className = 'on' + (s < 15 ? ' hot' : ''); }
  if (--mt2 < 0) { mt2 = 1; minimap(x, z, A.pcar ? A.pcar.h : P.h); } ht -= dt; if (ht > 0) return; ht = .14;
  var w = W.nearWay(x, z), g = W.ground(x, z), n = w && w.d < 24 && w.w.n ? w.w.n : g === 3 || g === 4 ? 'Platja de Daimús' : g === 2 ? 'Horta de Daimús' : w && w.w.rb ? 'Rotonda' : sn || 'Daimús'; if (n !== sn) { sn = n; $('street').textContent = n; }
  $('cash').textContent = Math.round(G.cash) + ' €'; $('clk').textContent = clock(); $('en').style.width = clamp(A.pcar ? A.pcar.hp : G.energy, 0, 100) + '%'; $('en').parentNode.className = A.pcar ? 'car' : ''; if (A.pcar) $('kmh').textContent = Math.round(Math.abs(A.speed(A.pcar)) * 3.6);
  var nc = !A.pcar && nearCar(); $('bcar').style.display = nc ? '' : 'none'; $('bact').style.display = G.actn ? '' : 'none'; if (G.actn) $('bact').textContent = G.actn.t; $('tip').textContent = touch ? '' : G.actn ? 'E · ' + G.actn.t : nc ? 'F · Subir al coche' : '';
}
boot();
