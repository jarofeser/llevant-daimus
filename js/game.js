// Llevant · juego: controles, cámara, misiones, sonido e interfaz
'use strict';
var $ = function (i) { return document.getElementById(i); };
var G = { t: 0, hour: 9.4, state: 'load', cash: 40, alert: 0, energy: 100, done: 0, pages: {}, q: 'auto', vol: .7, yaw: 2.2, pit: .22, look: 0, gps: null, way: null };
var SAVE = 'llevant-daimus-1';
try { var sv = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (sv) { G.cash = sv.cash; G.done = sv.done; G.pages = sv.pages || {}; G.calz = sv.calz || 0; G.abr = sv.abr || 0; G.nob = sv.nob || 0; G.dien = sv.dien === undefined ? 32 : sv.dien; G.q = sv.q || 'auto'; G.vol = sv.vol === undefined ? .7 : sv.vol; G.had = true; } } catch (e) { }
function save() { try { localStorage.setItem(SAVE, JSON.stringify({ cash: Math.round(G.cash), done: G.done, pages: G.pages, calz: G.calz || 0, abr: G.abr || 0, nob: G.nob || 0, dien: G.dien === undefined ? 32 : G.dien, q: G.q, vol: G.vol })); } catch (e) { } }

var renderer, scene, cam, P, last = 0, touch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
function fatal(m) { $('loadt').textContent = m; $('bar').style.display = 'none'; }
function boot() {
  if (!window.THREE) return fatal('No se ha podido cargar la biblioteca 3D. Revisa la conexión y recarga la página.');
  try { renderer = new T.WebGLRenderer({ canvas: $('c'), antialias: (window.devicePixelRatio || 1) < 2, powerPreference: 'high-performance' }); } catch (e) { return fatal('Este navegador no tiene WebGL activado, necesario para el 3D.'); }
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .92; renderer.shadowMap.type = T.PCFSoftShadowMap;
  scene = new T.Scene(); cam = new T.PerspectiveCamera(62, 1, .3, 4200); W.sky(scene);
  if (!renderer.capabilities.isWebGL2) return fatal('Este navegador es demasiado antiguo: hace falta WebGL 2 (iOS 15 o posterior, o un Chrome o Firefox actual).');
  var bad = function () { fatal('No se ha podido cargar el mapa. Recarga la página.'); }, got = 0;
  function pic(u) { return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { got++; $('fill').style.width = got * 4 + '%'; ok(im); }; im.onerror = no; im.src = u; }); }
  fetch('map.json?v=566044854').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (m) { return Promise.all([pic('ground.png')].concat(m.ot.map(function (t) { return pic('o/' + t + '.jpg'); }))).then(function (L) { var tl = {}; m.ot.forEach(function (t, i) { tl[t] = L[i + 1]; }); step(function () { W.build(m, L[0], tl, scene, ready, function (p) { $('fill').style.width = 56 + p * 44 + '%'; }); }); }); }).catch(function (e) { if (window.console) console.error(e); bad(); });
  window.addEventListener('resize', size); size();
}
function step(f) { $('loadt').textContent = 'Levantando Daimús…'; setTimeout(f, 40); }
var pr = 1;
function size() { var w = window.innerWidth, h = window.innerHeight; pr = Math.min(window.devicePixelRatio || 1, G.q === 'alta' ? 2 : G.q === 'baja' ? 1 : G.auto || 1.5); renderer.setPixelRatio(pr); renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 72 : 60; cam.updateProjectionMatrix(); G.port = w < h; }
function quality() { var low = G.q === 'baja', sh = !low && !(G.q === 'auto' && G.weak); renderer.shadowMap.enabled = sh; W.sun.castShadow = sh; W.lowVeg = low || G.weak; scene.traverse(function (o) { if (o.material && !o.isPoints) o.material.needsUpdate = true; }); G.far = low || G.weak ? 420 : G.q === 'alta' ? 900 : 680; scene.fog.near = G.far * .22; scene.fog.far = G.far; size(); }

