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
