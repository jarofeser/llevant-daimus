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