// ---------- arranque ----------
var EMP, MARK, ARROW, pageMesh = [];
function ready() {
  A.init(scene); quality();
  P = A.player = A.newPed({ x: 26, z: 22, h: 2.4, sc: 1, safe: true, cSh: lin('#f08a24'), cPa: lin('#e9dfc8'), cSk: lin('#c98d63'), cHa: lin('#241812') }); P.vy = 0; starInit();
  var e = W.push(38, 4, .6); EMP = A.newPed({ x: e.x, z: e.z, h: 3.6, sc: .93, safe: true, cSh: lin('#2f6f9f'), cPa: lin('#3a3340'), cSk: lin('#dba884'), cHa: lin('#c9c5c0'), ai: 'race' });
  var g = new T.CylinderGeometry(2.4, 2.4, 9, 24, 1, true); MARK = new T.Mesh(g, new T.MeshBasicMaterial({ map: (function () { var t = tex(canvas(4, 64, function (g) { var q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(255,255,255,.95)'); g.fillStyle = q; g.fillRect(0, 0, 4, 64); })); return t; })(), color: 0xff8a1f, transparent: true, side: T.DoubleSide, depthWrite: false, fog: false })); MARK.visible = false; scene.add(MARK);
  makePages(); parkedInit(); fotoInit(); tapaInit(); futInit();
  window.addEventListener('keydown', key); window.addEventListener('keyup', key); pointer();
  $('load').className = 'off'; G.state = 'menu'; $('menu').className = 'on'; if (G.had) $('cont').textContent = 'Seguir jugando · ' + Math.round(G.cash) + ' €';
  if (touch) document.body.classList.add('touch'); requestAnimationFrame(loop); window.__ready = true;
}
function start() { if (G.state === 'play') return; G.state = 'play'; $('menu').className = ''; $('hud').className = 'on'; Snd.start(); last = performance.now(); if (!G.had && !G.done) toast('Habla con la tía Empar', 'Está en la plaza Colón, bajo la señal naranja'); if (touch && document.documentElement.requestFullscreen) try { var p = document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(function () { }); } catch (e) { } }

// ---------- controles ----------
var K = {}, joy = { x: 0, y: 0, id: null }, btn = {};
function key(e) { var d = e.type === 'keydown', k = e.key.toLowerCase(); if (FB.on) return futTecla(e, k); if (ASK && d && k >= '1' && k <= '4') { choose(+k - 1); return; } if (k.indexOf('arrow') === 0 || k === ' ') e.preventDefault(); if (d && !K[k] && G.state === 'play') { if (k === 'e' || k === 'enter') act(); if (k === 'q') act(true); if (k === 'x' && G.actn && G.actn.t3) pegaMoco(); if (k === 'f') useCar(); if (k === 'm') bigMap(true); if (k === 'r') Snd.next(); if (k === 'c') { fotoOn(); return; } if (k === 'h') horn(); if (k === ' ' && !A.pcar) jump(); } else if (d && k === 'escape') { if (TA.on) { tapaCierra(); return; } if (FO.on) { fotoOff(); return; } bigMap(false); closeMenu(); } K[k] = d; }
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
  tap('bcar', useCar); tap('bout', useCar); tap('bact', function () { act(); }); tap('bact2', function () { act(true); }); tap('bjump', jump); tap('bhorn', horn); tap('cont', start); tap('mini', function () { bigMap(true); }); ['Casa Carmen', 'Chiringuito Trangol', 'Mala Pécora', 'Supermercado Charter', 'Camping L’Aventura', 'Nou Salobre', 'El Portal', 'Plaça de la Barca', 'Bar No Bar', 'El 24 horas'].forEach(function (n, i) { tap('go' + i, function () { var l = n === 'Plaça de la Barca' ? W.barca : n === 'Bar No Bar' ? W.nobar : W.locs.filter(function (q) { return q.n === n; })[0]; G.way = [l.x, l.z]; G.gt = 0; gpsTick(1); bigMap(false); toast('Ruta a ' + (i === 2 ? 'C. C. Arena' : n.replace('Chiringuito ', '').replace('Supermercado ', '')), 'Sigue la línea naranja del minimapa', 3); }); }); tap('mapx', function () { bigMap(false); }); tap('bmenu', openMenu); tap('setx', closeMenu); tap('bradio', function () { Snd.next(); }); tap('dlg', dlgNext);
  tap('sq', function () { G.q = { auto: 'alta', alta: 'baja', baja: 'auto' }[G.q]; quality(); setTxt(); save(); }); tap('sv', function () { G.vol = G.vol > .6 ? 0 : G.vol ? .7 : .35; Snd.vol(); setTxt(); save(); }); tap('sh', function () { G.hour = (G.hour + 3) % 24; setTxt(); }); tap('sr', function () { closeMenu(); mis = null; clearMission(); respawn(26, 22); }); tap('swipe', function () { if (!G.sure) { G.sure = 1; $('swipe').textContent = '¿Seguro? Pulsa otra vez'; return; } G.cash = 40; G.done = 0; G.pages = {}; G.calz = 0; G.abr = 0; G.nob = 0; G.dien = 32; save(); location.reload(); });
  mapaInit(); document.addEventListener('contextmenu', function (e) { e.preventDefault(); }); document.addEventListener('gesturestart', function (e) { e.preventDefault(); }); document.addEventListener('touchmove', function (e) { if (!e.target.closest('.scr')) e.preventDefault(); }, { passive: false }); document.addEventListener('visibilitychange', function () { Snd.mute(document.hidden); K = {}; btn = {}; });
}
function openMenu() { G.pause = true; $('set').className = 'on'; setTxt(); } function closeMenu() { G.pause = false; $('set').className = ''; G.sure = 0; $('swipe').textContent = 'Empezar de cero'; last = performance.now(); }
function setTxt() { $('sq').textContent = 'Calidad: ' + { auto: 'automática', alta: 'alta', baja: 'baja' }[G.q]; $('sv').textContent = 'Sonido: ' + (G.vol > .6 ? 'alto' : G.vol ? 'bajo' : 'apagado'); $('sh').textContent = 'Son las ' + clock() + ' · avanzar 3 h'; $('stat').textContent = 'Encargos ' + Math.min(G.done, MIS.length) + ' de ' + MIS.length + ' · Páginas ' + Object.keys(G.pages).length + ' de ' + pageMesh.length + ' · Calzoncillos de Ricky ' + (G.calz || 0) + ' · Abrazos ' + (G.abr || 0) + ' · Dientes ' + (G.dien === undefined ? 32 : G.dien) + ' de 32'; }
function clock() { var h = Math.floor(G.hour), m = Math.floor((G.hour - h) * 60); return h + ':' + (m < 10 ? '0' : '') + m; }

// ---------- avisos y diálogo ----------
var tt = 0; function toast(a, b, s) { $('ta').textContent = a; $('tb').textContent = b || ''; $('toast').className = 'on'; tt = s || 4.5; }
var dq = [], dcb = null; function talk(lines, cb) { dq = lines.slice(); dcb = cb; dlgNext(); } function dlgNext() { if (ASK) return; if (!dq.length) { $('dlg').className = ''; G.talk = false; var f = dcb; dcb = null; if (f) f(); return; } var l = dq.shift(); G.talk = true; $('dn').textContent = l[0]; $('dt').textContent = l[1]; $('dlg').className = 'on'; }

// ---------- jugador ----------
function nearCar() { if (P.y > 1.2) return null; var b = null, bd = 4.2; A.cars.forEach(function (c) { if (c.lock) return; var d = Math.hypot(c.x - P.x, c.z - P.z); if (d < bd) { bd = d; b = c; } }); return b; }
function useCar() {
  if (G.state !== 'play' || G.talk || P.fall > 0) return; var c = A.pcar;
  if (c) { if (Math.abs(A.speed(c)) > 9) return toast('Frena un poco antes de bajar', '', 1.6); var ex = c.x + Math.cos(c.h) * 1.9, ez = c.z - Math.sin(c.h) * 1.9, h = W.push(ex, ez, .4); if (Math.hypot(h.x - ex, h.z - ez) > 1.4) { ex = c.x - Math.cos(c.h) * 1.9; ez = c.z + Math.sin(c.h) * 1.9; h = W.push(ex, ez, .4); } P.x = h.x; P.z = h.z; P.h = c.h; P.hide = false; P.arm = 0; c.mode = 'left'; c.onHit = null; A.pcar = null; G.yaw = c.h + Math.PI; document.body.classList.remove('drv'); Snd.door(); return; }
  c = nearCar(); if (!c) return toast('No hay ningún coche cerca', 'Acércate a uno aparcado o para uno en la calle', 2.2);
  if (c.mode === 'traffic') { var d = A.newPed({ x: c.x + Math.cos(c.h) * 1.7, z: c.z - Math.sin(c.h) * 1.7, ai: 'beach', h: c.h }); d.fear = 5; toast('«Xe! El meu cotxe!»', 'Al dueño no le ha hecho gracia', 2.4); if (W.ground(d.x, d.z) !== 3) { var w = W.nearWay(d.x, d.z); if (w) { d.ai = 'walk'; d.w = w.w; d.o = w.w.w / 2 + 1.7; d.dir = 1; d.pace = 1.4; d.s = nearestS(w.w, d.x, d.z); } } raise(1); } else if (c.mode === 'patrol') { raise(3); c.siren = false; }
  c.mode = 'player'; c.vx *= .4; c.vz *= .4; A.pcar = c; P.hide = true; P.seat = c.type === 'descapotable' || c.type === 'buggy' ? c : null; P.fall = 0; P.swim = false; G.yaw = c.h + Math.PI; G.pit = .2; G.look = 0; P.sp = 0; c.onHit = function (v) { Snd.crash(v); shake = Math.min(.5, v * .03); if (c.hp <= 0) toast('Coche averiado', 'Baja y busca otro', 3); }; document.body.classList.add('drv'); Snd.door(); $('cn').textContent = c.K.n; toast(c.K.n, touch ? 'Palanca para girar, pedales a la derecha' : 'WASD o flechas · espacio: freno de mano · F: bajar', 2.6);
}
function nearestS(w, x, z) { var b = 0, bd = 1e9; for (var s = 0; s < w.len; s += 3) { var p = W.wayAt(w, s), d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = s; } } return b; }
function jump() { if (!A.pcar && P.y <= Math.max(W.height(P.x, P.z), W.deck(P.x, P.z, P.y)) + .02 && !P.swim && !G.talk) { P.vy = 4.7; P.y += .03; } }
function horn() { if (A.pcar) { Snd.horn(); A.peds.forEach(function (p) { if (Math.hypot(p.x - A.pcar.x, p.z - A.pcar.z) < 14) p.fear = 2.5; }); } }
function walk(dt) {
  var ix = joy.x + (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0), iy = -joy.y + (K.w || K.arrowup ? 1 : 0) - (K.s || K.arrowdown ? 1 : 0), l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; l = 1; } if (G.drunk > 0) { var wz = woozy(ix, iy); ix = wz[0]; iy = wz[1]; l = Math.hypot(ix, iy); } if (G.talk || l < .12) l = 0;
  if (P.fall > 0) { A.pedAI(P, dt, []); return; }
  var run = K.shift || btn.run || (joy.id !== null && l > .93), top = P.swim ? 2 : run ? (G.sugar > 0 ? 9 : 6.3) : 2.7, sp = l * top; P.sp += (sp - P.sp) * Math.min(1, dt * 9);
  if (l) { var a = Math.atan2(ix, iy), dir = G.yaw + Math.PI - a; P.h += angDiff(dir, P.h) * Math.min(1, dt * 11); }
  P.x += Math.sin(P.h) * P.sp * dt; P.z += Math.cos(P.h) * P.sp * dt; var h = W.pushY(P.x, P.z, .36, P.y); P.x = h.x; P.z = h.z; var t = P.y < 1 && A.trunkHit(P.x, P.z, .3); if (t) { P.x += t[2]; P.z += t[3]; }
  if (P.y < 1.4) A.cars.forEach(function (c) { var dx = P.x - c.x, dz = P.z - c.z, f = dx * Math.sin(c.h) + dz * Math.cos(c.h), s = dx * Math.cos(c.h) - dz * Math.sin(c.h), hw = c.K.w / 2 + .3, hl = c.K.L / 2 + .3; if (Math.abs(f) < hl && Math.abs(s) < hw) { var v = Math.hypot(c.vx, c.vz); if (v > 5.5) { P.fall = .15; P.ft = 1.3; P.kx = c.vx * .7; P.kz = c.vz * .7; G.energy -= v * 2.2; Snd.crash(v); return; } if (hw - Math.abs(s) < hl - Math.abs(f)) { var q = (hw - Math.abs(s)) * Math.sign(s || 1); P.x += Math.cos(c.h) * q; P.z -= Math.sin(c.h) * q; } else { q = (hl - Math.abs(f)) * Math.sign(f || 1); P.x += Math.sin(c.h) * q; P.z += Math.cos(c.h) * q; } } });
  var B = W.map.box; P.x = Math.max(B[0] + 3, Math.min(P.x, W.coastX(P.z) + 170)); P.z = clamp(P.z, B[2] + 3, B[3] - 3);
  var gy = Math.max(W.height(P.x, P.z), W.deck(P.x, P.z, P.y)), sea = gy < W.SEA - .85; P.swim = sea; if (sea) { P.y += (W.SEA - .12 + Math.sin(G.t * 2) * .05 - P.y) * Math.min(1, dt * 5); P.vy = 0; } else { P.vy -= 13 * dt; P.y += P.vy * dt; if (P.y <= gy || P.vy <= 0 && gy > .02 && P.y - gy < .3) { P.y = gy; P.vy = 0; } }
  if (G.energy < 100) G.energy += dt * 1.6;
}
function respawn(x, z) { if (A.pcar) { P.hide = false; A.pcar.mode = 'left'; A.pcar = null; document.body.classList.remove('drv'); } var h = W.push(x, z, .6); P.x = h.x; P.z = h.z; P.y = 0; P.fall = 0; P.vy = 0; G.energy = 100; setAlert(0); G.bust = 0; A.cars.slice().forEach(function (c) { if (c.mode === 'patrol') A.delCar(c); }); }

// ---------- charlas: vecinos, cotilleos y personajes con estrella ----------
// Para cambiar lo que cuenta la gente, edita estas listas. n: 1 = sale de noticias o programas municipales reales de 2025-26; 0 = bobada inventada
var COTIS = [
  [1, 'Este verano pusieron cine en la playa. Me llevé silla, manta y nevera. De la película no me enteré, pero cené de maravilla.'],
  [1, 'Han abierto apartamentos turísticos nuevos en la playa. Mi cuñado ya ha llamado para preguntar si la paella va incluida. No va.'],
  [1, 'Ahora hay media maratón entre los pueblos de playa, la de Platges del Sud. Yo me la estoy preparando: de momento he hecho el recorrido en coche.'],
  [1, 'Las del club de patinaje han traído medalla de un campeonato de España. Yo me puse unos patines y traje una escayola.'],
  [1, 'En los Moros i Cristians de julio me vestí de moro. Hacía tanto calor que acabé el desfile hecho un charco.'],
  [1, 'Hicieron un encuentro de bolillos. Fui pensando que eran de pan. Ahora tengo un tapete.'],
  [1, 'Hay club de conversación en francés. Fui dos días y ya sé decir «paella» con acento.'],
  [1, 'En verano hay zumba en la playa, en la zona de la duna. Yo lo sigo desde la terraza, con una horchata. También se suda.'],
  [1, 'El ayuntamiento organizó una salida a Aqualandia. Volví con la espalda como un salmonete.'],
  [1, 'En la zona sur, donde estaba el minigolf, hicieron pista de 3x3 y calistenia. Me colgué de una barra y tuvieron que bajarme entre dos.'],
  [1, 'A la Cursa Popular del año pasado fueron más de ochocientas personas. Yo iba el primero... en la cola del almuerzo.'],
  [1, 'En septiembre hubo concierto en la plaza la Barca, con el Grup de Danses. Se me fue el pie solo y le pisé el callo a mi suegra.'],
  [1, 'En invierno somos tres mil y pico. En agosto, veinte mil, y todos aparcan en mi puerta.'],
  [1, 'La playa vuelve a estar para pasearla. Eso es mérito de mucha gente que se ha dejado la espalda, y hay que decirlo.'],
  [0, 'Hay una gaviota que roba cruasanes en el paseo. Le han puesto nombre. Dicen que ya acepta pedidos.'],
  [0, 'Mi vecino ha puesto chorizo en la paella. No hemos llamado a la policía, pero lo hemos hablado.'],
  [0, 'Llevo tres años buscando aparcamiento en Neptú. Ya me llega el correo al coche.'],
  [0, 'Dicen que en la rotonda hay un señor que lleva desde agosto dando vueltas. Que no encuentra la salida de Gandia.'],
  [0, 'He visto un pulpo en la orilla con mejor bronceado que yo. Y no se había puesto crema.'],
  [0, 'La sombrilla de mi suegro salió volando en julio. En Ibiza la están usando.'],
  [0, 'En el Charter me he encontrado a medio pueblo. He entrado a por pan y he salido con tres bautizos y una comunión.'],
  [0, 'Yo no soy cotilla. A mí me lo cuentan y yo solo lo reparto.'],
  [0, 'Las naranjas de este año están tan buenas que mi marido les habla. A mí no.'],
  [0, 'Han visto a uno conduciendo un buggy por la playa como un loco. ¿No serías tú?'],
  [0, 'Me apunté a pádel. He perdido cuatro pelotas, dos amigos y una muela.'],
  [0, 'El levante de ayer me ha cambiado las macetas con la vecina. Salgo ganando.'],
  [0, 'Si te comes doce pastissets no pasa nada. Lo sé porque voy por el once.'],
  [0, 'La tía Empar dice que su secreto es poner menos agua. Mi secreto es comer en casa de la tía Empar.'],
  [0, 'Los de Gandia dicen que su playa es mejor. Los de Gandia vienen aquí a aparcar.'],
  [0, 'Ayer vi salir el sol en la playa. No madrugué: es que no me había acostado.'],
  [0, 'Ricky ha vuelto a amanecer sin calzoncillos. Dice que se los quitó el viento. El viento, dice.'],
  [0, 'El día que Ricky se pasa de Alhambras verdes en el Trangol, la playa parece un tendedero.'],
  [0, 'Un alemán me preguntó por el centro histórico. Le enseñé mi garaje.'],
  [0, 'Cuidado con Trangol: vas a por unos kikos y vuelves tres horas después y sin zapatos.']
];
var SALUDO = ['Bon dia! Tú no eres de aquí, ¿no?', 'Xe, qué susto. Dime.', '¡Hombre! Te estaba buscando. Bueno, a ti no, a cualquiera.', 'Acércate, que esto no se puede decir alto.', 'Tengo prisa. Bueno, no tengo.', 'Ai, fill, ¿te has enterado?', '¿Tienes un minuto? Yo tengo la tarde entera.', 'Mira, justo lo estaba comentando.'];
var ADEU = ['Hala, a pasear. Y come algo, que estás en los huesos.', 'Adéu! No digas que te lo he contado yo.', 'Au, cacau!', 'Vete, vete, que se me quema el arroz.', 'Cuando quieras más, aquí estoy. Siempre estoy aquí.'];
var CIERTO = ['Y tan cierto. Salió en las noticias y en el programa de actos.', 'Eso es verdad verdadera. Lo mío ya lo he adornado un poco.'], TROLA = ['Me lo ha dicho mi prima, que se lo dijo la de la farmacia. Más verdad, imposible.', 'Verdad, verdad... Digamos que podría haber pasado.', 'Si no es verdad, merecía serlo.'];
var NOMS = ['Vicent', 'Amparo', 'Toni', 'Fina', 'Batiste', 'Conxa', 'Quique', 'Loles', 'Ximo', 'Remei', 'Nelo', 'Pura', 'Salva', 'Tere', 'Paco', 'Marisa', 'Rafa', 'Encarna', 'Voro', 'Lurdes'];
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
var ASK = null, baraja = [], STARS = [];
function ask(who, text, ops) { G.talk = true; ASK = ops; $('dn').textContent = who; $('dt').textContent = text; $('dlg').className = 'on ask'; var o = $('ops'); o.innerHTML = ''; ops.forEach(function (q, i) { var b = document.createElement('button'); b.textContent = (touch ? '' : (i + 1) + ' · ') + q[0]; b.addEventListener('click', function (e) { e.stopPropagation(); choose(i); }); o.appendChild(b); }); o.className = 'on'; }
function choose(i) { var q = ASK && ASK[i]; if (!q) return; ASK = null; $('ops').className = ''; $('dlg').className = ''; G.talk = false; if (q[1]) q[1](); }
function coti() { if (!baraja.length) { baraja = COTIS.slice(); for (var i = baraja.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = baraja[i]; baraja[i] = baraja[j]; baraja[j] = t; } } return baraja.pop(); }
function charla(p) {
  G.who = p; p.nom = p.nom || pick(NOMS); var c;
  function fin() { G.who = null; } function adeu() { talk([[p.nom, pick(ADEU)]], fin); }
  function sigue(pre) { c = coti(); ask(p.nom, (pre ? pre + ' ' : '') + c[1], [['¿Eso es verdad?', function () { ask(p.nom, pick(c[0] ? CIERTO : TROLA), [['Cuéntame otra', function () { sigue(''); }], ['Me voy', adeu]]); }], ['¿Y qué más se cuenta?', function () { sigue(''); }], ['Me voy, que tengo prisa', adeu]]); }
  sigue(p.met ? '¿Otra vez tú? Pues mira:' : pick(SALUDO)); p.met = true;
}
function near(x, z) { var b = null, bd = 2.3; A.peds.forEach(function (p) { if (p === P || p === EMP || p.hide || p.star || p.fall > 0 || p.fear > 0 || p.swim || !(p.ai === 'walk' || p.ai === 'beach' || p.ai === 'club')) return; var d = Math.hypot(p.x - x, p.z - z); if (d < bd && Math.abs(p.y - P.y) < 1) { bd = d; b = p; } }); return b; }
function starNear(x, z) { var b0 = null; for (var i = 0; i < STARS.length; i++) { var p = STARS[i]; if (!(p.sw > 0) && !p.anc && !(p.juanvi && p.air) && !(p.charly && !p.dia) && !(p.pasow && (AB || p.va)) && Math.hypot(p.x - x, p.z - z) < 2.8 && Math.abs(p.y - P.y) < 1 && (!b0 || Math.hypot(p.x - x, p.z - z) < Math.hypot(b0.x - x, b0.z - z))) b0 = p; } return b0; }

// Maricamala, personaje inventado: atiende La Última y sale corriendo a recibirte
function mari(p) {
  G.who = p; p.cool = 45; p.run = false; function fin() { G.who = null; p.cool = 45; }
  ask('Maricamala', pick(['¡Cariñooo! ¡Por fin! Un traguito de la botella especial, que la he abierto para ti. ¿Y Javi? ¿Dónde está Javi?', '¡Ay, qué alegría verte! Toma, bebe, que es digestivo. Oye, ¿y Javi? ¿No ha venido Javi?', '¡Tú! ¡Ven aquí! Botella especial, invita la casa. ¿Has visto a Javi? Le tengo guardado un taburete desde agosto.']), [
    ['Venga, un trago', function () { G.who = null; p.cool = 60; poison(); }],
    ['Javi no ha podido venir', function () { ask('Maricamala', pick(['¿Otra vez? La semana pasada tenía médico, la otra se le había muerto el pez. Dile que ese pez lleva muerto tres veces.', 'Pues dile que le quiero y que me debe catorce euros. En ese orden no: al revés.', 'Javi siempre igual. Vino a por hielo en julio y aún lo estoy esperando. ¿Te pongo lo suyo a ti?']), [['Pónmelo', function () { G.who = null; p.cool = 60; poison(); }], ['Mejor otro día', function () { talk([['Maricamala', 'Tú te lo pierdes, corazón. Y si ves a Javi, me lo traes de la oreja.']], fin); }]]); }],
    ['No, gracias, que conduzco', function () { talk([['Maricamala', 'Responsable y guapo, qué desperdicio. ¡Pues dame dos besos y tráeme a Javi!']], fin); }]
  ]);
}
// El del oxígeno, personaje inventado: bastón, respirador, lengua larga y mano más larga
var BUFA = ['¿Tú eres de putas o de gin-tonics? Yo gasté media herencia en las dos cosas. La otra media la malgasté.', 'En los ochenta me metí de todo. Ahora me meto en la cama a las nueve y también veo cosas.', '¿Nos vamos de farra? Conozco un puticlub buenísimo. Cerró en el noventa y cuatro, pero yo sigo teniendo mesa.', 'Me dijeron que las drogas me iban a dejar tonto. Se equivocaron: tonto ya venía de casa.', 'Cuarenta años trabajando y lo único que tengo cotizado son los afters de Cullera.', 'El médico me ha quitado el tabaco, el alcohol y el puterío. Le he quitado yo a él el saludo.'];
function bufa(p) {
  G.who = p; function fin() { G.who = null; } function palo(prob, no) { return function () { if (Math.random() < prob) { G.who = null; p.sw = .75; } else ronda(no); }; }
  function ronda(pre) { p.li = p.li === undefined ? Math.floor(Math.random() * BUFA.length) : (p.li + 1) % BUFA.length; ask('El del oxígeno', (pre ? pre + ' ' : '') + BUFA[p.li], [
    [pick(['Cuente, cuente, jefe', 'Qué vida la suya']), palo(.15, pick(['Así me gusta, juventud con oído.', 'Tú sí que sabes.']))],
    [pick(['¿A su edad? ¡Pero si no puede ni con el bastón!', 'Eso se lo está inventando']), palo(.65, pick(['Te libras porque me he quedado sin aire.', 'Repite eso, que no llevo el oído puesto.']))],
    [pick(['Eso no está bien, abuelo', 'Me voy, que me esperan']), palo(.4, pick(['¿Dónde vas? Si no he empezado.', 'Bah. Siéntate, que aún no has oído la buena.']))],
    ['Adiós, jefe', function () { talk([['El del oxígeno', 'Eso, huye. Todos huís. ¡Y tráeme una cazalla!']], fin); }]
  ]); }
  ronda('');
}
// Mike el silencioso, personaje inventado: dueño del Trangol, barba, pocas palabras y mano floja
var FLOJA = ['Como coger un lenguado.', 'Sin fuerza, pero con cariño.', 'Has apretado tú por los dos.', 'Un calamar habría apretado más.', 'Ni una palabra. Ni un músculo.'];
function mike(p) {
  var N = 'Mike el silencioso'; G.who = p; p.visto = true; function fin() { G.who = null; } function dice(t) { return function () { talk([[N, t]], fin); }; }
  ask(N, pick(['...', 'Ei.', 'Hola.', 'Mm.']), [
    ['¿Qué tal, Mike?', dice(pick(['Bien.', 'Tirando.', 'Mm.']))],
    ['¿Qué me recomiendas?', dice(pick(['Kikos.', 'Alhambra. Verde.', 'Sentarte.']))],
    ['¿Tú eres el dueño?', dice(pick(['(Se señala la camiseta.)', 'Sí.']))],
    ['Adiós, Mike', function () { talk([[N, 'Au.']], function () { fin(); p.hold = 0; p.sh = 1.9; }); }]
  ]);
}
// te ve, se acerca, te da la mano floja y vuelve a su sitio; se repite cada vez que te vas y vuelves
function mikeTick(p, dt, d, to) {
  p.y = W.height(p.x, p.z); p.arm = 0; p.sp = 0;
  if (p.hold > 0) { p.hold -= dt; p.sh = 0; if (p.asi) { P.arm = 0; p.asi = false; } p.h += angDiff(to, p.h) * Math.min(1, dt * 8); return; }
  var ok = !A.pcar && !P.swim && P.y < 2 && P.fall <= 0 && !(G.die > 0);
  if (p.sh > 0) {
    p.sh -= dt; if (!ok || d > 2.2) p.sh = 0;
    var up = Math.min(1, p.sh * 4, (1.9 - p.sh) * 4), q = p.sh > 0 && P.sp < .5 && !(G.sip > 0);
    // el brazo derecho queda a un lado: se giran un poco para que las manos coincidan
    p.h += angDiff(to + .4, p.h) * Math.min(1, dt * 9); p.arm = p.sh > 0 ? 20 + up * (1.02 + Math.sin(G.t * 9) * .05) : 0;
    if (q) { P.h += angDiff(to + Math.PI + .4, P.h) * Math.min(1, dt * 9); P.arm = 10 + up * (1.1 + Math.sin(G.t * 9) * .05); p.asi = true; } else if (p.asi) { P.arm = 0; p.asi = false; }
    return;
  }
  if (d > 15) p.visto = false;
  var va = ok && !p.visto && !G.talk && d < 11 && Math.hypot(P.x - p.hx, P.z - p.hz) < 14, tx = va ? P.x : p.hx, tz = va ? P.z : p.hz, D = Math.hypot(tx - p.x, tz - p.z);
  if (va && D < 1.12) { p.visto = true; p.sh = 1.9; toast('Mike te da la mano floja', pick(FLOJA), 2.8); return; }
  if (D > (va ? 1 : .3)) {
    var a = Math.atan2(tx - p.x, tz - p.z), ox = p.x, oz = p.z, sp = va ? 2.1 : 1.2; if (p.det > 0) { p.det -= dt; a += p.ds * 1.25; }
    p.h += angDiff(a, p.h) * Math.min(1, dt * 7); var k = W.push(p.x + Math.sin(a) * sp * dt, p.z + Math.cos(a) * sp * dt, .34); p.x = k.x; p.z = k.z; p.sp = sp;
    if (Math.hypot(p.x - ox, p.z - oz) < sp * dt * .4 && !(p.det > 0)) { p.det = .45; p.ds = Math.random() < .5 ? 1 : -1; } if (va && D < 3) p.arm = 20.9;
  } else if (d < 10) p.h += angDiff(to, p.h) * Math.min(1, dt * 4);
}
function starInit() {
  var o = W.arena, q = o.at(2, -23.6), t = tex(canvas(128, 128, function (g) { g.translate(64, 66); g.beginPath(); for (var i = 0; i < 10; i++) { var a = i * .6283 - 1.5708, r = i % 2 ? 24 : 56; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#8a4b00'; g.stroke(); g.fillStyle = '#ffd23f'; g.fill(); }));
  function mk(e, f, n) { var p = A.newPed(e); p.star = f; p.nom = n; p.safe = p.keep = true; p.ai = 'star'; p.hx = p.x; p.hz = p.z; p.spr = new T.Sprite(new T.SpriteMaterial({ map: t, fog: false })); p.spr.scale.set(.62, .62, 1); scene.add(p.spr); STARS.push(p); return p; }
  var m = mk({ x: q[0], z: q[1], y: o.H1, h: Math.atan2(o.nx, o.nz), sc: 1.1, cSh: lin('#e0245e'), cPa: lin('#2a1a30'), cSk: lin('#e8b48f'), cHa: lin('#ffd23f') }, mari, 'Maricamala'); m.acc = [['peluca', lin('#ffd23f')], ['falda', lin('#e0245e')], ['abanico']]; m.up = true;
  var h = W.push(BUFA_AT[0], BUFA_AT[1], .8), c = mk({ x: h.x, z: h.z, h: 1, sc: .95, cSh: lin('#dfe3dc'), cPa: lin('#6b5a48'), cSk: lin('#d39a72'), cHa: lin('#e6e4df') }, bufa, 'El del oxígeno'); c.acc = [['oxigeno'], ['baston']];
  // detrás de la primera mesa, junto a la barra del Trangol
  var l = W.locs.filter(function (q) { return q.n === 'Chiringuito Trangol'; })[0], ux = (l.t[2][0] - l.t[1][0]) / 5, uz = (l.t[2][1] - l.t[1][1]) / 5, pe = lin('#3a261a');
  var s = mk({ x: l.t[1][0] - ux * 3.7 + uz * 1.2, z: l.t[1][1] - uz * 3.7 - ux * 1.2, h: Math.atan2(ux, uz), sc: 1.04, cSh: lin('#17363d'), cPa: lin('#cbb489'), cSk: lin('#d39a72'), cHa: pe }, mike, 'Mike el silencioso'); s.acc = [['barba', pe], ['camiseta']]; s.mike = true; charlyInit(mk); amigosInit(mk); ancianaInit(mk); h24Init(mk); juanviInit(mk); ivanInit(mk); tetesInit(mk);
}
var BUFA_AT = [-207.9, -226.4];
// campistas por la calle interior del camping, solo cuando estás cerca
var acampan = [];
function campistas(x, z) {
  var d = Math.hypot(x + 885, z - 115); if (acampan.length && d > 230) { A.peds = A.peds.filter(function (p) { return acampan.indexOf(p) < 0; }); acampan = []; }
  if (acampan.length || d > 190) return; var w = W.map.w.filter(function (q) { return q.n === 'Camping L’Aventura'; })[0]; if (!w) return;
  for (var i = 0; i < 7; i++) { var s = 14 + i * 21, q = W.wayAt(w, s), o = (i % 2 ? 1 : -1) * (.7 + i % 3 * .5); acampan.push(A.newPed({ x: q.x - q.dz * o, z: q.z + q.dx * o, ai: 'walk', keep: true, w: w, s: s, o: o, dir: i % 2 ? 1 : -1, pace: .8 + i * .07 })); }
}
function gente(dt, x, z) {
  campistas(x, z);
  if (G.talk && G.who) G.who.hold = .4; else if (!G.talk) G.who = null;
  STARS.forEach(function (p) {
    var dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz), to = Math.atan2(dx, dz); p.spr.position.set(p.x, p.y + 2.45 + Math.sin(G.t * 2.4) * .07, p.z); p.spr.visible = Math.hypot(x - p.x, z - p.z) < 130;
    if (p.mike) mikeTick(p, dt, d, to); else if (p.charly) { if (esNoche() || !charlyDia(p, dt, d, to)) { p.dia = false; charlyTick(p, dt, d, to); } } else if (p.ricky) rickyTick(p, dt, d, to); else if (p.pasow) pasowTick(p, dt, d, to); else if (p.anc) ancianaTick(p, dt, d, to); else if (p.salva) salvaTick(p, dt, d, to); else if (p.juanvi) juanviTick(p, dt, d, to); else if (p.gol) golTick(p, dt, d);
    else if (p.up) {
      p.cool = Math.max(0, (p.cool || 0) - dt); var see = !A.pcar && P.y > 3 && d < 24 && !(G.die > 0) && !G.talk && !(p.cool > 0) && P.fall <= 0; p.arm = p.run ? 2.6 : .8 + Math.sin(G.t * 3) * .5;
      if (see && !p.run) { p.run = true; toast('¡Que viene Maricamala!', 'Y trae la botella', 2.4); Snd.ding(); } if (!see && d > 26 || P.y < 2) p.run = false;
      var tx = p.run ? P.x : p.hx, tz = p.run ? P.z : p.hz, sp = p.run ? 5.6 : 1.5, D = Math.hypot(tx - p.x, tz - p.z), stop = p.run ? 1.4 : .3;
      if (p.run && D < 1.9 && !G.talk) { p.sp = 0; mari(p); return; }
      if (p.hold > 0) { p.hold -= dt; p.sp = 0; p.h += angDiff(to, p.h) * Math.min(1, dt * 8); return; }
      if (D > stop) { var a = Math.atan2(tx - p.x, tz - p.z), ox = p.x, oz = p.z; if (p.det > 0) { p.det -= dt; a += p.ds * 1.25; } p.h += angDiff(a, p.h) * Math.min(1, dt * 9); var k = W.pushY(p.x + Math.sin(a) * sp * dt, p.z + Math.cos(a) * sp * dt, .34, p.y); p.x = k.x; p.z = k.z; if (Math.hypot(p.x - ox, p.z - oz) < sp * dt * .4 && !(p.det > 0)) { p.det = .45; p.ds = Math.random() < .5 ? 1 : -1; } p.sp = sp; } else { p.sp = 0; if (d < 12 && P.y > 3) p.h += angDiff(to, p.h) * Math.min(1, dt * 5); }
    } else {
      p.sp = 0; p.y = W.height(p.x, p.z); if (d < 9) p.h += angDiff(to, p.h) * Math.min(1, dt * 4);
      if (p.sw > 0) { var b = p.sw; p.sw -= dt; p.arm = p.sw > .3 ? 2.7 : Math.max(.2, 2.7 * p.sw / .3); if (b > .2 && p.sw <= .2 && d < 3.4 && P.fall <= 0) { G.energy = Math.max(0, G.energy - 18); P.fall = .15; P.ft = .9; P.kx = dx / (d || 1) * 3; P.kz = dz / (d || 1) * 3; shake = .3; Snd.crash(7); toast('¡Bastonazo!', '−18 de salud. ' + pick(['Por listo.', 'Y porque te tiene cariño.', 'Conserva la puntería.']), 3); } } else p.arm = .12;
    }
  });
}

// ---------- los calzoncillos de Ricky, personaje inventado ----------
// Cada amanecer se decide cómo acabó Ricky la noche en el Trangol: si se pasó de Alhambras verdes, amanecen muchos más
var RK = { m: [], dia: null, t: 0, hoy: false, avis: false }, RKTX = null, RKG = null;
var RKF = ['Talla L de «lo he vuelto a hacer».', 'Todavía huelen a kikos.', 'Con arena de serie.', 'Los de la suerte. No le funcionaron.', 'Mejor cogerlos con dos dedos.', 'Le quedan pocos en el cajón.', 'Uno menos para la lavadora de Ricky.', 'Dice que los pierde «por el viento».', 'Estos los estrenó anoche.', 'Seis Alhambras verdes, un calzoncillo menos.'];
function rkInit() {
  var s = new T.Shape(); s.moveTo(-.36, .25); s.lineTo(.36, .25); s.lineTo(.37, .02); s.quadraticCurveTo(.16, -.02, .1, -.25); s.lineTo(-.1, -.25); s.quadraticCurveTo(-.16, -.02, -.37, .02); s.closePath();
  RKG = new T.ExtrudeGeometry(s, { depth: .045, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 2, curveSegments: 8 }); var p = RKG.attributes.position, u = RKG.attributes.uv; for (var i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + .4) / .8, (p.getY(i) + .3) / .6);
  RKTX = [['#ffffff', '#2f62b5', 'rayas'], ['#f7f3ea', '#d23b3b', 'corazones'], ['#2f7d45', '#f3e6b8', 'lunares'], ['#e9b44c', '#5a3417', 'leopardo'], ['#8fc7e8', '#ffffff', 'peces'], ['#fafafa', '#c9ccd0', 'liso']].map(function (c) {
    return new T.MeshLambertMaterial({ side: T.DoubleSide, map: tex(canvas(256, 192, function (g) {
      g.fillStyle = c[0]; g.fillRect(0, 0, 256, 192); g.fillStyle = g.strokeStyle = c[1]; var x, y, n = 0;
      if (c[2] === 'rayas') for (x = 6; x < 256; x += 22) g.fillRect(x, 0, 7, 192);
      else if (c[2] !== 'liso') for (y = 48; y < 200; y += 32) for (x = (n++ % 2) * 18 + 14; x < 256; x += 36) { g.beginPath(); if (c[2] === 'corazones') { g.moveTo(x, y + 9); g.bezierCurveTo(x - 17, y - 4, x - 7, y - 14, x, y - 5); g.bezierCurveTo(x + 7, y - 14, x + 17, y - 4, x, y + 9); g.fill(); } else if (c[2] === 'lunares') { g.arc(x, y, 7, 0, 7); g.fill(); } else if (c[2] === 'leopardo') { g.lineWidth = 5; g.arc(x, y, 7, x % 5, x % 5 + 4.6); g.stroke(); } else { g.ellipse(x, y, 10, 5, 0, 0, 7); g.moveTo(x + 8, y); g.lineTo(x + 17, y - 6); g.lineTo(x + 17, y + 6); g.fill(); } }
      g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(0, 30, 256, 3); g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 3; g.beginPath(); g.moveTo(112, 34); g.quadraticCurveTo(108, 110, 128, 150); g.moveTo(144, 34); g.quadraticCurveTo(148, 80, 118, 124); g.stroke();
      g.fillStyle = '#23313d'; g.fillRect(0, 12, 256, 22); g.fillStyle = '#ffffff'; g.font = '900 17px Rubik,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RICKY  RICKY  RICKY', 128, 24);
    })) });
  });
}
function rkSitio(x, z) {
  for (var k = 0; k < 60; k++) {
    var cerca = Math.random() < .65, a = cerca ? -411 + (Math.random() - .5) * 260 : -760 + Math.random() * 1500, b = W.coastX(a) - 3 - Math.random() * 46;
    if (W.ground(b, a) !== 3 || W.height(b, a) < W.SEA + .2 || W.push(b, a, .9).on || A.trunkHit(b, a, .8) || Math.hypot(b - x, a - z) < 16) continue;
    if (RK.m.some(function (m) { return Math.hypot(m.position.x - b, m.position.z - a) < 9; })) continue; return [b, a];
  } return null;
}
function rkPon(x, z) { var q = rkSitio(x, z); if (!q) return; if (!RKG) rkInit(); var m = new T.Mesh(RKG, RKTX[Math.floor(Math.random() * RKTX.length)]); m.position.set(q[0], W.height(q[0], q[1]) + .2, q[1]); m.rotation.set(-1.05, Math.random() * 6.28, 0, 'YXZ'); m.scale.setScalar(1.15); m.castShadow = true; scene.add(m); RK.m.push(m); }
function rkTick(dt, x, z) {
  var d = G.dia === undefined ? (G.dia = 0) : G.dia, h = G.hour; if (RK.h !== undefined && RK.h < 6 && h >= 6 && h < 12) d = ++G.dia; RK.h = h;
  if (RK.dia !== d) { RK.dia = d; RK.hoy = Math.random() < .55; RK.avis = false; var n = (RK.hoy ? 9 : 3) - RK.m.length; for (var j = RK.m.length - 1; j >= 0 && n < 0; j--) if (Math.hypot(RK.m[j].position.x - x, RK.m[j].position.z - z) > 40) { scene.remove(RK.m[j]); RK.m.splice(j, 1); n++; } while (n-- > 0) rkPon(x, z); }
  RK.t += dt; if (RK.t > 50) { RK.t = 0; if (RK.m.length < (RK.hoy ? 5 : 2)) rkPon(x, z); }
  if (!RK.avis && !G.talk && W.ground(x, z) === 3) { RK.avis = true; toast(RK.hoy ? 'Anoche Ricky se pasó de Alhambras' : 'Noche tranquila en el Trangol', RK.hoy ? 'La arena está llena de sus calzoncillos. Recógelos' : 'Aun así, Ricky ha perdido algún calzoncillo', 3.8); }
  for (var i = RK.m.length - 1; i >= 0; i--) {
    var m = RK.m[i], D = Math.hypot(m.position.x - x, m.position.z - z); m.visible = D < 160; if (!m.visible) continue; m.rotation.z = Math.sin(G.t * 2.2 + i * 1.7) * .1;
    if (D < 1.35 && !A.pcar && P.y < 2 && !P.swim && P.fall <= 0 && !G.talk) { scene.remove(m); RK.m.splice(i, 1); G.calz = (G.calz || 0) + 1; Snd.ding(); var five = G.calz % 5 === 0; pay(five ? 30 : 5); save(); toast(five ? 'Ricky te lo agradece · +30 €' : 'Calzoncillos de Ricky · +5 €', five ? 'Llevas ' + G.calz + '. «Guárdamelos, que esta noche salgo»' : pick(RKF) + ' Llevas ' + G.calz, 3); }
  }
}

// ---------- modo foto y plaza reservada ----------
var FO = { on: false, pose: 0, dist: 4 }, BAH = null;
var POSES = [['De pie', 0], ['Saludando', 2.6], ['Señalando', 1.5]];
// en la plaza reservada de Piles aparca un coche cualquiera, distinto cada vez
function fotoTick(dt, x, z) {
  var r = W.reservada; if (!r) return; var d = Math.hypot(x - r[0], z - r[1]); if (BAH && (BAH.dead || BAH !== A.pcar && d > 60 && Math.hypot(BAH.x - r[0], BAH.z - r[1]) > 3)) BAH = null;
  if (!BAH && d < 115 && (d > 45 || G.t < 3) && !A.cars.some(function (o) { return Math.hypot(o.x - r[0], o.z - r[1]) < 5; })) BAH = A.newCar(pick(['utilitario', 'furgo', 'descapotable', 'buggy', 'utilitario']), r[0], r[1], r[2] + (Math.random() < .5 ? Math.PI : 0));
}
function fotoOn() {
  if (FO.on || G.state !== 'play' || G.talk || G.pause || G.die > 0 || P.fall > 0 || P.swim) return;
  FO.on = G.pause = true; FO.b = { x: P.x, y: P.y, z: P.z, h: P.h, arm: P.arm, sp: P.sp, yaw: G.yaw, pit: G.pit, fov: cam.fov }; FO.car = A.pcar; K = {}; btn = {}; joy.x = joy.y = 0; P.sp = 0;
  FO.pose = 0; FO.dist = 0; MARK.visible = false; $('hud').className = ''; $('foto').className = 'on'; fotoPose();
}
function fotoPose() {
  var b = FO.b, c = FO.car; P.x = b.x; P.y = b.y; P.z = b.z; P.h = b.h; P.arm = POSES[FO.pose][1];
  if (!FO.dist) { G.yaw = (c ? c.h : P.h) + (c ? .75 : .25); G.pit = c ? .16 : .04; FO.dist = c ? 5.6 : 3.2; }
  $('fpose').style.display = FO.car ? 'none' : ''; $('fpose').textContent = POSES[FO.pose][0];
}
function fotoFrame() {
  var c = FO.car, m = c || P, ty = c ? c.y + .95 : P.y + 1.15, ok = FO.dist, cp = Math.cos(G.pit), dx = Math.sin(G.yaw) * cp, dz = Math.cos(G.yaw) * cp, dy = Math.sin(G.pit);
  for (var s = .8; s <= FO.dist; s += .3) if (W.camHit(m.x + dx * s, m.z + dz * s, ty + dy * s, P.y)) { ok = Math.max(1, s - .5); break; }
  var x = m.x + dx * ok, z = m.z + dz * ok; P.ghost = false; cam.position.set(x, Math.max(ty + dy * ok, Math.max(W.height(x, z), W.SEA) + .3), z); ct.set(m.x, ty, m.z); cam.lookAt(ct); var f = G.port ? 62 : 48; if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); }
  STARS.forEach(function (p) { p.spr.visible = false; }); A.draw(0, cam.position, W.night, G.t); if (!window.__nodraw) renderer.render(scene, cam);
}
function fotoOff() {
  if (!FO.on) return; var b = FO.b; fotoCerrar(); P.x = b.x; P.y = b.y; P.z = b.z; P.h = b.h; P.arm = b.arm; P.sp = 0; G.yaw = b.yaw; G.pit = b.pit; cam.fov = b.fov; cam.updateProjectionMatrix(); STARS.forEach(function (p) { p.spr.visible = true; });
  FO.on = G.pause = false; $('foto').className = ''; $('hud').className = 'on'; last = performance.now();
}
function fotoDispara() {
  fotoFrame(); if (window.__nodraw) renderer.render(scene, cam); Snd.door(); var s = renderer.domElement, w = s.width, h = s.height, u = Math.min(w, h), b = Math.round(u * .025), pie = Math.round(u * .11), k = canvas(w + b * 2, h + b + pie, function (g) {
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w + b * 2, h + b + pie); g.drawImage(s, b, b); g.fillStyle = '#123a5c'; g.textBaseline = 'middle'; g.font = '400 ' + Math.round(pie * .46) + 'px Shrikhand,Georgia,serif'; g.fillText('Llevant', b * 1.6, h + b + pie * .52); g.textAlign = 'right'; g.font = '500 ' + Math.round(pie * .28) + 'px Rubik,Arial,sans-serif'; g.fillText((sn || 'Daimús') + ' · ' + clock(), w + b * .4, h + b + pie * .53);
  });
  $('fl').className = ''; void $('fl').offsetWidth; $('fl').className = 'on';
  k.toBlob(function (q) { if (!q || !FO.on) return; fotoCerrar(); FO.blob = q; FO.url = URL.createObjectURL(q); $('fimg').src = FO.url; $('fver').className = 'on'; }, 'image/jpeg', .92);
}
function fotoGuardar() {
  if (!FO.blob) return; var n = 'llevant-daimus.jpg', f = null; try { f = new File([FO.blob], n, { type: 'image/jpeg' }); } catch (e) { }
  function baja() { var a = document.createElement('a'); a.href = FO.url; a.download = n; document.body.appendChild(a); a.click(); a.remove(); }
  if (touch && f && navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(function (e) { if (e && e.name !== 'AbortError') baja(); }); else baja();
}
function fotoCerrar() { $('fver').className = ''; $('fimg').removeAttribute('src'); if (FO.url) URL.revokeObjectURL(FO.url); FO.url = FO.blob = null; }
function fotoInit() {
  if (W.reservada) W.parks = W.parks.filter(function (p) { return Math.hypot(p.x - W.reservada[0], p.z - W.reservada[1]) > 6; }); // nadie aparca en la plaza reservada
  function t(id, f) { $(id).addEventListener('click', function (e) { e.preventDefault(); f(); }); }
  t('bfoto', function () { fotoOn(); }); t('fpose', function () { FO.pose = (FO.pose + 1) % POSES.length; fotoPose(); }); t('fmas', function () { FO.dist = Math.max(1.6, FO.dist * .82); }); t('fmen', function () { FO.dist = Math.min(14, FO.dist * 1.22); });
  t('fdisp', fotoDispara); t('fsal', fotoOff); t('fgu', fotoGuardar); t('fotra', fotoCerrar);
}

// ---------- Charly, personaje inventado: va borracho del Trangol a Casa Carmen y quiere ir a Gandía ----------
var CH = null, CHR = null, CHB = null;
var CHD = ['¿Vamos a Gandía?', '¿Vamos a Gandía o qué?', 'Tío. Tío. ¿Vamos a Gandía?', '¡Que quiero ver a la del autoenchufable!', 'En Gandía está la del autoenchufable', '¿Y si vamos a Gandía?', 'Diez minutos y estamos en Gandía', '¿Tienes coche? ¡Pues a Gandía!', 'La del autoenchufable me espera', '¿Hoy vamos a Gandía? ¿Sí? ¿Hoy?', 'Gandía. Tú y yo. Ahora.', '¿Por qué no estamos en Gandía?', 'No voy borracho. ¿Vamos a Gandía?', 'Un ratito a Gandía y volvemos', '¿Te he dicho ya lo de Gandía?'];
var CHS = ['¿Quién ha movido la calle?', 'Ganndíaaa, Ganndíaaa...', 'Una más y me voy', '¿Dónde está el Trangol?', 'La del autoenchufable...', '¿Esto es Gandía?', '*hip*'];
var CHC = ['¿Ya hemos llegado?', '¡A Gandía, a Gandía!', 'Por aquí no se va a Gandía', 'Tira, tira, que está ahí al lado', '¡Le voy a dar una sorpresa a la del autoenchufable!', 'Si vomito no es por ti', '¿Y ahora? ¿Ya es Gandía?', 'Pon la radio y a Gandía'];
function chDi(t, s) { // bocadillo sobre la cabeza
  var g = CHB.g, L = [''], w = 470, i; g.clearRect(0, 0, 512, 208); g.font = '700 42px Rubik,Arial,sans-serif'; t.split(' ').forEach(function (p) { var u = (L[L.length - 1] + ' ' + p).trim(); if (g.measureText(u).width > w - 24) L.push(p); else L[L.length - 1] = u; });
  var h = 26 + L.length * 48, y = 184 - h, r = 26; g.beginPath(); g.moveTo(21 + r, y); g.arcTo(491, y, 491, y + h, r); g.arcTo(491, y + h, 21, y + h, r); g.lineTo(276, y + h); g.lineTo(250, 206); g.lineTo(236, y + h); g.arcTo(21, y + h, 21, y, r); g.arcTo(21, y, 491, y, r); g.closePath(); g.fillStyle = '#fffaf0'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#123a5c'; g.stroke();
  g.fillStyle = '#1c2b36'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (i = 0; i < L.length; i++) g.fillText(L[i], 256, y + 38 + i * 48); CHB.t.needsUpdate = true; CHB.s = s || 3.3;
}
function chOtra(L) { var t; do t = pick(L); while (t === CHB.u); CHB.u = t; chDi(t); }
function charlyInit(mk) {
  // camino a pie del Trangol a Casa Carmen, calculado sobre el mapa del juego esquivando muros y árboles
  var R = [[-201, -407.5], [-202.5, -382], [-207, -376], [-225, -349], [-252, -322], [-253.5, -319], [-253.5, -311.5], [-259.5, -305.5], [-256.5, -296.5], [-249, -289], [-234, -266.5], [-234, -262], [-228, -256], [-208.5, -229], [-205.5, -223]], S = [0]; for (var i = 1; i < R.length; i++) S.push(S[i - 1] + Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]));
  CHR = { p: R, s: S, l: S[S.length - 1] }; var s = Math.random() * CHR.l, q = chAt(s), h = W.push(q[0], q[1], .4);
  CH = mk({ x: h.x, z: h.z, h: 0, sc: 1.02, cSh: lin('#3f9bb5'), cPa: lin('#d8c9a4'), cSk: lin('#e0a483'), cHa: lin('#5a3d28') }, charly, 'Charly'); CH.acc = [['botella']]; CH.charly = true; CH.s = s; CH.dir = Math.random() < .5 ? 1 : -1; CH.tum = 9; CH.fase = Math.random() * 6; CH.pau = 0;
  var c = canvas(512, 208, function () { }), t = tex(c); t.generateMipmaps = false; t.minFilter = T.LinearFilter; CHB = { g: c.getContext('2d'), t: t, s: 0, n: 1 }; CHB.m = new T.Sprite(new T.SpriteMaterial({ map: t, fog: false, transparent: true })); CHB.m.scale.set(1.95, .79, 1); CHB.m.visible = false; scene.add(CHB.m);
}
// punto de su ruta, pegado a la acera
function chAt(s) { var R = CHR.p, S = CHR.s, i = 1; while (i < R.length - 1 && S[i] < s) i++; var a = R[i - 1], b = R[i], l = S[i] - S[i - 1] || 1, t = clamp((s - S[i - 1]) / l, 0, 1), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, x = a[0] + dx * l * t, z = a[1] + dz * l * t; return [x, z]; }
function chCerca(x, z) { var b = null, m = 1e9; for (var s = 0; s <= CHR.l; s += 2) { var q = chAt(s), d = Math.hypot(q[0] - x, q[1] - z); if (d >= m) continue; for (var t = .5; t < d; t += .5) if (W.push(x + (q[0] - x) * t / d, z + (q[1] - z) * t / d, .3).on) break; if (t >= d) { m = d; b = s; } } return b; }
function charly(p) {
  if (p.dia) return charlyTarde(p); var N = 'Charly'; G.who = p; CHB.s = 0; function fin() { G.who = null; CHB.n = 1.5; } function dice(t) { return function () { talk([[N, t]], fin); }; }
  ask(N, pick(['¡Hombreee! ¡Mi mejor amigo! ¿Cómo te llamabas? Da igual. ¿Vamos a Gandía?', 'Escúchame. Escúchame bien. Gandía. ¿Sí o sí?', 'Llevo toda la tarde diciéndoselo a esa farola y no se decide. ¿Tú vienes a Gandía?']), [
    ['Venga, vamos a Gandía', dice(pick(['¡ESE ES MI AMIGO! Tú conduces, que yo veo tres carreteras. Busca un coche y me subo.', '¿De verdad? No me lo digas si no es verdad, que lloro. ¡Coge un coche, corre!']))],
    ['¿Quién es la del autoenchufable?', dice(pick(['¿Cómo que quién es? LA del autoenchufable. Si te lo tengo que explicar, es que no has estado en Gandía.', 'La vi una vez, en agosto. O era una farola. Pero yo sé que me está esperando.', 'Uf. Es que no hay palabras. Bueno, hay una: autoenchufable.']))],
    ['Charly, vas fino', dice(pick(['¿Fino yo? Fino está el suelo, que no para quieto.', 'He tomado dos. Dos cajas. Pero estoy perfecto para ir a Gandía.']))],
    ['Mañana vamos, te lo juro', function () { talk([[N, pick(['¿Mañana? ¿Me lo juras? Vale. Te espero aquí. ¿Ya es mañana?', 'Eso me dijiste ayer. Y yo te creo, porque eres mi mejor amigo. ¿Cómo te llamabas?'])]], function () { fin(); p.va = false; p.cool = 60; }); }]
  ]);
}
function charlyTick(p, dt, d, to) {
  var c = A.pcar, B = CHB, a, k; p.fase += dt; p.cool = Math.max(0, (p.cool || 0) - dt); p.sp = 0; p.arm = .35 + Math.sin(p.fase * 1.7) * .16;
  // en el coche, de copiloto
  if (p.car) {
    if (c === p.car) { k = c.type === 'descapotable' || c.type === 'buggy'; p.hide = !k; p.x = c.x - Math.cos(c.h) * .4 - Math.sin(c.h) * .12; p.z = c.z + Math.sin(c.h) * .4 - Math.cos(c.h) * .12; p.y = c.y - .2; p.h = c.h; p.arm = 1.05; p.fall = 0; }
    else { c = p.car; p.car = null; p.hide = false; k = W.push(c.x - Math.cos(c.h) * 1.9, c.z + Math.sin(c.h) * 1.9, .4); p.x = k.x; p.z = k.z; p.y = W.height(p.x, p.z); if (!(G.die > 0)) { chDi('¿Esto ya es Gandía?', 3); B.n = 4; } }
  } else {
    var ve = !(p.cool > 0) && !(G.die > 0) && P.y < 2.6 && (d < 7 || p.va && d < 34 || !p.va && d < 20 && chVe(p, dt, d));
    if (ve && !p.va && !G.talk) { p.va = true; B.n = 0; if (!(p.vi > G.t)) toast('Charly te ha visto', 'Y quiere ir a Gandía', 3); p.vi = G.t + 40; } else if (!ve && p.va && !G.talk) { p.va = false; }
    // tropezón: se cae, se queda un rato y se levanta como si nada
    if (p.sue > 0) { p.sue -= dt; p.fall = Math.min(1, p.sue * 1.8, (2.6 - p.sue) * 3.2); if (p.sue <= 0) { p.fall = 0; p.tum = 14 + Math.random() * 22; } }
    else if (p.hold > 0) { p.hold -= dt; p.h += angDiff(to, p.h) * Math.min(1, dt * 8); }
    else {
      if ((p.tum -= dt) <= 0 && !G.talk) { p.sue = 2.6; if (d < 40) { chDi(pick(['Estoy bien. Estoy bien.', 'El suelo me ha empujado', '¡Eso no estaba ahí!']), 2.8); B.n = 3.2; } }
      var tx, tz, sp = 1.15, D, ese = 1;
      if (p.va) {
        if (c && d < 6.5 && Math.abs(A.speed(c)) < 2.5 && !(G.tx && G.tx.on) && !G.talk) { p.car = c; p.va = true; Snd.door(); toast('Charly se ha subido', 'Y no se baja hasta Gandía', 3); chDi('¡A Gandía, a Gandía!'); B.n = 3.6; return; }
        tx = P.x; tz = P.z; sp = d > 9 ? 3.7 : d > 4 ? 3.1 : 2.2; ese = clamp((d - 1.5) / 4, .25, 1); D = d;
      } else {
        var q = chAt(p.s), e = Math.hypot(q[0] - p.x, q[1] - p.z);
        if (p.pau > 0) p.pau -= dt; else if (e < 5) { p.s += p.dir * sp * dt; if (p.s < 0 || p.s > CHR.l) { p.s = clamp(p.s, 0, CHR.l); p.dir = -p.dir; p.pau = 3 + Math.random() * 5; } else if (Math.random() < dt * .05) p.pau = 1.5 + Math.random() * 2; }
        // si se ha quedado lejos de su camino y no lo miras, vuelve a él
        p.lio = e > 4 ? (p.lio || 0) + dt : 0; if (p.lio > 6 && p.pau <= 0) { p.lio = 0; k = chCerca(p.x, p.z); if (k !== null) p.s = k; else if (d > 28) p.lej = true; } // si se lía, sigue desde el punto que tenga más cerca
        if (e > 9 && d > 75 || e > 5 && d > 140 || p.lej && d > 28) { p.lej = false; k = W.push(q[0], q[1], .4); p.x = k.x; p.z = k.z; e = 0; }
        if (e > 9) sp = 1.8; tx = q[0]; tz = q[1]; D = p.pau > 0 && e < 2 ? 0 : e;
      }
      if (D > (p.va ? 1.55 : .5)) {
        a = Math.atan2(tx - p.x, tz - p.z) + (Math.sin(p.fase * 1.55) * .85 + Math.sin(p.fase * .67 + 1) * .35) * ese; if (p.det > 0) { p.det -= dt; a = Math.atan2(tx - p.x, tz - p.z) + p.ds * 1.3; }
        p.h += angDiff(a, p.h) * Math.min(1, dt * 5); var ox = p.x, oz = p.z, nx = p.x + Math.sin(p.h) * sp * dt, nz = p.z + Math.cos(p.h) * sp * dt;
        if (W.height(nx, nz) > W.SEA - .35) { k = W.push(nx, nz, .34); p.x = k.x; p.z = k.z; var tr = A.trunkHit(p.x, p.z, .3); if (tr) { p.x += tr[2]; p.z += tr[3]; } p.sp = sp; } // al agua no entra
        if (p.sp && Math.hypot(p.x - ox, p.z - oz) < sp * dt * .4 && !(p.det > 0)) { p.det = .5 + Math.random() * .5; p.ds = Math.random() < .5 ? 1 : -1; }
      } else p.h += angDiff(p.va ? to : p.h + Math.sin(p.fase * 1.3) * .5, p.h) * Math.min(1, dt * 4);
    }
    p.y = Math.max(W.height(p.x, p.z), W.SEA - .35);
  }
  // no se calla
  if (!G.talk) { if (B.s > 0) B.s -= dt; if ((B.n -= dt) <= 0 && d < 40) { chOtra(p.car ? CHC : p.va ? CHD : CHS); B.n = p.car ? 5.5 : p.va ? 4 : 7 + Math.random() * 5; } }
  B.m.visible = B.s > 0 && d < 40 && !G.talk; if (B.m.visible) { var y = p.car ? (p.hide ? 2.35 : 1.95) : 2.2 - p.fall * 1.1, L = Math.max(1, cam.position.distanceTo(B.m.position) / 7); B.m.scale.set(1.95 * L, .79 * L, 1); B.m.position.set(p.x, p.y + y + .4 * L, p.z); p.spr.visible = false; } else if (p.car) p.spr.visible = false;
}
// lo que tarda en verte: sin paredes de por medio
function chVe(p, dt, d) { p.mira = (p.mira || 0) - dt; if (p.mira > 0) return false; p.mira = .3; for (var s = 1; s < d; s += 1) if (W.camHit(p.x + (P.x - p.x) * s / d, p.z + (P.z - p.z) * s / d, 1.5, 0)) return false; return true; }

// ---------- Nou Salobre: Iván y el juego de las tapas ----------
// Cada ingrediente: nombre, dibujo y familia. Iván tiene cada vez un antojo y una manía, y da una pista al saludar
var ING = [['Anchoa', '🐟', 'mar'], ['Medusa', '🪼', 'mar'], ['Tellina con arena', '🐚', 'mar'], ['Alga de la orilla', '🌿', 'mar'], ['Gamba que te mira', '🦐', 'mar'], ['Agua del puerto', '🌊', 'mar'], ['Pulpo enfadado', '🐙', 'mar'], ['Sardina de ayer', '🐠', 'mar'],
  ['Crema de cacao', '🍫', 'dulce'], ['Turrón de agosto', '🍯', 'dulce'], ['Gominola con pelo', '🍬', 'dulce'], ['Helado derretido', '🍦', 'dulce'], ['Flan del domingo', '🍮', 'dulce'], ['Algodón de azúcar', '🍭', 'dulce'], ['Roscón sin roscón', '🍩', 'dulce'], ['Natillas en polvo', '🥛', 'dulce'],
  ['Morcilla', '🌭', 'carne'], ['Mortadela con aceitunas', '🥓', 'carne'], ['Longaniza seca', '🍖', 'carne'], ['Oreja de cerdo', '🐷', 'carne'], ['Jamón del bueno', '🥩', 'carne'], ['Callos fríos', '🍲', 'carne'], ['Croqueta congelada', '🧊', 'carne'], ['Pollo de goma', '🐔', 'carne'],
  ['Naranja de Daimús', '🍊', 'huerta'], ['Alcachofa', '🥬', 'huerta'], ['Cebolla cruda', '🧅', 'huerta'], ['Ajo entero', '🧄', 'huerta'], ['Sandía caliente', '🍉', 'huerta'], ['Kiwi con piel', '🥝', 'huerta'], ['Brócoli al vapor', '🥦', 'huerta'], ['Guindilla asesina', '🌶️', 'huerta'],
  ['Chancla del 43', '🩴', 'trasto'], ['Calcetín desparejado', '🧦', 'trasto'], ['Pila gastada', '🔋', 'trasto'], ['Tornillo del 8', '🔩', 'trasto'], ['Mando de la tele', '📺', 'trasto'], ['Flotador pinchado', '🛟', 'trasto'], ['Chicle usado', '🫧', 'trasto'], ['Patito de goma', '🦆', 'trasto'], ['Rueda de carrito', '🛞', 'trasto'], ['Bañador mojado', '🩳', 'trasto'],
  ['Wifi del vecino', '📶', 'aire'], ['Un lunes por la mañana', '😩', 'aire'], ['Aire de Gandía', '💨', 'aire'], ['Suspiro de suegra', '😤', 'aire'], ['Siesta caducada', '😴', 'aire'], ['Excusa barata', '🙄', 'aire'], ['Recuerdo de tu ex', '💔', 'aire'], ['Chiste malo', '🥁', 'aire']];
var PISTA = { mar: ['Hoy me pide el cuerpo algo que huela a mar.', 'Con el mar, hoy, ni hablar.'], dulce: ['Hoy tengo el día goloso.', 'Dulce no, que me empalaga.'], carne: ['Hoy quiero algo con chicha.', 'Carne hoy no me pongas.'], huerta: ['Ponme algo de la huerta, que hay que cuidarse.', 'Verde no quiero nada, que parezco un conejo.'], trasto: ['Hoy me apetece algo que se pueda pisar o atornillar.', 'Y nada de ferretería, que luego me duele la muela.'], aire: ['Hoy busco algo que no se pueda tocar. Alta cocina.', 'Y no me vengas con tonterías que no se mastican.'] };
var TPRE = ['Montadito', 'Croqueta', 'Tataki', 'Carpaccio', 'Gilda', 'Esferificación', 'Tosta', 'Milhojas', 'Ceviche', 'Pincho', 'Espuma', 'Canelón'], TA = { gusto: 0, ronda: 0, ok: 0, sel: [], op: [], ant: null, no: null, on: false, u: null };
var TSI = ['Madre mía. Madre mía. ¿Quién te ha enseñado a hacer esto?', 'Esto lo pongo en la carta. A dieciocho euros.', 'No sé qué es, pero quiero otra.', 'He cerrado los ojos y he visto a mi abuela. Sonreía.', 'Raro, valiente y rico. Como Daimús en agosto.', '¡Que alguien llame a la guía de los neumáticos!'], TNO = ['He comido cosas mejores en el suelo de una feria.', 'Esto no es una tapa, es una denuncia.', 'No está malo. Está peor.', 'Le he dado un trozo a la gaviota y se ha ido andando.', '¿Tú me tienes manía o qué?', 'Lo voy a guardar para cuando venga Hacienda.'];
function tapaAntojo() { var k = Object.keys(PISTA); TA.ant = pick(k); do TA.no = pick(k); while (TA.no === TA.ant); TA.ronda = 0; }
function ivan(p) {
  var N = 'Iván'; G.who = p; if (!TA.ant) tapaAntojo(); function fin() { G.who = null; } function dice(t) { return function () { talk([[N, t]], fin); }; }
  ask(N, pick(['¡Hombre, bienvenido al Nou Salobre! ', '¡Pasa, pasa, que hay sitio! ', '¿Qué te pongo? ']) + '¿Te atreves a hacerme una tapa? Si me gusta, cerveza gratis. Si no, la pagas.', [
    ['Hacer una tapa', function () { fin(); tapaAbre(); }],
    ['¿Qué te apetece hoy?', dice(PISTA[TA.ant][0] + ' ' + PISTA[TA.no][1])],
    ['¿Qué me recomiendas?', dice(pick(['El jamón, la mojama y un buen vino. Lo demás te lo cuento cuando te sientes.', 'Un vino y paciencia, que las cosas buenas van despacio.', 'Lo que sale de esta cocina. Lo tuyo ya veremos.']))],
    ['Luego vengo', dice('Aquí estaré. Y tráete hambre.')]
  ]);
}
function tapaMezcla() { var L = ING.slice(), o = []; function saca(f) { var c = L.filter(f), q = pick(c); L.splice(L.indexOf(q), 1); o.push(q); } saca(function (q) { return q[2] === TA.ant; }); saca(function (q) { return q[2] === TA.ant; }); while (o.length < 9) saca(function () { return true; }); for (var i = 8; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = o[i]; o[i] = o[j]; o[j] = t; } TA.op = o; TA.sel = []; }
function tapaAbre() { TA.on = G.talk = true; ASK = []; K = {}; btn = {}; joy.x = joy.y = 0; tapaMezcla(); $('hud').className = 'on'; $('tapas').className = 'on'; tapaPinta(); }
function tapaCierra() { TA.on = G.talk = false; ASK = null; $('tapas').className = ''; }
function tapaPinta(r) {
  $('tpi').textContent = r ? r.n : PISTA[TA.ant][0] + ' ' + PISTA[TA.no][1]; $('tve').className = r ? r.ok ? 'si' : 'no' : ''; $('tve').textContent = r ? '«' + r.t + '»' : '';
  $('tgr').innerHTML = ''; $('tgr').style.display = r ? 'none' : ''; TA.op.forEach(function (q, i) { var b = document.createElement('button'), e = document.createElement('i'); e.textContent = q[1]; b.appendChild(e); b.appendChild(document.createTextNode(q[0])); b.className = TA.sel.indexOf(i) >= 0 ? 'on' : ''; b.setAttribute('aria-pressed', TA.sel.indexOf(i) >= 0); b.addEventListener('click', function () { var s = TA.sel.indexOf(i); if (s >= 0) TA.sel.splice(s, 1); else if (TA.sel.length < 3) TA.sel.push(i); tapaPinta(); }); $('tgr').appendChild(b); });
  var P = $('tpl').children, s = TA.sel; for (var i = 0; i < 3; i++) P[i].textContent = s[i] === undefined ? '·' : TA.op[s[i]][1];
  $('tpr').textContent = r ? r.p : s.length < 3 ? 'Elige ' + (3 - s.length) + (s.length === 2 ? ' ingrediente más' : ' ingredientes') : 'Si no le gusta, pagas la cerveza: 3 €'; $('tse').disabled = !r && s.length < 3; $('tse').textContent = r ? 'Otra tapa' : 'Servir a Iván'; $('tot').style.display = r ? 'none' : ''; TA.r = r;
}
function tapaSirve() {
  if (TA.r) { tapaMezcla(); tapaPinta(); return; } if (TA.sel.length < 3) return;
  var I = TA.sel.map(function (i) { return TA.op[i]; }), g = Math.random() * 5.2 - 2.6; I.forEach(function (q) { if (q[2] === TA.ant) g += 1.1; if (q[2] === TA.no) g -= 1.5; }); if (I[0][2] === I[1][2] && I[1][2] === I[2][2]) g -= .9; // tres de lo mismo cansa
  var ok = g > .55, f = function (q) { return q[0].charAt(0).toLowerCase() + q[0].slice(1); }, n = pick(TPRE) + ' de ' + f(I[0]) + ' con ' + f(I[1]) + ' y ' + f(I[2]), t, L = ok ? TSI : TNO; do t = pick(L); while (t === TA.u); TA.u = t;
  var p; if (ok) { TA.ok++; p = '¡Le ha gustado! Cerveza gratis. Aciertos: ' + TA.ok; } else if (G.cash >= 3) { pay(-3); save(); p = 'No le ha gustado. Pagas la cerveza: −3 €'; } else p = 'No le ha gustado, pero no llevas ni 3 €. Te lo apunta.';
  tapaPinta({ ok: ok, n: n, t: t, p: p }); if (ok) Snd.ding(); var fia = !ok && p.indexOf('apunta') > 0; if (!fia) beer(ok ? 'Cerveza gratis, invita Iván' : 'Cerveza del Nou Salobre'); if (++TA.ronda > 2) tapaAntojo(); if (G.drunk > 0) tapaCierra();
}
function ivanInit(mk) { var s = W.salobre; if (!s) return; var p = mk({ x: s.iv[0], z: s.iv[1], h: s.h, sc: 1.02, cSh: lin('#2a2d33'), cPa: lin('#2c3a52'), cSk: lin('#dba27c'), cHa: lin('#4a3526') }, ivan, 'Iván'); p.ivan = true; }
// ---------- pegar mocos en Casa Carmen: cinco y te ganas un tercio ----------
var MO = { n: 0, t: 0, L: [], g: null }, MOF = ['Fresco y con cuerpo', 'Ha hecho hilo', 'Nadie ha visto nada', 'Ese brilla', 'El camarero sospecha'];
function pegaMoco() {
  if (MO.t > G.t || G.talk || G.die > 0) return; MO.t = G.t + .7; var y = 1.05, x = P.x, z = P.z, sx = Math.sin(P.h), sz = Math.cos(P.h), s, hit = false;
  for (s = .3; s < 2.4; s += .05) if (W.blocked(P.x + sx * s, P.z + sz * s)) { hit = true; break; }
  if (hit) { x += sx * (s - .04); z += sz * (s - .04); y += (Math.random() - .5) * .5; } else { var l = W.locs.filter(function (q) { return q.n === 'Casa Carmen'; })[0], b = null, m = 1e9; l.t.forEach(function (q) { var d = Math.hypot(q[0] - x, q[1] - z); if (d < m) { m = d; b = q; } }); x = b[0] + (Math.random() - .5) * .5; z = b[1] + (Math.random() - .5) * .5; y = .77; }
  if (!MO.g) { MO.g = new T.SphereGeometry(.035, 8, 6); MO.m = new T.MeshLambertMaterial({ color: 0x9fc63a }); }
  var e = new T.Mesh(MO.g, MO.m); e.position.set(x, y, z); e.scale.set(1 + Math.random() * .7, .7 + Math.random() * .8, 1); scene.add(e); MO.L.push(e); if (MO.L.length > 25) scene.remove(MO.L.shift());
  P.arm = 1.55; MO.arm = .45; MO.n++; if (MO.n >= 5) { MO.n = 0; Snd.ding(); beer('Cinco mocos: tercio gratis'); } else { Snd.door(); toast('Moco ' + MO.n + ' de 5', MOF[MO.n - 1], 2); }
}
function tapaTick(dt) { if (MO.arm > 0 && (MO.arm -= dt) <= 0) P.arm = 0; if (G.actn && G.actn.k === 'carta') { var c = W.locs.filter(function (q) { return q.n === 'Casa Carmen'; })[0]; if (c && G.actn.m === c.m) G.actn.t3 = 'Pegar un moco · ' + MO.n + '/5'; } $('bact3').style.display = G.actn && G.actn.t3 ? '' : 'none'; if (G.actn && G.actn.t3) $('bact3').textContent = G.actn.t3; }
function tapaInit() { function t(id, f) { $(id).addEventListener('click', function (e) { e.preventDefault(); f(); }); } t('tse', tapaSirve); t('tot', function () { tapaMezcla(); tapaPinta(); }); t('tsa', tapaCierra); t('bact3', pegaMoco); }

// ---------- El Portal: crazy futbolín contra los tetes ----------
// Campo de 1 × 1,5 visto desde arriba. Tú atacas hacia arriba (rojos); los tetes, hacia abajo (azules)
var FB = { on: false, t: 0, sc: [0, 0], b: [], ev: null, px: 0, pv: 0, tx: 0, kick: 0, wait: 0, msg: '', mt: 0, bof: 0, L: [], ult: -1, k: {} }, FH = 1.5, FG = .17, FMAX = 3;
var FRO = [{ y: 1.41, n: 1, m: 1 }, { y: 1.22, n: 2, m: 1 }, { y: 1.03, n: 3 }, { y: .84, n: 4, m: 1 }, { y: .66, n: 4 }, { y: .47, n: 3, m: 1 }, { y: .28, n: 2 }, { y: .09, n: 1 }];
var FEV = [
  ['¡Ha caído una sandía!', 'La bola ahora es una sandía', { r: .062 }], ['¡Multibola!', 'Tres bolas. Suerte', { multi: 1 }], ['¡Han merendado!', 'Tus muñecos se han puesto enormes', { gigM: 1 }], ['¡Bocata de lomo!', 'Los muñecos de los tetes se han puesto enormes', { gigE: 1 }],
  ['Su portero se ha ido', 'A por tabaco. Aprovecha', { sinE: 1 }], ['Tu portero se ha ido', 'Dice que ahora vuelve', { sinM: 1 }], ['¡Porterías al revés!', 'Mete gol en la tuya', { rev: 1 }], ['¡Terremoto!', 'Un tete ha levantado la mesa', { quake: 1 }],
  ['¡Una gaviota!', 'Se ha llevado la bola', { gav: 1 }], ['Se ha caído un tercio', 'El centro del campo está pegajoso', { charco: 1 }], ['¡Paella en el centro!', 'Rebota y quema', { pae: 1 }], ['Aceite de oliva', 'Tus barras resbalan', { ace: 1 }], ['Bola tímida', 'Se esconde cuando la miras', { tim: 1 }], ['La abuela friega', 'Aparta, que está mojado', { abu: 1 }], ['¡Siesta!', 'Los tetes se han quedado dormidos', { sie: 1 }]];
var FGOL = ['¡GOOOL! Los tetes no se lo creen', '¡Golazo! Uno ha soltado el móvil', '¡GOL! «Ha sido de rosca, no vale»'], FNO = ['Gol de los tetes. Se chocan el pecho', '¡Toma, tete! Gol suyo', 'Gol en contra. Ya se están remangando'];
var TEN = ['¡Ieee, tete! ¿Echamos un futbolín?', '¡Ei, tete! Falta uno para el futbolín. ¿Te atreves?', 'Tete, aquí el que pierde cobra. ¿Juegas?'];
function tetes(p) {
  var N = 'Los tetes'; G.who = p; function fin() { G.who = null; } function dice(t) { return function () { talk([[N, t]], fin); }; }
  ask(N, pick(TEN), [['¡Venga, crazy futbolín!', function () { fin(); futAbre(); }], ['¿Qué tiene de crazy?', dice('Que cada poco pasa algo raro. Gaviotas, sandías, paellas... La mesa es de segunda mano y viene como viene.')], ['¿Qué nos jugamos?', dice('A tres goles. Si ganas, tercio gratis. Si pierdes, bofetón. Y te va a saltar un diente, tete, que te lo aviso.')], ['Otro día, tete', dice('Lo que yo decía. Gallina.')]]);
}
function futAbre() { FB.on = G.talk = true; ASK = []; K = {}; btn = {}; joy.x = joy.y = 0; FB.sc = [0, 0]; FB.px = FB.tx = FB.pv = 0; FB.ev = null; FB.t = 0; FB.next = 5; FB.fin = 0; FB.k = {}; FRO.forEach(function (r) { r.s = r.v = 0; r.e = 0; }); futSaca(1.1); $('futb').className = 'on'; futDi('A tres goles', 'Arrastra para mover y pulsa Chutar', 2.6); futTalla(); futMarca(); }
function futCierra(r) { if (!FB.on) return; FB.on = G.talk = false; ASK = null; $('futb').className = ''; if (r === 1) { beer('¡Has ganado! Tercio gratis'); } else if (r === -1) { FB.bof = 1.1; var o = W.portal; P.x = o.ju[0]; P.z = o.ju[1]; P.h = o.jh; P.sp = 0; G.yaw = o.jy; G.pit = .12; G.look = 3; } else toast('Te has rajado', '«¡Gallina, tete, gallina!»', 2.6); }
function futDi(a, b, s) { $('fev').textContent = a; $('fes').textContent = b || ''; FB.mt = s || 2.4; $('fbn').className = 'on'; }
function futMarca() { $('fmc').textContent = 'Tú ' + FB.sc[0] + ' · ' + FB.sc[1] + ' Tetes'; }
function futBola(x, y) { var a = Math.random() * 6.28; return { x: x === undefined ? .5 : x, y: y === undefined ? FH / 2 : y, vx: Math.cos(a) * .25, vy: (Math.random() < .5 ? -1 : 1) * (.28 + Math.random() * .2), c: 0, q: 0, a: 0 }; }
function futSaca(w) { FB.b = []; FB.wait = w === undefined ? .8 : w; }
function futHueco(r) { var e = FB.ev ? FB.ev.d : {}, g = r.m ? e.gigM : e.gigE; return (r.n === 1 ? .044 : .038) * (g ? 1.95 : 1); }
function futMen(r) { var e = FB.ev ? FB.ev.d : {}, sp = r.n === 2 ? .37 : r.n === 3 ? .28 : .225, am = r.n === 1 ? .2 : .5 - (r.n - 1) / 2 * sp - .045, o = []; if (r.n === 1 && (r.m ? e.sinM : e.sinE)) return o; for (var i = 0; i < r.n; i++) o.push(.5 + (i - (r.n - 1) / 2) * sp + r.s * am); r.am = am; return o; }
function futFisica(dt) {
  var e = FB.ev ? FB.ev.d : {}, i, j, k, r;
  // barras propias: siguen al dedo; con aceite, patinan
  var kx = (FB.k.arrowright || FB.k.d ? 1 : 0) - (FB.k.arrowleft || FB.k.a ? 1 : 0); if (kx) FB.tx = clamp(FB.tx + kx * dt * 3.4, -1, 1); var p0 = FB.px; if (e.ace) { FB.pv += ((FB.tx - FB.px) * 26 - FB.pv * 1.6) * dt; FB.px = FB.px + FB.pv * dt; if (Math.abs(FB.px) > 1) { FB.px = clamp(FB.px, -1, 1); FB.pv *= -.5; } } else FB.px += clamp(FB.tx - FB.px, -7 * dt, 7 * dt); var pv = (FB.px - p0) / dt; FB.kick = Math.max(0, FB.kick - dt);
  FRO.forEach(function (r) { if (r.m) { r.s = FB.px; r.v = pv; return; } var b = null, bd = 9; FB.b.forEach(function (q) { var d = Math.abs(q.y - r.y) + (q.y > r.y + .05 ? .35 : 0); if (d < bd) { bd = d; b = q; } }); r.v = 0; if (!b || e.sie) return; r.e += (Math.random() - .5) * dt * 1.5; r.e *= 1 - dt * 1.2; var M = futMen(r), dm = 9; M.forEach(function (x) { var q = b.x + r.e * .5 - x; if (Math.abs(q) < Math.abs(dm)) dm = q; }); if (dm > 5) return; var w = clamp(r.s + dm / (r.am || .2), -1, 1), sp = bd < .5 ? 1.2 : .6, o = r.s; r.s += clamp(w - r.s, -sp * dt, sp * dt); r.v = (r.s - o) / dt; });
  for (i = FB.b.length - 1; i >= 0; i--) {
    var b = FB.b[i], R = e.r || .027; if (b.gav) continue; b.c -= dt; var ro = .36; if (e.charco && Math.hypot(b.x - .5, b.y - FH / 2) < .2) ro = 2.2; b.vx *= Math.exp(-ro * dt); b.vy *= Math.exp(-ro * dt); if (e.quake) { b.vx += Math.sin(FB.t * 3.3) * 1.5 * dt; b.vy += Math.cos(FB.t * 2.1) * .5 * dt; }
    var v = Math.hypot(b.vx, b.vy); if (v > 2.1) { b.vx *= 2.1 / v; b.vy *= 2.1 / v; } b.q = v < .13 ? b.q + dt : 0; if (b.q > .7) { b.q = 0; b.vx += (Math.random() - .5) * .5; b.vy += (Math.random() < .5 ? -1 : 1) * .38; }
    b.x += b.vx * dt; b.y += b.vy * dt; b.a += v * dt * 9; if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) * .86; } if (b.x > 1 - R) { b.x = 1 - R; b.vx = -Math.abs(b.vx) * .86; }
    if (e.pae) { var dx = b.x - .5, dy = b.y - FH / 2, D = Math.hypot(dx, dy), m = .115 + R; if (D < m) { dx /= D || 1; dy /= D || 1; b.x = .5 + dx * m; b.y = FH / 2 + dy * m; var w2 = b.vx * dx + b.vy * dy; if (w2 < 0) { b.vx -= 2 * w2 * dx; b.vy -= 2 * w2 * dy; } b.vx += dx * .35 - dy * .5; b.vy += dy * .35 + dx * .5; } }
    if (e.abu) { var ay = FB.ev.t / FB.ev.T * (FH + .3) - .15; if (Math.abs(b.y - ay) < .05 + R) { b.y = ay + .05 + R; b.vy = Math.max(b.vy, .42); } }
    var gol = 0; if (b.y < R) { if (Math.abs(b.x - .5) < FG) { if (b.y < -.02) gol = 1; } else { b.y = R; b.vy = Math.abs(b.vy) * .86; } } else if (b.y > FH - R) { if (Math.abs(b.x - .5) < FG) { if (b.y > FH + .02) gol = -1; } else { b.y = FH - R; b.vy = -Math.abs(b.vy) * .86; } }
    if (gol) { FB.b.splice(i, 1); futGol(e.rev ? -gol : gol); if (FB.fin) return; continue; }
    if (b.c <= 0) for (j = 0; j < FRO.length; j++) { r = FRO[j]; if (Math.abs(b.y - r.y) > .02 + R) continue; var f = r.m ? -1 : 1, H = futHueco(r), M2 = futMen(r); for (k = 0; k < M2.length; k++) if (Math.abs(b.x - M2[k]) < H + R) {
      if (b.vy * f > .12 && (b.y - r.y) * f < 0) { b.vy *= .93; continue; } // viene de atrás: el muñeco se levanta y la deja pasar
      var ch = r.m && FB.kick > 0, po = ch ? 1.35 + Math.random() * .4 : r.m ? .62 + Math.random() * .25 : .72 + Math.random() * .62; b.vy = f * po; b.vx = (b.x - M2[k]) / (H + R) * (r.m ? .62 : .5) + r.v * r.am * .4 + (Math.random() - .5) * .12; b.y = r.y + f * (.021 + R); b.c = .16; b.gol = 0; futToc(ch ? .5 : .22); break; } }
  }
}
function futToc(v) { if (window.__nodraw) return; try { Snd.tok(v); } catch (e) { } }
function futGol(g) { if (g > 0) FB.sc[0]++; else FB.sc[1]++; futMarca(); FB.sac = g > 0 ? .3 : .55; if (g > 0) Snd.ding(); else Snd.lose(); if (FB.sc[0] >= FMAX || FB.sc[1] >= FMAX) { FB.fin = g > 0 ? 1 : -1; FB.wait = 1.9; FB.b = []; FB.ev = null; futDi(g > 0 ? '¡Has ganado!' : 'Has perdido', g > 0 ? 'Los tetes te invitan a un tercio' : 'Los tetes se remangan', 3); return; } futDi(pick(g > 0 ? FGOL : FNO), '', 1.9); if (!FB.b.length) FB.wait = 1; }
function futSuceso(i) { var q; if (i === undefined) do i = Math.floor(Math.random() * FEV.length); while (i === FB.ult); FB.ult = i; q = FEV[i]; FB.ev = { d: q[2], t: 0, T: q[2].gav ? 2.4 : q[2].abu ? 5.5 : q[2].sie ? 3 : q[2].sinE || q[2].sinM || q[2].multi ? 6 : 7.5 }; futDi(q[0], q[1], 2.6); if (q[2].multi) { FB.b.push(futBola(.3), futBola(.7)); } if (q[2].gav) { var b = FB.b[0]; if (b) { b.gav = 1; FB.ev.x0 = b.x; FB.ev.y0 = b.y; FB.ev.x1 = .15 + Math.random() * .7; FB.ev.y1 = .35 + Math.random() * .8; } } }
function futTick(dt) {
  if (W.portal) W.portal.en = W.portal.dentro(P.x, P.z); if (W.salobre) W.salobre.en = W.salobre.dentro(P.x, P.z);
  futBofe(dt); if (!FB.on) return; dt = Math.min(dt, .05); if (FB.mt > 0 && (FB.mt -= dt) <= 0) $('fbn').className = ''; FB.t += dt; FB.sac = Math.max(0, (FB.sac || 0) - dt);
  if (FB.wait > 0) { FB.wait -= dt; if (FB.wait <= 0) { if (FB.fin) { var r = FB.fin; futCierra(r); return; } FB.b.push(futBola()); Snd.door(); } }
  if (!FB.fin) { if (FB.ev) { var e = FB.ev; e.t += dt; if (e.d.gav) { var b = FB.b.filter(function (q) { return q.gav; })[0], u = clamp(e.t / 2.1, 0, 1); if (b) { b.x = lerp(e.x0, e.x1, u); b.y = lerp(e.y0, e.y1, u) - Math.sin(u * 3.14) * .12; if (u >= 1) { b.gav = 0; b.vx = (Math.random() - .5) * .6; b.vy = (Math.random() - .5) * .6; } } } if (e.t > e.T) { FB.b.forEach(function (q) { q.gav = 0; }); if (e.d.multi && FB.b.length > 1) FB.b.length = 1; FB.ev = null; FB.next = 1.6 + Math.random() * 1.8; } } else if (FB.b.length && (FB.next -= dt) <= 0) futSuceso(); for (var i = 0; i < 4 && !FB.fin; i++) futFisica(dt / 4); if (!FB.fin && !FB.b.length && FB.wait <= 0) FB.wait = .8; }
  if (!window.__nodraw || FB.pinta) futPinta();
}
function futTalla() { var c = $('fcv'), w = c.clientWidth, h = c.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (w && (c.width !== Math.round(w * d) || c.height !== Math.round(h * d))) { c.width = Math.round(w * d); c.height = Math.round(h * d); } }
function futPinta() {
  futTalla(); var c = $('fcv'), g = c.getContext('2d'), W0 = c.width, H0 = c.height, S = Math.min(W0 / 1.2, H0 / 1.68), e = FB.ev ? FB.ev.d : {}, i, R = e.r || .027; if (!W0) return;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W0, H0); g.translate(W0 / 2 - S / 2, H0 / 2 - S * FH / 2); g.scale(S, S); if (e.quake) { g.translate(.5, .75); g.rotate(Math.sin(FB.t * 3.3) * .05); g.translate(-.5 + Math.sin(FB.t * 31) * .004, -.75); } if (FB.sac) g.translate(Math.sin(FB.t * 60) * .008 * FB.sac * 3, 0);
  function rr2(x, y, w, h, r, q) { g.fillStyle = q; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); } function ci(x, y, r, q) { g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  rr2(-.075, -.085, 1.15, FH + .17, .05, '#7a431f'); rr2(-.05, -.06, 1.1, FH + .12, .035, '#a8652f'); g.fillStyle = '#1b2a20'; g.fillRect(.5 - FG, -.06, FG * 2, .08); g.fillRect(.5 - FG, FH - .02, FG * 2, .08); for (i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#2f8b4b' : '#38984f'; g.fillRect(0, i * FH / 10, 1, FH / 10 + .002); }
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = .006; g.strokeRect(.012, .012, .976, FH - .024); g.beginPath(); g.moveTo(.012, FH / 2); g.lineTo(.988, FH / 2); g.stroke(); g.beginPath(); g.arc(.5, FH / 2, .14, 0, 7); g.stroke(); g.strokeRect(.24, .012, .52, .17); g.strokeRect(.24, FH - .182, .52, .17);
  g.lineWidth = .014; g.strokeStyle = e.rev ? '#ffd23f' : '#ffffff'; g.beginPath(); g.moveTo(.5 - FG, .004); g.lineTo(.5 + FG, .004); g.moveTo(.5 - FG, FH - .004); g.lineTo(.5 + FG, FH - .004); g.stroke();
  if (e.charco) { g.save(); g.translate(.5, FH / 2); g.scale(1.1, .85); ci(0, 0, .2, 'rgba(232,176,48,.62)'); ci(.1, .1, .1, 'rgba(232,176,48,.62)'); ci(-.09, -.05, .07, 'rgba(255,246,214,.7)'); g.restore(); }
  if (e.rev) { g.save(); g.translate(.5, FH / 2); g.rotate(FB.t * 2); g.fillStyle = 'rgba(255,210,63,.55)'; g.font = '700 .22px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⇅', 0, 0); g.restore(); }
  FRO.forEach(function (r) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(-.05, r.y + .012, 1.1, .01); g.fillStyle = '#d5dade'; g.fillRect(-.085, r.y - .006, 1.17, .012); rr2(r.m ? 1.07 : -.12, r.y - .02, .05, .04, .01, '#1e2023'); });
  if (e.pae) { g.save(); g.translate(.5, FH / 2); g.rotate(FB.t * 1.6); rr2(-.165, -.02, .33, .04, .012, '#26282b'); ci(0, 0, .118, '#33363a'); ci(0, 0, .1, '#eab23c'); for (i = 0; i < 9; i++) ci(Math.cos(i * 2.4) * .06, Math.sin(i * 2.4) * .06, .014, ['#d8432f', '#4b8f3a', '#f3e2b0'][i % 3]); g.restore(); }
  var bs = function (q) { if (e.tim) g.globalAlpha = .06 + .94 * Math.pow(Math.max(0, Math.sin(FB.t * 2.6)), 2); var al = q.gav ? .07 : .012; ci(q.x + al, q.y + al, R, 'rgba(0,0,0,.3)'); if (e.r) { ci(q.x, q.y, R, '#2c7a34'); g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.strokeStyle = '#174d22'; g.lineWidth = .011; for (i = -1; i < 2; i++) { g.beginPath(); g.ellipse(0, 0, Math.abs(i) * R * .55 + .001, R * .97, 0, 0, 7); g.stroke(); } g.restore(); ci(q.x - R * .35, q.y - R * .4, R * .2, 'rgba(255,255,255,.4)'); } else { ci(q.x, q.y, R, '#fffdf4'); g.strokeStyle = '#b9b3a2'; g.lineWidth = .004; g.beginPath(); g.arc(q.x, q.y, R, 0, 7); g.stroke(); ci(q.x + Math.cos(q.a) * R * .5, q.y + Math.sin(q.a) * R * .5, R * .28, '#d9d2bd'); } g.globalAlpha = 1; };
  FB.b.forEach(function (q) { if (!q.gav) bs(q); });
  FRO.forEach(function (r) { var H = futHueco(r), pie = r.m ? -1 : 1, ch = r.m && FB.kick > 0; futMen(r).forEach(function (x) { g.save(); g.translate(x, r.y); var z = H / .03; g.scale(z, Math.min(z, 1.6)); rr2(-.024, -.018 + .006, .056, .044, .012, 'rgba(0,0,0,.25)'); rr2(-.017, pie * (ch ? .04 : .02) - .012, .034, .024, .006, '#23262a'); rr2(-.03, -.018, .06, .036, .013, r.m ? '#d5342b' : '#2a5db0'); ci(0, 0, .0165, r.m ? '#f0c39a' : '#e0a97c'); g.fillStyle = r.m ? '#4a2c18' : '#1e1a18'; g.beginPath(); g.arc(0, 0, .0165, pie > 0 ? 3.14 : 0, pie > 0 ? 6.28 : 3.14); g.fill(); if (e.sie && !r.m) { g.fillStyle = '#fff'; g.font = '700 .045px Arial'; g.fillText('z', .02, -.025 - Math.abs(Math.sin(FB.t * 3)) * .015); } g.restore(); }); });
  FB.b.forEach(function (q) { if (!q.gav) return; bs(q); var w = Math.sin(FB.t * 16) * .06; g.save(); g.translate(q.x, q.y - .05); g.fillStyle = '#f7f7f4'; g.strokeStyle = '#8d9398'; g.lineWidth = .004; g.beginPath(); g.moveTo(-.2, -.02 - w); g.quadraticCurveTo(-.09, -.07, 0, 0); g.quadraticCurveTo(.09, -.07, .2, -.02 - w); g.quadraticCurveTo(.08, .0, 0, .045); g.quadraticCurveTo(-.08, .0, -.2, -.02 - w); g.fill(); g.stroke(); ci(0, -.045, .028, '#f7f7f4'); ci(.009, -.05, .005, '#111'); g.fillStyle = '#eda52a'; g.beginPath(); g.moveTo(.02, -.05); g.lineTo(.062, -.038); g.lineTo(.02, -.03); g.fill(); g.restore(); });
  if (e.abu) { var ay = FB.ev.t / FB.ev.T * (FH + .3) - .15; g.fillStyle = 'rgba(190,228,240,.28)'; g.fillRect(0, 0, 1, clamp(ay, 0, FH)); rr2(-.03, ay - .045, 1.06, .09, .03, '#e9e4d6'); g.strokeStyle = '#c3bba6'; g.lineWidth = .006; for (i = 0; i < 26; i++) { g.beginPath(); g.moveTo(-.02 + i * .042, ay - .04); g.lineTo(-.02 + i * .042 + Math.sin(FB.t * 9 + i) * .012, ay + .045); g.stroke(); } g.save(); g.translate(.5 + Math.sin(FB.t * 3) * .2, ay - .1); rr2(-.055, -.04, .11, .08, .035, '#7b5aa6'); ci(0, 0, .036, '#e9e9ea'); ci(0, .0, .017, '#cfcfd3'); g.restore(); }
}
// el bofetón: un tete se acerca, te cruza la cara y sale volando un diente
function futBofe(dt) {
  if (FB.bof > 0) { var b0 = FB.bof; FB.bof -= dt; var p = FB.L[0], s = Math.sin(P.h), c = Math.cos(P.h); if (p) { p.x = P.x + s * .95; p.z = P.z + c * .95; p.h = Math.atan2(P.x - p.x, P.z - p.z); FB.ba = FB.bof > .5 ? 2.5 : FB.bof > .35 ? 1.9 : 1.45; }
    if (b0 > .35 && FB.bof <= .35) { shake = .4; Snd.crash(1); P.fall = .15; P.ft = 1.5; P.kx = -s * 2.4 + c * 1.2; P.kz = -c * 2.4 - s * 1.2; G.energy = Math.max(6, G.energy - 12); G.dien = (G.dien === undefined ? 32 : G.dien) - 1; diente(P.x + s * .2, P.y + 1.55, P.z + c * .2, -s * 1.5 + c * 1.6, -c * 1.5 - s * 1.6); var q = G.dien <= 0; toast('¡¡PLAF!!', q ? 'Ya no te quedan dientes. Estrenas dentadura postiza' : 'Te ha saltado un diente. Te quedan ' + G.dien, 3.6); if (q) G.dien = 32; save(); }
    if (FB.bof <= 0 && p) { p.x = p.hx; p.z = p.hz; p.arm = FB.ba = 0; } }
  if (FB.d) { var m = FB.d, w = W.height(m.position.x, m.position.z) + .09; FB.dt -= dt; if (m.position.y > w || m.vy > 0) { m.vy -= 9.8 * dt; m.position.x += m.vx * dt; m.position.y += m.vy * dt; m.position.z += m.vz * dt; m.rotation.x += dt * 11; m.rotation.z += dt * 8; if (m.position.y <= w && m.vy < 0) { m.position.y = w; if (m.vy < -1) { m.vy *= -.42; m.vx *= .5; m.vz *= .5; } } } if (FB.dt <= 0) { scene.remove(m); FB.d = null; } }
}
function diente(x, y, z, vx, vz) { if (FB.d) scene.remove(FB.d); var B = new Buf(), w = lin('#fffdf2'), m = new T.Matrix4(), s = new T.SphereGeometry(.05, 10, 8); B.add(s, m.makeScale(1, .85, .8), w); [-1, 1].forEach(function (a) { var g = new T.ConeGeometry(.024, .075, 8); m.makeRotationX(Math.PI); m.setPosition(a * .024, -.055, 0); B.add(g, m, w); }); var e = new T.Mesh(B.geo(), A.carMat); e.position.set(x, y, z); e.vx = vx; e.vz = vz; e.vy = 3.4; scene.add(e); FB.d = e; FB.dt = 25; }
function futInit() {
  function t(id, f) { $(id).addEventListener('click', function (e) { e.preventDefault(); f(); }); } t('fuo', function () { if (!FB.fin) futCierra(0); }); $('fch').addEventListener('pointerdown', function (e) { e.preventDefault(); FB.kick = .22; });
  var c = $('fzo'), id = null, x0 = 0, s0 = 0; c.addEventListener('pointerdown', function (e) { id = e.pointerId; x0 = e.clientX; s0 = FB.tx; try { c.setPointerCapture(id); } catch (q) { } e.preventDefault(); }); c.addEventListener('pointermove', function (e) { if (e.pointerId !== id) return; FB.tx = clamp(s0 + (e.clientX - x0) / Math.min(150, innerWidth * .3), -1, 1); if (Math.abs(FB.tx) === 1) { s0 = FB.tx; x0 = e.clientX; } e.preventDefault(); });['pointerup', 'pointercancel'].forEach(function (n) { c.addEventListener(n, function (e) { if (e.pointerId === id) id = null; }); });
}
function futTecla(e, k) { if (e.type === 'keydown') { if (k === 'escape') { if (!FB.fin) futCierra(0); return; } if (k === ' ' || k === 'arrowup' || k === 'enter' || k === 'e') FB.kick = .22; FB.k[k] = true; } else FB.k[k] = false; if (k === ' ' || k.indexOf('arrow') === 0) e.preventDefault(); }
function tetesInit(mk) { var o = W.portal; if (!o) return; [['#d8432f', '#20242c', '#d9a27c', '#2a1d16', 1.02], ['#2f6f9f', '#4a4f57', '#e3b08a', '#7a4d28', .98], ['#e8e4da', '#2c3a52', '#c98f68', '#1e1714', 1.05], ['#4a8a4a', '#26282b', '#dca57f', '#3b2618', 1]].forEach(function (c, i) { var a = o.te[i], p = mk({ x: a[0], z: a[1], h: Math.atan2(o.fu[0] - a[0], o.fu[1] - a[1]), sc: c[4], cSh: lin(c[0]), cPa: lin(c[1]), cSk: lin(c[2]), cHa: lin(c[3]) }, tetes, i ? 'Tete' : 'Los tetes'); p.tete = true; if (i) p.spr.scale.set(.001, .001, 1); FB.L.push(p); }); }

