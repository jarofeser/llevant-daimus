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
  var N = 'Charly'; G.who = p; CHB.s = 0; function fin() { G.who = null; CHB.n = 1.5; } function dice(t) { return function () { talk([[N, t]], fin); }; }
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
