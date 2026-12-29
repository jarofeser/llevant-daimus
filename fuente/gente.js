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
function starNear(x, z) { for (var i = 0; i < STARS.length; i++) { var p = STARS[i]; if (!(p.sw > 0) && Math.hypot(p.x - x, p.z - z) < 2.8 && Math.abs(p.y - P.y) < 1) return p; } return null; }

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
  var s = mk({ x: l.t[1][0] - ux * 3.7 + uz * 1.2, z: l.t[1][1] - uz * 3.7 - ux * 1.2, h: Math.atan2(ux, uz), sc: 1.04, cSh: lin('#17363d'), cPa: lin('#cbb489'), cSk: lin('#d39a72'), cHa: pe }, mike, 'Mike el silencioso'); s.acc = [['barba', pe], ['camiseta']]; s.mike = true;
}
var BUFA_AT = [-207.9, -226.4];
function gente(dt, x, z) {
  if (G.talk && G.who) G.who.hold = .4; else if (!G.talk) G.who = null;
  STARS.forEach(function (p) {
    var dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz), to = Math.atan2(dx, dz); p.spr.position.set(p.x, p.y + 2.45 + Math.sin(G.t * 2.4) * .07, p.z); p.spr.visible = Math.hypot(x - p.x, z - p.z) < 130;
    if (p.mike) mikeTick(p, dt, d, to);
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