// ---------- Pasow, Ricky y las tardes en el Trangol: personajes inventados ----------
var PW = null, RY = null, TR = null, AB = null, DM = new T.Vector3();
var esNoche = function () { return G.hour >= 21 || G.hour < 7; };
function globo() { var c = canvas(512, 208, function () { }), t = tex(c); t.generateMipmaps = false; t.minFilter = T.LinearFilter; var B = { g: c.getContext('2d'), t: t, s: 0, n: 2 }; B.m = new T.Sprite(new T.SpriteMaterial({ map: t, fog: false, transparent: true })); B.m.visible = false; scene.add(B.m); return B; }
function diEn(B, t, s) { var o = CHB; CHB = B; chDi(t, s); CHB = o; }
function globoTick(B, p, dt, d, alto, L, c) {
  if (!G.talk) { if (B.s > 0) B.s -= dt; if (L && (B.n -= dt) <= 0 && d < 32) { var t; do t = pick(L); while (t === B.u); B.u = t; diEn(B, t); B.n = c + Math.random() * c; } }
  B.m.visible = B.s > 0 && d < 40 && !G.talk; if (!B.m.visible) return; var k = Math.max(1, cam.position.distanceTo(B.m.position) / 7); B.m.scale.set(1.95 * k, .79 * k, 1); B.m.position.set(p.x, p.y + alto + .4 * k, p.z); p.spr.visible = false;
}
function amigosInit(mk) {
  // ejes de la tarima del Trangol: u a lo largo, n hacia el mar
  var l = W.locs.filter(function (q) { return q.n === 'Chiringuito Trangol'; })[0], a = l.t[1], b = l.t[2], ux = b[0] - a[0], uz = b[1] - a[1], k = Math.hypot(ux, uz), nx, nz; ux /= k; uz /= k; nx = -uz; nz = ux; if (W.coastX(a[1]) - a[0] > 0 !== nx > 0) { nx = -nx; nz = -nz; }
  function at(u, n) { return [a[0] + ux * u + nx * n, a[1] + uz * u + nz * n]; }
  TR = { at: at, hn: Math.atan2(nx, nz), hu: Math.atan2(ux, uz), ch: at(8.3, 3.2), ri: at(9.7, 3.9), vo: at(11.6, 1.1) };
  RY = mk({ x: TR.ri[0], z: TR.ri[1], h: TR.hn, sc: 1, cSh: lin('#d79a72'), cPa: lin('#d23b3b'), cSk: lin('#d79a72'), cHa: lin('#8a5a2c') }, ricky, 'Ricky'); RY.ricky = true; RY.c = 0; RY.f = []; RY.B = globo(); RY.tir = 0; RY.pots = [];
  var g = new T.Mesh(new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, map: tex(canvas(256, 256, function (g) { g.fillStyle = '#a8a24a'; for (var i = 0; i < 46; i++) { var a = i * 2.4, r = 16 * Math.sqrt(i * .55); g.beginPath(); g.ellipse(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 30 - i * .35, 25 - i * .3, a, 0, 7); g.fill(); } for (i = 0; i < 40; i++) { a = i * 2.1; r = 14 * Math.sqrt(i); g.fillStyle = ['#e3c063', '#c9c56a', '#7f8a35'][i % 3]; g.beginPath(); g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 3 + i % 4 * 1.6, 0, 7); g.fill(); } })) })); g.visible = false; scene.add(g); RY.ch = g;
  RY.go = new T.InstancedMesh(new T.SphereGeometry(.03, 6, 5), new T.MeshLambertMaterial({ color: 0xb4ad4c }), 46); RY.go.frustumCulled = false; RY.go.count = 0; RY.go.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(RY.go); RY.gt = [];
  // Pasow: 2,10 m de la suela a la coronilla
  var w = null, q; W.map.w.forEach(function (v) { if (v.n === 'Passeig Marítim' && (!w || v.L[v.L.length - 1] > w.L[w.L.length - 1])) w = v; }); PW = mk({ x: 0, z: 0, h: 0, sc: 2.1 / 1.757, cSh: lin('#eadfc6'), cPa: lin('#eadfc6'), cSk: lin('#b87950'), cHa: lin('#1c1512') }, pasow, 'Pasow'); PW.acc = [['chilaba'], ['manga']]; PW.pasow = true; PW.w = w; PW.B = globo(); PW.dir = 1; PW.cool = 0; PW.pau = 0;
  q = nearestS(w, 45, -9); pwPon(clamp(q - 55 + Math.random() * 110, 5, w.L[w.L.length - 1] - 5));
}
function pwAt(s) { var q = W.wayAt(PW.w, s), o = Math.sin(s * .045) * 1.7; return [q.x - q.dz * o, q.z + q.dx * o]; }
function pwPon(s) { PW.s = s; var q = pwAt(s), k = W.push(q[0], q[1], .5); PW.x = k.x; PW.z = k.z; PW.y = W.height(k.x, k.z); }

