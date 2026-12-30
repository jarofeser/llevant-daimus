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
