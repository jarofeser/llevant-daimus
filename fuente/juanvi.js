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