// ---------- Charly de día: no se mueve del Trangol ----------
var CHT = ['¡Otra Alhambra verde!', 'Ricky, guárdame uno de leopardo', 'Esta es la última. Bueno, la penúltima', 'Luego vamos a Gandía', '¡Buen tiro, Ricky!', 'En Gandía esto no lo hacen', '¡Salud!', 'La verde entra sola', 'De aquí no me levanta nadie', '¿Le hablo a Ricky de la del autoenchufable?', 'Cuando se haga de noche, a Gandía'];
function charlyDia(p, dt, d, to) {
  if (p.car) return false; var H = TR.ch, e = Math.hypot(H[0] - p.x, H[1] - p.z), B = CHB; p.va = false; p.fase += dt; p.sp = 0; p.fall = 0; p.sue = 0; p.cool = 0;
  if (e > 1 && (!p.pri || d > 60 && Math.hypot(H[0] - P.x, H[1] - P.z) > 35)) { p.x = H[0]; p.z = H[1]; e = 0; } p.dia = p.pri = true;
  if (e > .35 && !(p.hold > 0)) { // vuelve andando a por la siguiente
    p.arm = .35; var t = H, sp = 2.3, q, a, k; if (e > 13) { q = chAt(p.s); if (Math.hypot(q[0] - p.x, q[1] - p.z) < 3) p.s = Math.max(0, p.s - sp * dt); t = q; } a = Math.atan2(t[0] - p.x, t[1] - p.z); if (p.det > 0) { p.det -= dt; a += p.ds * 1.3; }
    p.h += angDiff(a, p.h) * Math.min(1, dt * 6); var ox = p.x, oz = p.z; k = W.push(p.x + Math.sin(p.h) * sp * dt, p.z + Math.cos(p.h) * sp * dt, .34); p.x = k.x; p.z = k.z; k = A.trunkHit(p.x, p.z, .3); if (k) { p.x += k[2]; p.z += k[3]; } p.sp = sp; if (Math.hypot(p.x - ox, p.z - oz) < sp * dt * .4 && !(p.det > 0)) { p.det = .6; p.ds = Math.random() < .5 ? 1 : -1; }
  } else { var hold = p.hold > 0, c = (G.t + 2) % 6.5; if (hold) p.hold -= dt; p.h += angDiff(hold || d < 4 ? to : Math.atan2(RY.x - p.x, RY.z - p.z) , p.h) * Math.min(1, dt * 4); p.arm = 10 + bebe(c); }
  p.y = W.height(p.x, p.z);
  globoTick(B, p, dt, d, 2.2, e < 2 ? CHT : CHS, 7); return true;
}
function bebe(c) { return c < 2.2 ? .5 + 1.35 * Math.min(1, c * 2.5, (2.2 - c) * 2.5) : .5; }
function charlyTarde(p) {
  G.who = p; CHB.s = 0; var N = 'Charly'; function fin() { G.who = null; CHB.n = 3; } function dice(t) { return function () { talk([[N, t]], fin); }; }
  ask(N, pick(['¡Hombreee! ¡Siéntate! Este es Ricky. No le mires las manos.', '¡Mi mejor amigo! ¿Una verde? Estamos aquí desde el desayuno. El de ayer.']), [
    ['¿Vamos a Gandía?', dice('¿Ahora? ¿Con este sol? A Gandía se va de noche. Cuando oscurezca me pongo en marcha y ya te encuentro yo.')],
    ['¿Qué hace Ricky?', dice(pick(['Tirar calzoncillos. Hay quien da de comer a las palomas.', 'Dice que es arte. Yo digo que es puntería.']))],
    ['¿Cuántas lleváis?', dice(pick(['Yo, dos. Ricky también dos. La mesa, cuarenta.', 'Las verdes no se cuentan, se sienten.']))],
    ['Os dejo tranquilos', dice('¡No te vayas! Bueno, vete. ¡Pero vuelve! ¿Cómo te llamabas?')]]);
}

