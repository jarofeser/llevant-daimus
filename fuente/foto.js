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
