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