// ---------- Ricky ----------
var RYD = ['¡Ahí va uno!', '¡Y este, de corazones!', '¡Vuela, precioso!', 'Este es de los buenos', '¡Talla L, señores!', '¡Charly, mira este!', 'Hoy vengo suelto', 'Me quedan pocos. ¡Mentira!', '¡Para la afición!'], RYN = ['Buaaargh', 'La última me ha sentado mal...', 'Han sido los kikos...', 'No vuelvo a beber. Hasta mañana', 'No me mires...', 'Uf... Ya está. ¡No está!', 'Era la decimocuarta, seguro'];
function ricky(p) {
  var N = 'Ricky', n = p.noc; G.who = p; p.B.s = 0; function fin() { G.who = null; p.B.n = 3; } function dice(t) { return function () { talk([[N, t]], fin); }; }
  if (n) return ask(N, pick(['Uf... espera... No, falsa alarma. Dime.', 'No te acerques, que llevas las zapatillas limpias.']), [
    ['¿Estás bien?', dice('Yo, de maravilla. Es la arena, que se mueve.')], ['¿Cuántas te has bebido?', dice(pick(['Catorce verdes. Pero lo malo ha sido la aceituna.', 'Las normales. Por seis.']))], ['¿Y Charly?', dice('Se ha ido a Gandía. O a Casa Carmen. Iba haciendo eses, así que a los dos sitios.')], ['Bebe agua, Ricky', dice('¿Agua? ¿Tú quieres rematarme?')]]);
  ask(N, pick(['¡Epa! Apártate un poco, que estás en la pista.', '¡Bienvenido! ¿Te gustan los de lunares o los de leopardo?']), [
    ['¿Por qué tiras calzoncillos?', dice(pick(['¿Y tú por qué no?', 'Porque si los guardo en casa, mi madre los lava.']))], ['¿Son tuyos?', dice('Todos. Pone Ricky en la goma. En la mayoría.')], ['¿Me das uno?', function () { talk([[N, '¡Toma! Recién salido del cajón.']], function () { fin(); p.c = 3.05; p.ati = true; }); }], ['Sigue, sigue', dice('Gracias. Un artista necesita público.')]]);
}
function rySuelta(p) {
  if (!RKG) rkInit(); var m = p.mano; p.mano = null; if (!m) return; var s = TR.at(0, 0), a = p.h + (Math.random() - .5) * 1.1, v = 4.5 + Math.random() * 4.5, vy = 4 + Math.random() * 2;
  if (p.ati) { var D = Math.hypot(P.x - p.x, P.z - p.z); a = Math.atan2(P.x - p.x, P.z - p.z); vy = 3.4; v = D / .68; p.ati = false; } p.f.push({ m: m, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: vy, r: 5 + Math.random() * 6 }); Snd.tok(.8);
}
function rickyTick(p, dt, d, to) {
  var n = esNoche(), i, f, cerca = d < 75, B = p.B; if (p.noc !== n) { var q = n ? TR.vo : TR.ri; if (p.noc !== undefined && d < 60 && Math.hypot(q[0] - p.x, q[1] - p.z) > .3) { // si estás delante, va andando
      if (p.mano) { scene.remove(p.mano); p.mano = null; } p.acc = null; p.dob = 0; p.arm = .1; p.go.count = 0; p.gt = []; p.ch.visible = false; if (p.hold > 0) { p.hold -= dt; p.sp = 0; p.h += angDiff(to, p.h) * Math.min(1, dt * 8); } else { var a = Math.atan2(q[0] - p.x, q[1] - p.z); p.h += angDiff(a, p.h) * Math.min(1, dt * 8); p.x += Math.sin(a) * 1.5 * dt; p.z += Math.cos(a) * 1.5 * dt; p.sp = 1.5; } p.y = W.height(p.x, p.z); globoTick(B, p, dt, d, 2.2, null, 1); return; }
    p.noc = n; p.x = q[0]; p.z = q[1]; p.y = W.height(q[0], q[1]); p.h = n ? TR.hu : TR.hn; p.c = 0; p.tir = 0; B.s = 0; B.n = 1; if (p.mano) { scene.remove(p.mano); p.mano = null; } p.ch.visible = n; if (n) { p.ch.position.set(q[0] + Math.sin(p.h) * .78, p.y + .035, q[1] + Math.cos(p.h) * .78); p.ch.scale.setScalar(.35); } }
  p.sp = 0; if (!cerca) { p.dob = n ? 1.05 : 0; p.arm = n ? 1.05 : .4; p.go.count = 0; p.gt = []; for (i = p.f.length - 1; i >= 0; i--) scene.remove(p.f[i].m); p.f = []; return; }
  var habla = p.hold > 0; if (habla) p.hold -= dt;
  if (n) {
    p.acc = null; p.c += habla ? 0 : dt; var c = p.c % 6.4, va = !habla && c < 2.1, h = Math.atan2(p.ch.position.x - p.x, p.ch.position.z - p.z); p.h += angDiff(habla ? to : h, p.h) * Math.min(1, dt * 6); var dob = habla ? .1 : va ? 1.12 + Math.sin(c * 11) * .07 : .95; p.dob = (p.dob || 0) + (dob - (p.dob || 0)) * Math.min(1, dt * 7); p.arm = p.dob * .95;
    if (va && !p.pot) { p.pot = true; p.ch.scale.setScalar(Math.min(1, p.ch.scale.x + .12)); if (d < 30) { Snd.puaj(clamp(1 - d / 30, .1, 1)); B.s = 0; } } else if (!va) p.pot = false;
    // la boca, con la cabeza agachada
    var y0 = p.y + .93 + .6 * Math.cos(p.dob) - .1 * Math.sin(p.dob), r0 = .6 * Math.sin(p.dob) + .1 * Math.cos(p.dob), bx = p.x + Math.sin(p.h) * r0, bz = p.z + Math.cos(p.h) * r0;
    if (va && c > .2) for (i = 0; i < 2; i++) if (p.gt.length < 46) p.gt.push([bx, y0, bz, Math.sin(p.h) * .35 + (Math.random() - .5) * .3, -.4 - Math.random() * .5, Math.cos(p.h) * .35 + (Math.random() - .5) * .3]);
    for (i = p.gt.length - 1; i >= 0; i--) { f = p.gt[i]; f[4] -= 9.8 * dt; f[0] += f[3] * dt; f[1] += f[4] * dt; f[2] += f[5] * dt; if (f[1] < p.y + .02) p.gt.splice(i, 1); } var M = new T.Matrix4(); p.go.count = p.gt.length; for (i = 0; i < p.gt.length; i++) { M.makeScale(.8 + i % 3 * .35, 1.5, .8 + i % 3 * .35); M.setPosition(p.gt[i][0], p.gt[i][1], p.gt[i][2]); p.go.setMatrixAt(i, M); } p.go.instanceMatrix.needsUpdate = true;
    if (!A.pcar && !G.talk && P.y < 2 && P.fall <= 0 && Math.hypot(P.x - p.ch.position.x, P.z - p.ch.position.z) < p.ch.scale.x * .75) { if (!p.pis) { p.pis = true; P.fall = .15; P.ft = .9; P.kx = Math.sin(P.h) * 2; P.kz = Math.cos(P.h) * 2; Snd.crash(3); toast('Has resbalado', 'Mejor no mires en qué', 3); } } else if (Math.hypot(P.x - p.x, P.z - p.z) > 4) p.pis = false;
    globoTick(B, p, dt, d, 1.95, va ? null : RYN, 6);
  } else {
    p.dob = 0; p.go.count = 0; p.gt = []; if (!habla || p.mano) p.c += dt; var k = p.c % 6; // bebe, saca otro y lo lanza
    p.h += angDiff(habla || p.ati ? to : k < 3 && Math.abs(angDiff(TR.hn, p.h)) < .1 ? TR.hn : k < 2.6 ? Math.atan2(CH.x - p.x, CH.z - p.z) : TR.hn + Math.sin(Math.floor(p.c / 6) * 2.3) * .6, p.h) * Math.min(1, dt * 7);
    if (k < 3) { p.acc = [['botella']]; p.arm = 10 + bebe(k); p.tiro = false; }
    else if (k < 5) { p.acc = null; if (!p.mano && !p.tiro) { if (!RKG) rkInit(); p.mano = new T.Mesh(RKG, RKTX[Math.floor(Math.random() * RKTX.length)]); p.mano.castShadow = true; scene.add(p.mano); if (!G.talk) { diEn(B, pick(RYD), 2.2); } } p.arm = 10 + (k < 4.1 ? .5 + (k - 3) * 2.45 : k < 4.35 ? 3.2 - (k - 4.1) * 6.4 : Math.max(.5, 1.6 - (k - 4.35) * 2)); if (k > 4.24 && p.mano) { p.tiro = true; rySuelta(p); } }
    else { p.arm = 10.5; }
    if (p.mano) { var ar = p.arm - 10, ca = Math.cos(p.h), sa = Math.sin(p.h), X = -.21, Z = .62 * Math.sin(ar); p.mano.position.set(p.x + ca * X + sa * Z, p.y + 1.36 - .62 * Math.cos(ar), p.z - sa * X + ca * Z); p.mano.rotation.set(0, p.h + 1.2, Math.sin(G.t * 9) * .15); }
    globoTick(B, p, dt, d, 2.2, null, 1);
  }
  for (i = p.f.length - 1; i >= 0; i--) {
    f = p.f[i]; f.vy -= 9.8 * dt; var o = f.m.position; o.x += f.vx * dt; o.y += f.vy * dt; o.z += f.vz * dt; f.m.rotation.x += f.r * dt; f.m.rotation.y += f.r * .6 * dt;
    if (!f.dio && !A.pcar && Math.hypot(o.x - P.x, o.z - P.z) < .5 && o.y < P.y + 1.8 && o.y > P.y + .7) { f.dio = true; f.vx *= -.12; f.vz *= -.12; f.vy = 1; shake = .12; Snd.tok(1); toast('¡En toda la cara!', pick(['Era de los usados', 'Leopardo, talla L', 'Todavía estaba calentito']), 2.6); }
    var g = W.height(o.x, o.z); if (o.y < g + .2) {
      scene.remove(f.m); p.f.splice(i, 1);
      // se queda en la arena para recogerlo, hasta doce al día
      if (W.ground(o.x, o.z) === 3 && g > W.SEA + .1 && !W.push(o.x, o.z, .3).on) { if (p.dd !== G.dia) { p.dd = G.dia; p.nd = 0; } if (p.nd < 12 && RK.m.length < 16) { p.nd++; f.m.position.y = g + .2; f.m.rotation.set(-1.05, Math.random() * 6.28, 0, 'YXZ'); f.m.scale.setScalar(1.15); scene.add(f.m); RK.m.push(f.m); } }
    }
  }
}

