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