// ---------- Pasow: dos metros diez de abrazo ----------
var PWA = ['¡Ven aquí, hermano!', '¡Un abrazo!', '¡Cuánto tiempo!', '¡Qué alegría verte!', '¡Aprieta, aprieta!', '¡Hermano de mi vida!', '¡Este va por ayer!', '¡Y mañana, otro!'], PWP = ['Qué buena brisa', '¿Quién quiere un abrazo?', 'Hoy huele a mar', 'Paseíto y abrazo, no hay más', 'Buen día para abrazar', 'Desde aquí arriba se ve Gandía'];
function pasow(p) {
  var N = 'Pasow'; G.who = p; p.B.s = 0; function fin() { G.who = null; p.B.n = 4; } function dice(t) { return function () { talk([[N, t]], fin); }; }
  ask(N, pick(['¡Hermano! ¿Todo bien? ¿La familia bien? ¿El coche bien?', '¡Mira quién está aquí! Hoy el paseo es más bonito.']), [
    ['Dame otro abrazo', function () { fin(); p.cool = 0; p.ven = true; }], ['¿Cuánto mides?', dice('Dos metros diez. En la playa no necesito sombrilla: la sombrilla soy yo.')], ['¿Qué haces por aquí?', dice(pick(['Pasear. Y si veo a alguien, lo abrazo. Es un horario muy tranquilo.', 'Voy hasta el final del paseo y vuelvo. Por el camino siempre cae algún abrazo.']))], ['Hasta luego, Pasow', dice('Hasta luego, hermano. Donde te vea, te abrazo.')]]);
}
function abrSuelta() { if (!AB) return; AB = null; P.arm = 0; PW.arm = 0; PW.cool = 9; PW.va = false; PW.ven = false; PW.lejos = false; }
function pasowTick(p, dt, d, to) {
  var c = A.pcar, a, k, B = p.B, w = p.w, l = w.L[w.L.length - 1]; p.cool = Math.max(0, p.cool - dt); p.sp = 0; p.y = W.height(p.x, p.z); if (d > 16) p.lejos = true;
  if (AB) {
    if (G.talk || G.die > 0 || P.fall > 0 || AB.c !== c) abrSuelta();
    else {
      AB.t += dt; k = clamp(Math.min(AB.t * 4, (AB.T - AB.t) * 4), 0, 1); p.h = AB.h; p.arm = AB.c ? 1.45 : 1.2 + .3 * k;
      if (!AB.c) { P.x = AB.x; P.z = AB.z; P.y = AB.y + .3 * k + Math.abs(Math.sin(AB.t * 5)) * .05 * k; P.h = AB.h + Math.PI + Math.sin(AB.t * 5) * .07; P.sp = 0; P.arm = 1.25 * k; p.h = AB.h + Math.sin(AB.t * 5) * .07; }
      if (!AB.ok && AB.t > .35) { AB.ok = true; Snd.ding(); G.abr = (G.abr || 0) + 1; if (!c) G.energy = Math.min(100, G.energy + 15); save(); diEn(B, pick(PWA), 2.4); toast(c ? 'Pasow ha abrazado el coche' : 'Abrazo de Pasow', (c ? 'Contigo dentro' : '+15 de salud') + '. Llevas ' + G.abr, 2.8); }
      if (AB.t >= AB.T) { if (!AB.c) P.y = AB.y; abrSuelta(); }
    }
    globoTick(B, p, dt, d, 2.45, null, 1); return;
  }
  // siempre que te ve; después espera un poco o a que te vayas y vuelvas
  var puede = !G.talk && !(G.die > 0) && !P.swim && P.fall <= 0 && P.y < 2.6 && (!c || Math.abs(A.speed(c)) < 1.5), nue = p.ven || p.cool <= 0 || p.lejos && p.cool < 6;
  if (puede && !p.va && nue && (p.ven || d < 5 || d < 24 && chVe(p, dt, d))) { p.va = true; p.t = 0; if (!(p.vi > G.t)) toast('Pasow te ha visto', 'Y viene a darte un abrazo', 2.6); p.vi = G.t + 25; Snd.ding(); diEn(B, '¡Hermanooo!', 2); }
  if (p.va && (!puede && !G.talk || d > 38 || (p.t += dt) > 25)) { p.va = false; p.ven = false; p.cool = 5; }
  if (p.hold > 0) { p.hold -= dt; p.arm = .1; p.h += angDiff(to, p.h) * Math.min(1, dt * 8); globoTick(B, p, dt, d, 2.45, null, 1); return; }
  var tx, tz, sp = 1.25, D;
  if (p.va) {
    tx = P.x; tz = P.z; D = d; sp = d > 3 ? 5.4 : 3.2; p.arm = d < 9 ? 1.35 : .9;
    if (d < (c ? 2.1 : .92)) { AB = { t: 0, T: 2.5, c: c, x: P.x, y: P.y, z: P.z, h: to }; if (!c) { AB.x = p.x + Math.sin(to) * .4; AB.z = p.z + Math.cos(to) * .4; } return; }
  } else {
    p.arm = .06; var q = pwAt(p.s); 
    // si paseas por allí y anda lejos, asoma a un centenar de metros
    if (d > 190 && (p.bus = (p.bus || 0) - dt) <= 0 && (p.bus = 1) && (a = nearestS(w, P.x, P.z), k = W.wayAt(w, a), Math.hypot(k.x - P.x, k.z - P.z) < 60)) { var s = a + (Math.random() < .5 ? -1 : 1) * (75 + Math.random() * 45); if (s < 5 || s > l - 5) s = 2 * a - s; s = clamp(s, 5, l - 5); pwPon(s); p.dir = Math.random() < .7 ? (a > s ? 1 : -1) : (a > s ? -1 : 1); return; }
    D = Math.hypot(q[0] - p.x, q[1] - p.z); if (p.pau > 0) { p.pau -= dt; if (D < 2) D = 0; } else if (D < 3) { p.s += p.dir * sp * dt; if (p.s < 4 || p.s > l - 4) { p.s = clamp(p.s, 4, l - 4); p.dir = -p.dir; } if (Math.random() < dt * .03) p.pau = 2 + Math.random() * 3; } tx = q[0]; tz = q[1]; if (D > 5) sp = 1.9;
    if (d < 5 && !G.talk && !c) { D = 0; }
  }
  if (D > .35) {
    a = Math.atan2(tx - p.x, tz - p.z); if (p.det > 0) { p.det -= dt; a += p.ds * 1.3; } p.h += angDiff(a, p.h) * Math.min(1, dt * 8); var ox = p.x, oz = p.z, nx = p.x + Math.sin(a) * sp * dt, nz = p.z + Math.cos(a) * sp * dt;
    if (W.height(nx, nz) > W.SEA - .3) { k = W.push(nx, nz, .42); p.x = k.x; p.z = k.z; k = A.trunkHit(p.x, p.z, .4); if (k) { p.x += k[2]; p.z += k[3]; } p.sp = sp; } if (Math.hypot(p.x - ox, p.z - oz) < sp * dt * .4 && !(p.det > 0)) { p.det = .5; p.ds = Math.random() < .5 ? 1 : -1; }
  } else if (d < 6) p.h += angDiff(to, p.h) * Math.min(1, dt * 4);
  globoTick(B, p, dt, d, 2.45, p.va ? null : PWP, 9);
}

// ---------- la ancianita del Bar No Bar, personaje inventado: entras, te lo aclara y te saca a la calle de un puñetazo ----------
var AN = null, NB = { e: 0, t: 0, cool: 0 };
var ANF = ['Oye niño, esto no es un bar.'], AND = ['¡Y cierra la puerta!', '¡Al bar, al bar!', '¡Y límpiate los pies!', '¡Que estoy con la novela!', '¡El Portal está más abajo!'];
function ancianaInit(mk) { var h = W.nobar.ho; AN = mk({ x: h[0], z: h[1], h: W.nobar.hh, sc: .84, cSh: lin('#4a3f5c'), cPa: lin('#4a3f5c'), cSk: lin('#e6bd9f'), cHa: lin('#e9e7e2') }, function () { }, 'Bar No Bar'); AN.anc = true; AN.acc = [['bata'], ['mono']]; AN.B = globo(); }
function ancianaTick(p, dt, d, to) {
  var h = W.nobar.ho, n = NB; p.sp = 0; p.y = .1; globoTick(p.B, p, dt, d, 1.75, null, 1);
  if (d > 40 && !n.e) return; if (n.e === 1 || n.e === 2 || n.e === 3) return;
  var D = Math.hypot(h[0] - p.x, h[1] - p.z), a = D > .15 ? Math.atan2(h[0] - p.x, h[1] - p.z) : d < 9 ? to : W.nobar.hh; p.h += angDiff(a, p.h) * Math.min(1, dt * 5); p.arm = d < 9 && d > 2.5 && G.t % 5 < 1.4 ? 11.4 + Math.sin(G.t * 11) * .25 : .1;
  if (D > .15) { p.x += Math.sin(a) * 1.1 * dt; p.z += Math.cos(a) * 1.1 * dt; p.sp = 1.1; }
}
function nobarTick(dt) {
  var n = NB, o = W.nobar, p = AN; if (!p) return; o.en = o.dentro(P.x, P.z) && n.e !== 3; n.t += dt; n.cool = Math.max(0, n.cool - dt);
  if (!n.e) {
    if (!o.en || A.pcar || G.talk || G.die > 0 || P.fall > 0 || n.cool > 0) return; var l = o.loc(P.x, P.z); if (l[0] < 3.1 || l[1] < 1.7) return; // un par de pasos dentro
    n.e = 1; n.t = 0; n.x = P.x; n.z = P.z; n.pu = l[1] < l[0] - .4 && Math.abs(l[0] - 3.15) < 1.6 ? 1 : 0; diEn(p.B, ANF[0], 9); toast('La ancianita', '«' + ANF[0] + '»', 3); Snd.door(); G.look = 3; return;
  }
  var dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz);
  if (n.e < 3) { P.x = n.x; P.z = n.z; P.sp = 0; P.h += angDiff(a + Math.PI, P.h) * Math.min(1, dt * 7); G.yaw += angDiff(a + .42, G.yaw) * Math.min(1, dt * 4); G.pit += (.1 - G.pit) * Math.min(1, dt * 3); G.look = 1; p.h += angDiff(a, p.h) * Math.min(1, dt * 9); }
  if (n.e === 1) { // se te planta delante
    p.arm = 11.3 + Math.sin(G.t * 12) * .22; p.sp = 0; if (d > .85) { var v = Math.min(2.6, d) * dt; p.x += dx / d * v; p.z += dz / d * v; p.sp = 2.4; } if (d <= .95 && n.t > 2.3 || n.t > 5) { n.e = 2; n.t = 0; }
  } else if (n.e === 2) { // coge impulso y pega
    p.arm = n.t < .4 ? 10 - .95 * Math.min(1, n.t * 4) : 10 + 1.62; if (n.t > .47) {
      n.e = 3; n.t = 0; n.y = P.y; var q = o.pu[n.pu], k = W.push(q.f[0], q.f[1], .5); n.f = [k.x, k.z]; n.d = q.d; n.l0 = Math.hypot(q.d[0] - n.x, q.d[1] - n.z); n.l1 = Math.hypot(n.f[0] - q.d[0], n.f[1] - q.d[1]); n.T = .55 + (n.l0 + n.l1) * .055;
      shake = .5; Snd.crash(9); G.energy = Math.max(6, G.energy - 10); G.nob = (G.nob || 0) + 1; save(); toast('¡¡PUÑETAZO!!', '−10 de salud. A la calle' + (G.nob > 1 ? ' por ' + G.nob + 'ª vez' : ''), 3.4); diEn(p.B, pick(AND), 3);
    }
  } else if (n.e === 3) { // vuelo hasta la calle, pasando por la puerta
    var u = Math.min(1, n.t / n.T), s = u * (n.l0 + n.l1), w; if (s < n.l0) { w = s / n.l0; P.x = lerp(n.x, n.d[0], w); P.z = lerp(n.z, n.d[1], w); } else { w = (s - n.l0) / n.l1; P.x = lerp(n.d[0], n.f[0], w); P.z = lerp(n.d[1], n.f[1], w); }
    P.y = n.y * (1 - u) + W.height(P.x, P.z) * u + Math.sin(u * 3.1416) * 1.05; P.fall = Math.min(1, .3 + u * 3); P.ft = 1; P.kx = P.kz = 0; P.sp = 0; var b = Math.atan2(n.d[0] - n.x, n.d[1] - n.z); P.h = b + Math.PI; G.yaw += angDiff(b - .3, G.yaw) * Math.min(1, dt * 4); G.pit += (.16 - G.pit) * Math.min(1, dt * 3); G.look = 2; p.arm = n.t < .35 ? 11.6 : .1;
    if (u >= 1) { var e = Math.atan2(n.f[0] - n.d[0], n.f[1] - n.d[1]); P.y = W.height(P.x, P.z); P.ft = 1.4; P.kx = Math.sin(e) * .9; P.kz = Math.cos(e) * .9; n.e = 0; n.cool = 1.5; Snd.crash(5); shake = .25; }
  }
}

// ---------- El 24 horas: Salva, que nos salva, y los de los mamporros en la puerta ----------
var SV = null, GO = { L: [], t: 0, paz: 0, cool: 0, z: [] }, CERV = { n: 'Cerveza', p: 2, beer: 1 }, CUBA = { n: 'Cubata', p: 5, beer: 2 };
var SVF = ['¡Pasa, pasa, que está abierto!', '¿Cerrar? ¿Eso qué es?', 'Hay cerveza fría y cubatas', 'La llave la perdí en 2009', 'Pegarse, fuera. Beber, dentro', 'Aquí las horas son todas buenas'];
var GOM = ['¡Se dice HAIGA!', '¡Cocreta está bien dicho!', '¿Qué me has llamao?', '¡Gandía es con J!', '¡Dos y dos son veintidós!', '¡La O es la redonda!', '¡Que sé leer! ¡Los números!', '¡Almóndiga, animal!', '¡Eso no viene en los libros!'], GOP = ['¡Te quiero, tío!', '¡Eres un hermano!', '¿Y por qué era?', '¿Tú sabes leer? Yo tampoco', '¡Ven aquí, tontorrón!'];
// al que le saltan un diente se le queda la queja en dos tiempos
var GOD = ['¡Chaaachoo, que me has saltao un dienteeeee!', '¡Que era de brooomaaa!'];
function saltaDiente(p, de, d) {
  if (d > 45) return; var a = Math.atan2(p.x - de.x, p.z - de.z) + (Math.random() - .5) * 1.6, v = 1.6 + Math.random() * 1.6, m, i = GO.di = ((GO.di || 0) + 1) % 10, D = GO.D || (GO.D = []);
  if (!D[i]) { var f = FB.d, t = FB.dt; FB.d = null; diente(0, 0, 0, 0, 0); m = FB.d; FB.d = f; FB.dt = t; m.scale.setScalar(1.7); D[i] = { m: m }; } m = D[i]; m.m.visible = true; m.m.position.set(p.x, p.y + 1.6, p.z); m.vx = Math.sin(a) * v; m.vz = Math.cos(a) * v; m.vy = 3.2 + Math.random(); m.t = 40;
  if (!GO.fr && !(GO.qj > G.t) && !(GO.paz > 0) && !G.talk && !W.h24.en) { GO.q = p; GO.fr = GOD[1]; GO.qj = G.t + 13; diEn(GO.B, GOD[0], 3.1); GO.B.n = 6.4; }
}
function dientesTick(dt) { (GO.D || []).forEach(function (e) { if (!(e.t > 0)) return; e.t -= dt; if (e.t <= 0) { e.m.visible = false; return; } var o = e.m.position, g = W.height(o.x, o.z) + .09; if (o.y > g || e.vy > 0) { e.vy -= 9.8 * dt; o.x += e.vx * dt; o.y += e.vy * dt; o.z += e.vz * dt; e.m.rotation.x += 11 * dt; e.m.rotation.z += 7 * dt; if (o.y <= g) { o.y = g; if (e.vy < -1.4) { e.vy *= -.38; e.vx *= .5; e.vz *= .5; } else { e.vy = 0; e.m.rotation.set(1.5, e.m.rotation.y, 0); } } } }); }
function pide(it) { G.actn = { k: 'carta', m: [it] }; act(); }
function salva(p) {
  var N = 'Salva'; G.who = p; p.B.s = 0; function fin() { G.who = null; p.B.n = 4; } function dice(t) { return function () { talk([[N, t]], fin); }; } function pon(it) { return function () { fin(); pide(it); }; }
  var mal = G.energy < 60 || G.drunk > 0; ask(N, mal ? pick(['¡Madre mía, qué cara traes! Siéntate, que esto lo arreglo yo.', 'A ti te hace falta que te salven. Y yo me llamo Salva.']) : pick(['¡Hombre! ¿Qué te pongo? Está abierto. Siempre está abierto.', 'Son las ' + clock() + '. Buena hora. Aquí todas lo son.']), [
    ['Una cerveza · ' + CERV.p + ' €', pon(CERV)], ['Un cubata · ' + CUBA.p + ' €', pon(CUBA)], ['¡Sálvame, Salva!', function () { fin(); salvar(); }],
    [Math.random() < .5 ? '¿Nunca cierras?' : '¿Y los de la puerta?', null]]);
  ASK[3][1] = /cierras/.test(ASK[3][0]) ? dice(pick(['Cerré una vez, para pintar. Se me metieron dentro igual.', 'Abrí un martes. Y hasta hoy.'])) : dice(pick(['Son analfabetos, no le des más vueltas. Pero buena gente.', 'El cartel de «no pegarse» lo puse yo. El problema es que hay que leerlo.', 'Barro más dientes que colillas.']));
}
function salvar() { if (G.energy >= 99 && !(G.drunk > 0) && !G.beers) return talk([['Salva', '¿De qué te salvo, si estás hecho un toro? Tómate algo.']]); G.energy = 100; G.beers = 0; if (G.drunk > 0) G.drunk = .01; Snd.ding(); toast('Salva te ha salvado', 'Salud al máximo y cabeza despejada. Invita la casa', 3.4); if (SV) diEn(SV.B, '¡Para eso estamos!', 2.4); }
// si te desmayas cerca, te recoge Salva y no te cobra
function salvaRescata() { var o = W.h24, q = ll(97470, 14460); if (!o || Math.hypot(P.x - o.x, P.z - o.z) > Math.hypot(P.x - q[0], P.z - q[1])) return false; q = o.at(4, 3); respawn(q[0], q[1]); P.x = q[0]; P.z = q[1]; P.h = o.hs + Math.PI; G.yaw = o.hs; G.beers = 0; toast('Salva te ha salvado', 'Te despiertas en El 24 horas. No te cobra nada', 4.5); return true; }

function golpe(p) {
  var N = 'Uno de la puerta'; G.who = p; function fin() { G.who = null; } function dice(t) { return function () { talk([[N, t]], fin); }; }
  if (GO.paz > 0) return ask(N, '¿Peleando nosotros? ¡Si este es mi hermano!', [['¿Y los mamporros?', dice('¿Eso? Eso era cariño. Del fuerte.')], ['Así me gusta', dice('Si es que haiga lo que haiga, nos queremos. ¿Cómo que se dice haya?')]]);
  ask(N, '¿Tú también quieres?', [['¿Por qué os pegáis?', dice(pick(['¡Ha dicho que no sé leer! ¡Y es verdad, pero que no lo diga!', 'Porque somos analfabetos. Lo pone ahí. Creo.', 'Dice que haiga está mal dicho. ¡Haiga! ¡De toda la vida!']))], ['¡Haya paz!', function () { fin(); if (Math.random() < .7) { GO.paz = 25; GO.t = 0; Snd.ding(); toast('Has puesto paz', 'Durará hasta que uno abra la boca', 3); } else { GO.cool = 0; golpeA(p); } }], ['Seguid, seguid', dice('¡Gracias! ¡Un poco de respeto por el oficio!')]]);
}
function golpeA(p) { if (GO.cool > 0) return; GO.cool = 6; var a = Math.atan2(P.x - p.x, P.z - p.z); P.fall = .15; P.ft = 1.1; P.kx = Math.sin(a) * 3.2; P.kz = Math.cos(a) * 3.2; G.energy = Math.max(6, G.energy - 6); shake = .25; Snd.crash(6); zas(P.x, 1.6, P.z); toast('Te ha caído uno', '−6 de salud, por ponerte en medio', 2.8); }
function zas(x, y, z) { var q = GO.z[GO.zi = ((GO.zi || 0) + 1) % GO.z.length]; q.m.position.set(x, y, z); q.t = .55; q.m.material.rotation = (Math.random() - .5) * .6; q.m.visible = true; }
function h24Init(mk) {
  var o = W.h24; SV = mk({ x: o.sa[0], z: o.sa[1], h: o.hs, sc: 1.02, cSh: lin('#22386f'), cPa: lin('#2a2c31'), cSk: lin('#d9a27c'), cHa: lin('#3a2a1e') }, salva, 'Salva'); SV.salva = true; SV.B = globo(); SV.acc = null;
  [['#c23a3a', '#2c3a52', '#d9a27c', '#2a1d16', 1.03], ['#f0c23a', '#4a4f57', '#e3b08a', '#6a4326', .98], ['#3f8a6a', '#26282b', '#c98f68', '#1e1714', 1.06], ['#e8e4da', '#35506a', '#dca57f', '#8a5a2c', .97]].forEach(function (c, i) { var q = o.at(i < 2 ? 1.4 : 7, -5.2), p = mk({ x: q[0], z: q[1], h: 0, sc: c[4], cSh: lin(c[0]), cPa: lin(c[1]), cSk: lin(c[2]), cHa: lin(c[3]) }, golpe, 'Mamporros'); p.gol = true; p.i = i; p.c0 = q; p.gp = 0; p.caf = 0; p.nk = 0; p.spr.scale.set(.001, .001, 1); GO.L.push(p); }); GO.B = globo(); GO.n = 1;
  ['¡ZAS!', '¡PAM!', '¡TOMA!', '¡CATACROC!'].forEach(function (t, i) { var c = canvas(256, 256, function (g) { g.translate(128, 128); g.fillStyle = ['#ffd23a', '#ff8a3a', '#ffe98a', '#ff6a5a'][i]; g.strokeStyle = '#8a1c1c'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); for (var j = 0; j < 22; j++) { var r = j % 2 ? 76 : 118 - j % 4 * 7, a = j / 22 * 6.2832; g.lineTo(Math.cos(a) * r, Math.sin(a) * r * .82); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#8a1c1c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 50px Shrikhand,Georgia,serif'; g.fillText(t, 0, 3, 160); }), m = new T.Sprite(new T.SpriteMaterial({ map: tex(c), transparent: true, depthWrite: false, fog: false })); m.visible = false; scene.add(m); GO.z.push({ m: m, t: 0 }); });
}
function salvaTick(p, dt, d, to) { var h = W.h24.sa; p.sp = 0; p.y = .1; p.x = h[0]; p.z = h[1]; if (p.hold > 0) p.hold -= dt; p.h += angDiff(d < 9 ? to : W.h24.hs + Math.sin(G.t * .4) * .5, p.h) * Math.min(1, dt * 5); var c = G.t % 7; p.arm = d < 14 && d > 4 && c < 1.6 ? 12.4 + Math.sin(G.t * 10) * .25 : .75 + Math.sin(G.t * 5) * .12; globoTick(p.B, p, dt, d, 2.25, W.h24.en || d < 9 ? SVF : null, 7); }
function golTick(p, dt, d) {
  var o = GO.L[p.i ^ 1], par = p.i >> 1; if (d > 70) { p.sp = 0; return; } p.y = W.height(p.x, p.z); if (p.hold > 0) p.hold -= dt;
  if (GO.paz > 0) { p.fall = Math.max(0, p.fall - dt * 2.5); p.dob = 0; var a = par * 1.7 + G.t * .15 + (p.i & 1) * Math.PI, x = p.c0[0] + Math.sin(a) * .42, z = p.c0[1] + Math.cos(a) * .42; p.x += (x - p.x) * Math.min(1, dt * 3); p.z += (z - p.z) * Math.min(1, dt * 3); p.h = Math.atan2(o.x - p.x, o.z - p.z); p.arm = 1.15 + Math.sin(G.t * 6 + p.i) * .12; p.sp = 0; return; }
  if (p.caf > 0) { p.caf -= dt; p.fall = Math.min(1, p.fall + dt * 6, Math.max(0, p.caf * 2.2)); p.arm = .3; p.dob = 0; p.sp = 0; if (p.caf <= 0) { p.fall = 0; p.caf = 0; } return; }
  // bailan en corro y se turnan los golpes
  var w = G.t * .55 + par * 2 + (p.i & 1) * Math.PI, r = .5 + Math.max(0, p.nk) * .5; p.nk = Math.max(0, p.nk - dt * 1.6); var tx = p.c0[0] + Math.sin(w) * r, tz = p.c0[1] + Math.cos(w) * r; p.x += (tx - p.x) * Math.min(1, dt * 9); p.z += (tz - p.z) * Math.min(1, dt * 9); p.h = Math.atan2(o.x - p.x, o.z - p.z); p.sp = 1.1; p.dob = -.55 * p.nk;
  var T0 = 1.15, ph = (G.t + par * .5) / T0, tur = Math.floor(ph) % 2 === (p.i & 1), f = ph % 1; p.arm = o.caf > 0 ? 2.7 : !tur ? 1.25 : f < .3 ? 10 + 1.2 - f * 6 : f < .42 ? 10 + 1.6 : 10 + 1.25;
  if (tur && f > .32 && p.lg !== Math.floor(ph) && !(o.caf > 0)) { p.lg = Math.floor(ph); o.nk = 1; var ko = Math.random() < .13; if (ko) { o.caf = 3.8; o.nk = 0; } if (ko || Math.random() < .12) saltaDiente(o, p, d); if (d < 40) { zas(lerp(p.x, o.x, .75), 1.75, lerp(p.z, o.z, .75)); if (d < 26) { Snd.tok(clamp(1.3 - d / 24, .15, 1)); if (ko || Math.random() < .3) Snd.crash(clamp(5 - d / 6, .5, 4)); } } if (!A.pcar && !G.talk && P.y < 2 && P.fall <= 0 && !(G.die > 0) && Math.hypot(P.x - o.x, P.z - o.z) < .85) golpeA(p); }
}
function h24Tick(dt) {
  var o = W.h24; if (!o || !SV) return; o.en = o.dentro(P.x, P.z); var d = Math.hypot(P.x - o.x, P.z - o.z); dientesTick(dt); GO.cool = Math.max(0, GO.cool - dt); GO.z.forEach(function (q) { if (!(q.t > 0)) return; q.t -= dt; var u = 1 - q.t / .55, s = .95 * Math.min(1, u * 6) * (1 + u * .25); q.m.scale.set(s, s, 1); q.m.material.opacity = Math.min(1, q.t * 5); if (q.t <= 0) q.m.visible = false; });
  if (d > 90) { GO.B.m.visible = false; G.v24 = false; return; } o.tick(G.t, W.night); if (d < 13 && !G.v24 && !A.pcar) { G.v24 = true; toast('El 24 horas', 'Abierto. Siempre', 2.8); }
  // riña de tres cuartos de minuto, reconciliación y vuelta a empezar
  if (!G.talk) { GO.t += dt; if (GO.paz > 0) { if ((GO.paz -= dt) <= 0) { GO.paz = 0; GO.t = 0; GO.n = 0; } } else if (GO.t > 48) { GO.paz = 13; GO.t = 0; GO.n = 0; GO.L.forEach(function (p) { p.caf = 0; }); } }
  if (GO.fr && !G.talk && GO.B.s <= .06) { if (!(GO.paz > 0)) diEn(GO.B, GO.fr, 2.6); GO.fr = null; } if (GO.B.s <= 0 && GO.n - dt <= 0) GO.q = GO.L[Math.floor(Math.random() * 4)]; var q = GO.q || GO.L[0]; globoTick(GO.B, q, dt, Math.hypot(P.x - q.x, P.z - q.z), 2.25, W.h24.en ? null : GO.paz > 0 ? GOP : GOM, 2.4);
}

// ---------- Juanvi, el dueño de Casa Carmen: muchos años, cinta en la frente y parkour ----------
var JV = null, JVF = ['¡Hop!', '¡La rodilla ni se nota!', '¡Del sofrito al salto!', '¡A mis años y sin calentar!', '¡Paso, que voy!', '¡Que se pasa el arroz!', '¡Más fino que el socarrat!'];
// circuito en ejes de la fachada [a, b, altura]: c corre, s salta (duración, arco, vueltas), q se para
var JVR = [['q', 2.4, 0], ['c', 10.7, 3.8, 0, 3.6], ['s', 9.65, 2.72, 1.36, .55, .5, 0], ['c', 6.25, 2.72, 1.3, 2.8], ['s', 4.7, 4.5, 0, .8, 1, 1], ['c', -.6, 4.7, 0, 4.8], ['c', -1.9, 3.8, 0, 4.8], ['s', -3.2, 2.98, 1.4, .34, .25, 0], ['s', -4.1, 1.9, 2.87, .42, .45, 0], ['c', -7, 1.5, 2.87, 3.4], ['q', 1.8, 1], ['s', -9.3, 3.4, 0, 1, 1.1, -1], ['c', -9.3, 5.1, 0, 3.8], ['c', 11.3, 5.2, 0, 4.2]];
function juanviInit(mk) { var o = W.carmen; if (!o) return; var q = o.at(11.3, 5.2); JV = mk({ x: q[0], z: q[1], h: 0, sc: .97, cSh: lin('#f7f6f2'), cPa: lin('#1f4fa0'), cSk: lin('#dba585'), cHa: lin('#dba585') }, juanvi, 'Juanvi'); JV.juanvi = true; JV.acc = [['juanvi']]; JV.B = globo(); JV.i = 0; JV.u = 0; JV.o = [11.3, 5.2, 0]; }
function juanvi(p) {
  var N = 'Juanvi'; G.who = p; p.B.s = 0; function fin() { G.who = null; p.B.n = 3; } function dice(t) { return function () { talk([[N, t]], fin); }; } var gra = G.jvd !== G.dia;
  ask(N, 'Què fa? ¿Quieres paella?', [[gra ? '¡Venga esa paella!' : 'Otro plato · 8 €', function () {
    fin(); if (!gra && G.cash < 8) return toast('No te llega', 'El segundo plato cuesta 8 €', 2.4); if (!gra) G.cash -= 8; G.jvd = G.dia; G.energy = 100; save(); Snd.ding(); toast('Paella de Juanvi', 'Salud al máximo. ' + (gra ? 'Invita la casa' : 'Con socarrat'), 3); diEn(p.B, '¡Bon profit!', 2.2);
  }], ['¿Cuántos años tienes?', dice(pick(['Muchos. Pero repartidos por todo el cuerpo.', 'Los suficientes para que me cedan el asiento. Lo salto por encima.']))], ['¿Y esa cinta?', dice(pick(['Para el sudor. Y porque el pelo ya no lo para nadie.', 'Me la dio la vida. Bueno, un mercadillo.']))], ['No, gracias', dice('¿Que no? ¿Paella y no? Voy a dar un salto, a ver si se me pasa.')]]);
}
function juanviTick(p, dt, d, to) {
  var o = W.carmen, R = JVR[p.i], k = R[0], u, q, A0 = p.o, h; if (d > 110) { p.sp = 0; p.vol = 0; p.B.m.visible = false; return; }
  p.vol = 0; p.fall = 0; p.air = k === 's' || A0[2] > .5 || R.length > 4 && R[3] > .5; if (p.hold > 0) p.hold -= dt;
  if (!p.air && (p.hold > 0 || G.who === p)) { p.sp = 0; p.arm = .1; p.h += angDiff(to, p.h) * Math.min(1, dt * 9); globoTick(p.B, p, dt, d, 2.15, null, 1); return; }
  if (k === 'q') { // calienta en la acera o saluda desde el techo
    p.u += dt; p.sp = 0; if (R[2]) { p.h += angDiff(o.h, p.h) * Math.min(1, dt * 8); p.arm = 2.75 + Math.sin(G.t * 9) * .2; } else { p.arm = 1.5 + Math.sin(G.t * 5) * 1.3; q = o.at(A0[0], A0[1]); p.x = q[0]; p.z = q[1]; p.y = Math.abs(Math.sin(G.t * 5)) * .14; } if (p.u >= R[1]) { p.u = 0; p.i++; } globoTick(p.B, p, dt, d, 2.15, JVF, 4); return;
  }
  var L = Math.hypot(R[1] - A0[0], R[2] - A0[1]); p.u += dt / (k === 'c' ? L / R[4] : R[4]); u = Math.min(1, p.u); q = o.at(lerp(A0[0], R[1], u), lerp(A0[1], R[2], u)); var v = o.at(R[1], R[2]), w = o.at(A0[0], A0[1]); h = Math.atan2(v[0] - w[0], v[1] - w[1]); if (k === 's' && R[6] < 0) h += Math.PI; p.h += angDiff(h, p.h) * Math.min(1, dt * (k === 's' ? 14 : 10)); p.x = q[0]; p.z = q[1]; p.y = lerp(A0[2], R[3], u);
  if (k === 'c') { p.sp = R[4]; p.arm = A0[2] > .5 && R[3] > .5 && R[3] < 2 ? 1.35 : .35; } else { p.y += 4 * u * (1 - u) * R[5]; p.sp = 0; p.arm = R[6] ? 1.9 : 2.5; if (R[6]) { var e = clamp((u - .08) / .8, 0, 1); e = e * e * (3 - 2 * e); p.vol = e * 6.2832 * R[6]; if (e >= 1) p.vol = 0; } }
  if (u >= 1) { p.o = [R[1], R[2], R[3]]; p.u = 0; p.i = (p.i + 1) % JVR.length; if (k === 's' && d < 25) Snd.tok(clamp(1.2 - d / 25, .1, .9)); if (R[6] && d < 22 && !G.talk) { diEn(p.B, pick(['¡Tachán!', '¡Hop!', '¡Olé yo!']), 1.6); p.B.n = 3; } }
  globoTick(p.B, p, dt, d, 2.15, k === 's' ? null : JVF, 5);
}

// ---------- volante ----------
function volante(c, dt, tec, pal, freno) {
  if (c.vt === undefined) c.vt = 0; var v = Math.abs(A.speed(c)), x;
  if (tec) { if (c.vt * tec < 0) c.vt += tec * 6 * dt; c.vt = clamp(c.vt + tec * lerp(3.1, 2.1, clamp(v / 25, 0, 1)) * dt, -1, 1); } else c.vt -= clamp(c.vt, -5 * dt, 5 * dt);
  x = tec ? (c.vt < 0 ? -1 : 1) * Math.pow(Math.abs(c.vt), 1.2) : c.vt; if (Math.abs(pal) > .02) x = (pal < 0 ? -1 : 1) * Math.pow(Math.min(1, Math.abs(pal)), 1.5);
  // ángulo que aguantan las ruedas a esa velocidad, frente al que pediría A.drive
  var tope = Math.min(.6, Math.atan((freno ? 26 : 18) * c.K.wb * 2 / Math.max(1, v * v))); return clamp(x, -1, 1) * Math.min(1, tope / lerp(.62, .13, clamp(v / 38, 0, 1)));
}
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
  pts.forEach(function (p, i) { var h = W.push(p[0], p[1], 1.2), q = new T.Mesh(g, m); var hx = p[0], hz = p[1]; for (var k = 0; k < 90 && (W.blocked(hx, hz) || W.push(hx, hz, 1).on); k++) { hx = p[0] + Math.cos(k * 2.4) * k * .4; hz = p[1] + Math.sin(k * 2.4) * k * .4; } h = { x: hx, z: hz }; q.position.set(h.x, 1.2 + W.height(h.x, h.z), h.z); q.userData.i = i; q.visible = !G.pages[i]; scene.add(q); pageMesh.push(q); });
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
  { n: 'Se derrite el hielo', say: [['Tía Empar', 'Hay cuatro terrazas sin hielo y un sol de justicia. Tú repartes, yo cobro. Bueno, y te doy algo.'], ['Tía Empar', 'Necesitas un coche. Y prisa: tienes cuatro minutos.']],
    pts: [[97581, 14125], [97778, 14410], [98055, 14645], [97248, 13854]], go: function () { mt = 0; G.timer = 240; this.set(); }, set: function () { var q = this.pts[mt]; goal(road(q[0], q[1]), 6, 'Entrega de hielo ' + (mt + 1) + ' de 4'); },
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
function price(m) { return m.n + (m.p ? ' ' + m.p + ' €' : ''); }
function act(two) {
  if (G.die > 0) return;
  if (two && (!G.actn || !G.actn.t2)) return;
  if (G.talk) return dlgNext(); if (G.state !== 'play') return;
  var a = G.actn; if (!a) return; if (a.k === 'npc') { if (a.p.star) a.p.star(a.p); else charla(a.p); } else if (a.k === 'emp') { if (G.done >= MIS.length) return talk([['Tía Empar', Object.keys(G.pages).length < pageMesh.length ? 'Aún faltan páginas de la libreta, xiquet. Mira en los locales y en las esquinas del pueblo.' : 'La receta está completa. ¿Quieres que te diga el secreto? Menos agua.']]); var m = MIS[G.done]; talk(m.say, function () { mis = m; toast(m.n, 'Encargo ' + (G.done + 1) + ' de ' + MIS.length, 3); m.go(); }); }
  else if (a.k === 'carta') { var it = a.m[two ? 1 : 0]; if (G.cash < it.p) return toast('No te llega', 'Cuesta ' + it.p + ' €', 2); if (it.h && G.energy >= 99) return toast('Tienes la salud al máximo', 'Guarda el hambre para luego', 2.2); if (it.kill) return poison(); G.cash -= it.p; save(); if (it.sober) { G.beers = 0; if (G.drunk > 0) G.drunk = .01; else toast(it.n, 'Cuenta de copas a cero', 2.4); Snd.ding(); return; } if (it.hurt) { G.energy = Math.max(0, G.energy - it.hurt); beer(it.n); if (!(G.drunk > 0)) toast(it.n, '−' + it.hurt + ' de salud. Llevas ' + G.beers + ' de ' + LIMIT, 2.6); } else if (it.h) { G.energy = Math.min(100, G.energy + it.h); Snd.ding(); toast(it.n, '+' + it.h + ' de salud', 2.4); } else { if (it.beer > 1 && (G.beers || 0) < LIMIT) G.beers = (G.beers || 0) + 1; beer(it.n); } }
  else if (a.k === 'shop') { if (G.cash < a.p) return toast('No te llega', 'Cuesta ' + a.p + ' €', 2); G.cash -= a.p; G.energy = 100; Snd.ding(); if (a.g) { G.sugar = 40; toast('Helado de turrón', 'Corres más rápido durante un rato', 3); } else toast('Arròs del senyoret', 'Energía al máximo', 3); save(); }
}
// Alhambras y Mahous suman en la misma cuenta: a partir de la sexta, un minuto de controles locos
var DRUNK = 60, LIMIT = 5;
function beer(n) { G.beers = (G.beers || 0) + 1; G.sip = .9; Snd.door(); if (G.beers > LIMIT) { G.beers = 0; G.drunk = DRUNK; toast('Una más de la cuenta', 'Los controles van a su aire durante un minuto', 4); Snd.lose(); } else toast(n, 'Llevas ' + G.beers + (G.beers === LIMIT ? '. Con la próxima se te va a ir la mano' : ' de ' + LIMIT), 2.4); }
// devuelve la entrada [x, y] deformada
function woozy(x, y) { var t = G.t, a = Math.sin(t * 1.25) * 1.5 + Math.sin(t * .53 + 1) * 1.7, k = Math.min(1, G.drunk / 4), c = Math.cos(a * k), s = Math.sin(a * k); return [clamp(x * c - y * s + Math.sin(t * 2.1) * .28 * k, -1, 1), clamp(x * s + y * c + Math.cos(t * 1.7) * .2 * k, -1, 1)]; }
function poison() { G.die = 2.6; G.drunk = 0; G.beers = 0; $('drk').className = ''; P.fall = .15; P.ft = 6; P.kx = P.kz = 0; Snd.lose(); toast('Has muerto', 'La botella especial no era para beber', 3); }
function drunkTick(dt) { if (G.die > 0 && (G.die -= dt) <= 0) G.energy = 0; A.club(dt, P.x, P.z, G.q === 'baja' || G.weak); var cq = W.arena.at(2, -10), cd = Math.hypot(cq[0] - P.x, cq[1] - P.z); Snd.cl = clamp(1 - cd / 48, 0, 1) * .34; if (W.neon) W.neon.color.setScalar(.86 + .14 * Math.sin(G.t * 6)); if (cd < 34 && !G.saw) { G.saw = true; toast('Zona Arena', 'Ambiente LGTBIQ+ y música en la primera planta', 3.4); } else if (cd > 90) G.saw = false; if (G.sip > 0) { G.sip -= dt; P.arm = G.sip > 0 ? 2.1 : 0; } if (!(G.drunk > 0)) return; G.drunk -= dt; var s = Math.max(0, Math.ceil(G.drunk)); $('drk').className = 'on'; $('drk').textContent = 'Contentillo · ' + s + ' s'; if (G.drunk <= 0) { G.drunk = 0; $('drk').className = ''; toast('Ya se te ha pasado', 'Bebe agua', 2.6); } }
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
  A.cars.slice().forEach(function (c) { var d = Math.hypot(c.x - x, c.z - z); if (c === A.pcar || c.keep && d < 500 || c.mode === 'rival' || c.mode === 'patrol') return; if (c.mode === 'traffic') { if (d > 230 || c.jams > 2 && d > 45 || c.hp <= 0 && d > 80) return A.delCar(c); tr++; } else if (c.mode === 'idle') { if (d > 125) { delete parked[c.pid]; return A.delCar(c); } pk++; } else if (d > 170) A.delCar(c); });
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
  for (var s = .8; s <= D; s += .45) { var x = m.x + dx * s, z = m.z + dz * s, b = W.camHit(x, z, ty + dy * s, c ? 0 : P.y); if (b) { ok = Math.max(.6, s - .6); break; } }
  cdist += (ok - cdist) * Math.min(1, dt * (ok < cdist ? 16 : 3)); var cx = m.x + dx * cdist, cz = m.z + dz * cdist, cy = Math.max(ty + dy * cdist + (c ? .5 : .15), Math.max(W.height(cx, cz), W.SEA) + .45);
  P.ghost = !c && cdist < 1.5; shake *= 1 - 5 * dt; cam.position.set(cx + (Math.random() - .5) * shake, cy + (Math.random() - .5) * shake, cz); ct.set(m.x, ty, m.z); cam.lookAt(ct); if (G.drunk > 0) { var dk = Math.min(1, G.drunk / 4); cam.rotateZ(Math.sin(G.t * 1.1) * .17 * dk); cam.rotateY(Math.sin(G.t * .8 + 2) * .09 * dk); } var f = (G.port ? 72 : 60) + v * .28; if (Math.abs(cam.fov - f) > .3) { cam.fov += (f - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); }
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
  var ca = Math.cos(G.yaw), sa = Math.sin(G.yaw); g.setTransform(1, 0, 0, 1, 0, 0); W.locs.filter(function (l) { return l.m && Math.hypot(l.x - x, l.z - z) < 78; }).map(function (l) { return [l.x, l.z, '#b5402b', { C: 'C', T: 'T', M: 'M', D: 'D', L: 'L', S: 'S', N: 'N' }[l.n.replace('Chiringuito ', '')[0]] || (l.n === 'El Portal' ? 'P' : 'B')]; }).concat(RK.m.filter(function (m) { return Math.hypot(m.position.x - x, m.position.z - z) < 60; }).map(function (m) { return [m.position.x, m.position.z, '#2f7d45', 'R']; }), STARS.filter(function (p) { return Math.hypot(p.x - x, p.z - z) < 78; }).map(function (p) { return [p.x, p.z, '#d99a00', '★']; }), blips()).forEach(function (b) { var dx = (b[0] - x) * k, dz = (b[1] - z) * k, X = dx * ca - dz * sa, Y = dx * sa + dz * ca, cx = s / 2, cy = s * .6, r = Math.hypot(X, Y + s * .1), R = s * .43; X += cx; Y += cy; if (r > R) { X = cx + (X - cx) * R / r; Y = s / 2 + (Y - s / 2) * R / r; } g.fillStyle = '#fff'; g.beginPath(); g.arc(X, Y, s * .052, 0, 7); g.fill(); g.fillStyle = b[2]; g.beginPath(); g.arc(X, Y, s * .04, 0, 7); g.fill(); if (b[3]) { g.fillStyle = '#fff'; g.font = '700 ' + s * .06 + 'px Rubik,sans-serif'; g.textAlign = 'center'; g.fillText(b[3], X, Y + s * .022); } });
  g.translate(s / 2, s * .6); g.rotate(G.yaw - h + Math.PI); g.scale(1, 1); g.fillStyle = '#fff'; g.strokeStyle = '#123a5c'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -s * .06); g.lineTo(s * .042, s * .045); g.lineTo(0, s * .024); g.lineTo(-s * .042, s * .045); g.closePath(); g.stroke(); g.fill();
}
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
  S.tick = function (dt) { if (!c || c.state !== 'running') return; var t = c.currentTime, car = A.pcar, v = car ? Math.abs(A.speed(car)) : 0, gear = Math.floor(v / 9.5), rv = car ? 42 + (v - gear * 9.5) * 7.5 + gear * 11 + (thrIn ? 14 : 0) : 40; eng.frequency.setTargetAtTime(rv, t, .06); S.e2.frequency.setTargetAtTime(rv * .503, t, .06); ef.frequency.setTargetAtTime(260 + v * 26 + (thrIn ? 300 : 0), t, .08); eg.gain.setTargetAtTime(car && car.hp > 0 ? .05 + (thrIn ? .035 : 0) : 0, t, .1); var m = car || P, d = Math.max(0, W.coastX(m.z) - m.x); sg.gain.setTargetAtTime(clamp(1 - d / 230, 0, 1) * (.09 + .05 * Math.sin(G.t * .7)), t, .3); sir.frequency.setTargetAtTime(700 + 260 * Math.sin(G.t * 4.2), t, .03); sirg.gain.setTargetAtTime(S.sn ? .022 : 0, t, .2); var cl = car ? 0 : S.cl || 0; mus.gain.setTargetAtTime(car && st ? .5 : cl, t, .25);
    var q = car ? ST[st] : ST[2]; if (car ? st : cl > .01) while (nt < t + .25) { if (nt < t - .5) nt = t + .05; var e = 60 / q.b / 2, bar = Math.floor(step / 8) % 4, ch = q.ch[bar], i = step % 8, hz = function (n) { return 440 * Math.pow(2, (n + q.r - 69) / 12); }; if (q.k[i]) { tone(120, nt, .16, .34, 'sine', mus, 42); } if (i % 4 === 2) burst(nt, .13, .13, 1900, .8, 'bandpass', mus); burst(nt, .035, .035, 7000, 1, 'highpass', mus); if (i % 2 === 0 || q.b > 110) tone(hz(ch[0] - 12), nt, e * .9, .2, 'triangle', mus); if (i === 0 || i === 3 || i === 6) ch.forEach(function (n) { tone(hz(n + 12), nt, e * 2.2, .032, q.w, mus); }); var r = Math.sin(step * 12.9 + st * 7) * 43758; r -= Math.floor(r); if (r > .48) tone(hz(ch[Math.floor(r * 40) % 4] + 24), nt, e * 1.6, .06, 'sine', mus); nt += e * (i % 2 ? .92 : 1.08); step++; } };
  S.next = function () { st = (st + 1) % ST.length; toast(ST[st].n, st ? 'Radio del coche' : '', 1.6); }; S.siren = function (o) { S.sn = o; };
  S.tok = safe(function (v) { tone(190 + Math.random() * 90, c.currentTime, .05, .22 * v, 'triangle'); }); S.puaj = safe(function (v) { for (var i = 0; i < 7; i++) tone(95 + Math.random() * 70 - i * 6, c.currentTime + i * .13, .16, .16 * v, 'sawtooth'); }); S.horn = safe(function () { tone(392, c.currentTime, .4, .11, 'square'); tone(494, c.currentTime, .4, .1, 'square'); }); S.honk = safe(function (d) { tone(349, c.currentTime, .28, .07 / (1 + d * .08), 'square'); }); S.ding = safe(function () { tone(784, c.currentTime, .18, .16); tone(1175, c.currentTime + .09, .3, .16); }); S.beep = safe(function (f) { tone(f, c.currentTime, .22, .2, 'square'); }); S.win = safe(function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, c.currentTime + i * .13, .42, .16, 'triangle'); }); }); S.lose = safe(function () { [392, 330, 262].forEach(function (f, i) { tone(f, c.currentTime + i * .2, .4, .15, 'triangle'); }); }); S.door = safe(function () { burst(c.currentTime, .12, .4, 420); }); S.crash = safe(function (v) { burst(c.currentTime, .32, Math.min(.65, v * .05), 1500); tone(90, c.currentTime, .2, .3, 'sine', out, 40); }); S.skid = safe(function () { burst(c.currentTime, .12, .05, 2400, 5, 'bandpass'); }); S.boom = safe(function () { burst(c.currentTime + .12, .9, .55, 240); burst(c.currentTime + .4, .6, .05, 5000, 1, 'highpass'); });
  return S;
})();
var thrIn = false;

// ---------- bucle ----------
var fpsN = 0, fpsT = 0, slow = 0;
var EV = { crash: function (a, b, v) { var me = A.pcar, d = Math.min(Math.hypot(a.x - cam.position.x, a.z - cam.position.z)); if (d < 45) Snd.crash(v * 3 / (1 + d * .1)); [a, b].forEach(function (c) { if (c.mode === 'traffic') c.stun = 1.2 + Math.random(); if (c.mode === 'idle') c.mode = 'left'; }); if (a === me || b === me) { var o = a === me ? b : a; shake = Math.min(.45, v * .05); if (mis === MIS[3] && mis.c === o) mis.hit(); if (o.mode === 'patrol') raise(Math.max(1, G.alert)); else if (v > 9 && o.mode === 'traffic') { G.heat = (G.heat || 0) + 1; if (G.heat > 2) { raise(1); G.heat = 0; } } } }, bump: function (c, p, v) { if (c === A.pcar) { G.heat = (G.heat || 0) + 1.5; Snd.crash(6); if (G.heat >= 2) { raise(Math.min(3, G.alert + 1)); G.heat = 0; } } } };
function loop(now) { requestAnimationFrame(loop); var dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (G.pause) { if (FO.on) fotoFrame(); return; } tick(dt); if (!window.__nodraw) renderer.render(scene, cam); perf(dt); }
function perf(dt) { if (G.q !== 'auto' || G.state !== 'play') return; fpsN++; fpsT += dt; if (fpsT > 3) { var f = fpsN / fpsT; fpsN = fpsT = 0; if (f < 34) slow++; else slow = Math.max(0, slow - 1); if (slow === 2 && (G.auto || 1.5) > 1) { G.auto = 1; size(); slow = 0; } else if (slow === 2 && !G.weak) { G.weak = true; quality(); slow = 0; } } }
function tick(dt) {
  G.t += dt; G.hour = (G.hour + dt / 60) % 24; var c = A.pcar, m = c || P;
  if (G.state === 'menu') { var a = G.t * .05 + 2.35; W.setTime(19.1, { x: 20, z: 0 }, G.t); cam.position.set(70 + Math.cos(a) * 120, 24, 10 + Math.sin(a) * 120); cam.lookAt(-10, 12, -10); W.update(20, 0, 900); populate(26, 10, dt); foes = A.cars.concat(A.peds); A.cars.forEach(function (q) { if (q.mode === 'traffic') A.traffic(q, dt, foes); }); A.peds.forEach(function (p) { if (p !== P && p !== EMP) A.pedAI(p, dt, A.cars); }); A.draw(dt, cam.position, W.night, G.t); return; }
  if (c) { var steer = volante(c, dt, (K.a || K.arrowleft ? 1 : 0) - (K.d || K.arrowright ? 1 : 0), -joy.x, K[' '] || btn.hand), thr = (K.w || K.arrowup || btn.gas ? 1 : 0) - (K.s || K.arrowdown || btn.brk ? 1 : 0), hand = K[' '] || btn.hand; if (G.drunk > 0) { var wz = woozy(-steer, thr); steer = clamp(-wz[0] * 1.2, -1, 1); thr = clamp(wz[1], -1, 1); } if (G.talk) { thr = 0; hand = true; } thrIn = thr > 0;
    // coche encajado: tras unos segundos acelerando sin moverse, vuelve a la calle
    if (thr && !G.talk && !(G.cd > 0) && Math.abs(A.speed(c)) < 1.2 && c.hp > 0) { G.stk = (G.stk || 0) + dt; if (G.stk > 3) { G.stk = 0; var rw = W.nearWay(c.x, c.z, true); if (rw) { var hh = Math.atan2(rw.dx, rw.dz); if (Math.cos(hh - c.h) < 0 && !rw.w.o) hh += Math.PI; c.x = rw.x; c.z = rw.z; c.h = hh; c.vx = c.vz = c.spin = 0; toast('De vuelta a la calle', 'El coche se había quedado encajado', 2.2); } } } else G.stk = 0; c.brk = thr < 0 || hand; A.drive(c, dt, thr, clamp(steer, -1, 1), hand); P.x = c.x; P.z = c.z; P.y = c.y; if (c.slip > 3.5 && Math.random() < .3) Snd.skid(); if (W.height(c.x, c.z) < -1.7) { toast('El coche se ha ahogado', 'La sal no perdona', 3); c.hp = 0; c.vx = c.vz = 0; P.hide = false; c.mode = 'left'; c.onHit = null; A.pcar = null; document.body.classList.remove('drv'); } if (c.hp < 35 && Math.random() < dt * 14) { if (!FX) fxInit(); spark(c.x + Math.sin(c.h) * 1.5, c.y + 1, c.z + Math.cos(c.h) * 1.5, (Math.random() - .5), 1.8, (Math.random() - .5), c.hp <= 0 ? warm : white2, .9, -1); } }
  else walk(dt);
  m = A.pcar || P; var x = m.x, z = m.z; populate(x, z, dt); foes = A.cars.concat(A.peds.filter(function (p) { return p !== P || !A.pcar; }));
  A.cars.forEach(function (q) { if (q === A.pcar) return; if (q.mode === 'traffic') { A.traffic(q, dt, foes); if (q.honk) { q.honk = false; var d = Math.hypot(q.x - x, q.z - z); if (d < 40) Snd.honk(d); } } else if (q.mode === 'left' || q.mode === 'idle') { if (Math.abs(q.vx) + Math.abs(q.vz) + Math.abs(q.spin) > .05) A.drive(q, dt, 0, 0, true); else q.v = 0; } });
  A.peds.forEach(function (p) { if (p !== P && p !== EMP && !(p.keep && p.hide)) A.pedAI(p, dt, A.cars); });
  EMP.h += angDiff(Math.atan2(x - EMP.x, z - EMP.z), EMP.h) * Math.min(1, dt * 3); EMP.arm = mis ? 0 : Math.max(0, 1.6 + Math.sin(G.t * 5) * .35) * (Math.hypot(x - EMP.x, z - EMP.z) > 6 ? 1 : 0);
  A.collide(EV); patrols(dt, x, z); if (mis && !G.talk) mis.up(dt); taxi(dt, x, z); pagesTick(x, z); rkTick(dt, x, z); fotoTick(dt, x, z); futTick(dt); nobarTick(dt); h24Tick(dt); if (W.barca) { var bd = Math.hypot(W.barca.x - x, W.barca.z - z); if (bd < 90) W.barca.tick(G.t, W.night); if (bd < 13 && !G.barca && !G.talk && !(tt > 0)) { G.barca = true; toast('Plaça de la Barca', 'La fuente de trencadís', 3); } else if (bd > 60) G.barca = false; } drunkTick(dt); G.heat = Math.max(0, (G.heat || 0) - dt * .06); G.sugar = Math.max(0, (G.sugar || 0) - dt);
  if (G.energy <= 0) { G.energy = 1; fade(function () { if (!salvaRescata()) { var q = ll(97470, 14460); respawn(q[0], q[1]); G.cash = Math.max(0, G.cash - 20); toast('Te has despertado en el consultorio', 'La cura son 20 €', 4); } if (mis) failM('Necesitabas un descanso'); }); }
  // acciones de contexto
  gente(dt, x, z); if (FB.ba) FB.L[0].arm = FB.ba; G.actn = null; if (!A.pcar && !G.talk) { var sn0 = starNear(x, z); if (sn0) G.actn = { k: 'npc', t: 'Hablar', p: sn0 }; else if (!mis && !(G.tx && G.tx.on) && Math.hypot(EMP.x - x, EMP.z - z) < 3.6) G.actn = { k: 'emp', t: 'Hablar' }; else W.locs.forEach(function (l) { if (l.m) { if ((l.up ? P.y > 3 : P.y < 3) && (l.t || []).some(function (q) { return Math.hypot(q[0] - x, q[1] - z) < 5; })) G.actn = { k: 'carta', t: price(l.m[0]), t2: price(l.m[1]), m: l.m }; return; } if ((l.k === 'gel' || l.k === 'rest') && (Math.hypot(l.x - x, l.z - z) < 13 || (l.t || []).some(function (q) { return Math.hypot(q[0] - x, q[1] - z) < 3; }))) G.actn = { k: 'shop', t: l.k === 'gel' ? 'Helado 3 €' : 'Comer 12 €', p: l.k === 'gel' ? 3 : 12, g: l.k === 'gel' }; }); }
  if (!G.actn && !A.pcar && !G.talk && P.fall <= 0 && !(G.die > 0)) { var np = near(x, z); if (np) G.actn = { k: 'npc', t: 'Hablar', p: np }; else if (CH && !(CH.sue > 0) && Math.hypot(CH.x - x, CH.z - z) < 2.8 && Math.abs(CH.y - P.y) < 1) G.actn = { k: 'npc', t: 'Hablar', p: CH }; }
  var mk = G.goal && G.goal.r ? G.goal : !mis && !(G.tx && G.tx.on) ? G.tx && A.pcar ? G.tx.p : Math.hypot(EMP.x - x, EMP.z - z) > 4 ? EMP : null : null; MARK.visible = !!mk; if (mk) { MARK.position.set(mk.x, W.height(mk.x, mk.z) + 4.4, mk.z); var q = mk === EMP || G.tx && mk === G.tx.p ? .45 : clamp(mk.r / 5, .7, 2.6); MARK.scale.set(q, 1, q); MARK.rotation.y = G.t; MARK.material.opacity = .55 + .2 * Math.sin(G.t * 4); }
  camera(dt); W.setTime(G.hour, m, G.t); W.update(x, z, G.far); fx(dt); A.draw(dt, cam.position, W.night, G.t); if (!G.pause) { gpsTick(dt); hud(dt, x, z); Snd.tick(dt); }
}
var ht = 0, sn = '';
function hud(dt, x, z) {
  if (tt > 0 && (tt -= dt) <= 0) $('toast').className = ''; if (G.timer !== null && G.timer !== undefined) { G.timer -= G.talk ? 0 : dt; var s = Math.max(0, Math.ceil(G.timer)); $('tim').textContent = Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + s % 60; $('tim').className = 'on' + (s < 15 ? ' hot' : ''); }
  if (--mt2 < 0) { mt2 = 1; minimap(x, z, A.pcar ? A.pcar.h : P.h); } ht -= dt; if (ht > 0) return; ht = .14;
  var w = W.nearWay(x, z), g = W.ground(x, z), n = w && w.d < 24 && w.w.n ? w.w.n : g === 3 || g === 4 ? 'Platja de Daimús' : g === 2 ? 'Horta de Daimús' : w && w.w.rb ? 'Rotonda' : sn || 'Daimús'; if (n !== sn) { sn = n; $('street').textContent = n; }
  $('cash').textContent = Math.round(G.cash) + ' €'; $('clk').textContent = clock(); $('en').style.width = clamp(A.pcar ? A.pcar.hp : G.energy, 0, 100) + '%'; $('en').parentNode.className = A.pcar ? 'car' : ''; if (A.pcar) $('kmh').textContent = Math.round(Math.abs(A.speed(A.pcar)) * 3.6);
  tapaTick(dt); var nc = !A.pcar && nearCar(); $('bcar').style.display = nc ? '' : 'none'; $('bact').style.display = G.actn ? '' : 'none'; if (G.actn) $('bact').textContent = G.actn.t; $('bact2').style.display = G.actn && G.actn.t2 ? '' : 'none'; if (G.actn && G.actn.t2) $('bact2').textContent = G.actn.t2; $('tip').textContent = touch ? '' : G.actn ? 'E · ' + G.actn.t + (G.actn.t2 ? '     Q · ' + G.actn.t2 : '') : nc ? 'F · Subir al coche' : '';
}
boot();
