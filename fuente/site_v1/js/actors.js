// Llevant · coches, gente, tráfico y patrullas
'use strict';
var A = { cars: [], peds: [], player: null };
var TYPES = {
  utilitario: { n: 'Taronjeta', L: 3.9, w: 1.72, h: 1.46, max: 36, acc: 8, grip: 7.5, wb: 1.22, wr: .31 },
  berlina: { n: 'Safor GT', L: 4.5, w: 1.82, h: 1.4, max: 47, acc: 11, grip: 8.5, wb: 1.4, wr: .33 },
  descapotable: { n: 'Garbí Cabrio', L: 4.2, w: 1.84, h: 1.2, max: 52, acc: 13, grip: 9, wb: 1.3, wr: .34 },
  furgo: { n: 'Marjal 900', L: 4.7, w: 1.9, h: 2.05, max: 32, acc: 6.5, grip: 6.5, wb: 1.45, wr: .34 },
  buggy: { n: 'Duna', L: 3.4, w: 1.86, h: 1.5, max: 38, acc: 12, grip: 7, wb: 1.1, wr: .42, off: true },
  patrulla: { n: 'Patrulla', L: 4.5, w: 1.82, h: 1.46, max: 45, acc: 11.5, grip: 8.5, wb: 1.4, wr: .33 }
};
var PAINT = ['#f4f1ea', '#d9dde0', '#2c3138', '#b8342b', '#1f5f99', '#e58a1c', '#3e7d6a', '#7f8a93', '#e8c547', '#6b2d3c'];
var carGeo = {};

function carGeometry(type, paint) {
  var key = type + paint; if (carGeo[key]) return carGeo[key];
  var K = TYPES[type], B = new Buf(), P = lin(paint), dk = lin('#1a1d21'), gl = lin('#20303b'), tr = lin('#33373c'), red = lin('#c01f1a'), wh = lin('#fff8e2'), m = new T.Matrix4(), hl = K.L / 2, w = K.w, r = K.wr + .06, f = K.wb, fl = .3;
  // carrocería: perfil lateral con pasos de rueda, extruido con bisel
  function extr(pts, width, bev, col, y) {
    var s = new T.Shape(); pts.forEach(function (p, i) { if (p.length === 2) s[i ? 'lineTo' : 'moveTo'](p[0], p[1]); else if (p.length === 4) s.quadraticCurveTo(p[0], p[1], p[2], p[3]); else s.absarc(p[0], p[1], p[2], p[3], p[4], true); });
    var g = new T.ExtrudeGeometry(s, { depth: width - bev * 2, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 2, curveSegments: 7 });
    m.makeRotationY(-Math.PI / 2); m.setPosition(width / 2 - bev, y || 0, 0); B.add(g, m, col);
  }
  var belt = type === 'furgo' ? 1.05 : type === 'buggy' ? .82 : .86, hood = type === 'furgo' ? 1.0 : belt - .1, wy = K.wr;
  extr([[-hl + .08, fl], [-f - r, fl], [-f, wy, r, Math.PI, 0], [f - r, fl], [f, wy, r, Math.PI, 0], [hl - .06, fl], [hl + .02, .5, hl - .05, hood - .16], [hl - .1, hood, hl - .5, hood + .02], [hl * .42, belt], [-hl + .35, belt + .03], [-hl, belt, -hl + .02, .62]], w, .09, P);
  // bajos, paragolpes, faros
  m.identity();
  function bx(x, y, z, sx, sy, sz, c) { B.box(x, y, z, sz, sy, sx, 0, 1, c); }
  bx(0, .2, 0, w - .3, .25, K.L - .5, dk); bx(0, .3, hl - .02, w - .2, .17, .12, tr); bx(0, .3, -hl + .02, w - .2, .17, .12, tr);
  bx(0, .44, hl + .0, .5, .13, .06, wh); bx(0, .5, -hl - .0, .5, .13, .06, wh);
  [1, -1].forEach(function (s) { bx(s * (w / 2 - .27), hood - .25, hl - .06, .36, .15, .1, wh); bx(s * (w / 2 - .22), belt - .22, -hl + .05, .26, .18, .1, red); bx(s * (w / 2 + .06), belt + .04, hl * .3, .16, .12, .1, dk); bx(s * (w / 2 - .0), belt - .16, -.1, .02, .035, .2, tr); });
  bx(0, hood - .28, hl - .04, w * .42, .12, .08, dk);
  if (type === 'furgo') {
    extr([[-hl + .04, belt - .02], [hl * .52, belt - .02], [hl * .3, K.h - .08], [hl * .24, K.h, hl * .1, K.h], [-hl + .2, K.h], [-hl + .06, K.h, -hl + .05, K.h - .12]], w - .06, .07, P);
    extr([[hl * .06, belt + .08], [hl * .5, belt + .08], [hl * .3, K.h - .2], [hl * .06, K.h - .2]], w - .02, 0, gl); bx(0, belt + .1, -hl + .05, w - .4, .6, .06, gl);
    bx(0, belt + .1, hl * .435, w - .24, .7, .1, gl);
  } else if (type === 'descapotable') {
    bx(0, belt - .05, -.25, w - .3, .06, 1.7, dk); [1, -1].forEach(function (s) { bx(s * .4, belt - .05, -.05, .5, .18, .5, lin('#8f4a2c')); bx(s * .4, belt - .05, -.42, .5, .44, .16, lin('#8f4a2c')); });
    extr([[.55, belt], [.78, belt], [.36, K.h + .08], [.31, K.h + .08]], w - .22, 0, gl); bx(0, belt + .02, -.95, w - .3, .09, .7, P);
  } else if (type === 'buggy') {
    bx(0, belt - .06, -.3, w - .5, .1, 1.5, dk); var tb = lin('#30343a'); [1, -1].forEach(function (s) { bx(s * (w / 2 - .22), belt, .45, .07, K.h - belt, .07, tb); bx(s * (w / 2 - .22), belt, -.85, .07, K.h - belt, .07, tb); bx(s * (w / 2 - .22), K.h, -.2, .07, .07, 1.37, tb); bx(s * .36, belt, -.5, .48, .55, .14, lin('#2b2b2b')); }); bx(0, K.h, .45, w - .44, .07, .07, tb); bx(0, K.h, -.85, w - .44, .07, .07, tb); bx(0, K.h + .06, -.2, w - .5, .05, 1.2, P); bx(0, belt, hl * .3, w * .5, .16, .5, P);
  } else {
    var hb = type === 'utilitario', back = hb ? -hl + .12 : -hl + .55, rb = hb ? -hl + .5 : -hl + 1.25, fr = hl * .42, rf = fr - .72;
    extr([[back, belt - .02], [fr, belt - .02], [rf + .06, K.h - .05], [rf - .1, K.h, rf - .35, K.h], [rb + .25, K.h], [rb, K.h, rb - .06, K.h - .08]], w - .2, .1, gl);
    extr([[rb - .03, K.h - .1], [rf + .06, K.h - .1], [rf - .1, K.h + .03, rf - .35, K.h + .03], [rb + .25, K.h + .03], [rb, K.h + .03, rb - .03, K.h - .1]], w - .28, .05, P);
    [1, -1].forEach(function (s) { extr([[-.18, belt], [-.06, belt], [-.1, K.h - .06], [-.2, K.h - .06]], w - .15, 0, P); });
  }
  if (type === 'patrulla') { var bl = lin('#1d4f9f'); [1, -1].forEach(function (s) { bx(s * (w / 2 + .005), .56, 0, .02, .2, K.L - .9, bl); }); bx(0, K.h + .03, -.25, 1.15, .06, .3, dk); }
  var g = B.geo(); g.computeBoundingSphere(); return carGeo[key] = g;
}
A.init = function (scene) {
  A.scene = scene; A.carMat = new T.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x555555 });
  // ruedas: una sola malla instanciada para todos los coches
  var B = new Buf(), m = new T.Matrix4().makeRotationZ(Math.PI / 2); B.add(new T.CylinderGeometry(1, 1, .72, 18), m, lin('#17181a')); B.add(new T.CylinderGeometry(.6, .6, .76, 10), m, lin('#b9c0c5')); B.add(new T.BoxGeometry(.8, 1.05, .18), new T.Matrix4(), lin('#7a8288')); B.add(new T.BoxGeometry(.8, .18, 1.05), new T.Matrix4(), lin('#7a8288'));
  A.wheels = new T.InstancedMesh(B.geo(), new T.MeshLambertMaterial({ vertexColors: true }), 200); A.wheels.frustumCulled = false; A.wheels.castShadow = true; scene.add(A.wheels);
  // sombra de contacto y luces
  var sg = new T.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2); var st = new T.CanvasTexture(canvas(64, 64, function (g) { var q = g.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(.55, 'rgba(0,0,0,.4)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }));
  A.blobs = new T.InstancedMesh(sg, new T.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 140); A.blobs.frustumCulled = false; A.blobs.renderOrder = 1; scene.add(A.blobs);
  var hg = new T.PlaneGeometry(1, 1); hg.rotateX(-Math.PI / 2); A.beams = new T.InstancedMesh(hg, new T.MeshBasicMaterial({ map: tex(canvas(64, 128, function (g) { for (var y = 0; y < 128; y++) { var k = y / 128, a = Math.pow(1 - k, 1.2) * Math.min(1, k * 9), hw = 9 + k * 22, q = g.createLinearGradient(32 - hw, 0, 32 + hw, 0); q.addColorStop(0, 'rgba(255,240,200,0)'); q.addColorStop(.5, 'rgba(255,240,200,' + a + ')'); q.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = q; g.fillRect(0, 127 - y, 64, 1); } })), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .8 }), 60); A.beams.frustumCulled = false; A.beams.renderOrder = 3; scene.add(A.beams);
  var gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(new Float32Array(240 * 3), 3)); gg.setAttribute('color', new T.BufferAttribute(new Float32Array(240 * 3), 3)); A.glows = new T.Points(gg, new T.PointsMaterial({ size: 1.5, map: tex(glow('255,255,255')), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); A.glows.frustumCulled = false; scene.add(A.glows);
  initPeds(scene);
};

// ---------- gente: una sola malla instanciada, animada en el sombreador ----------
var PN = 46, pedData = [];
function initPeds(scene) {
  var pos = [], nor = [], part = [], mat = [], idx = [], m = new T.Matrix4();
  function add(g, x, y, z, pt, mt, sx, sy, sz) { m.makeScale(sx || 1, sy || 1, sz || 1); m.setPosition(x, y, z); var P = g.attributes.position, N = g.attributes.normal, b = pos.length / 3, v = new T.Vector3(), i, nm = new T.Matrix3().getNormalMatrix(m); for (i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); part.push(pt); mat.push(mt); } for (i = 0; i < g.index.count; i++) idx.push(b + g.index.getX(i)); }
  var sph = new T.SphereGeometry(1, 10, 8), leg = new T.CylinderGeometry(.085, .06, .78, 7), arm = new T.CylinderGeometry(.052, .042, .58, 6), tor = new T.CylinderGeometry(.205, .155, .52, 10), neck = new T.CylinderGeometry(.055, .06, .12, 7);
  add(sph, 0, 1.6, .01, 0, 0, .112, .142, .125); add(sph, 0, 1.655, -.022, 0, 3, .124, .118, .134); add(sph, 0, 1.59, .13, 0, 0, .02, .025, .025); add(neck, 0, 1.44, 0, 0, 0);
  add(tor, 0, 1.17, 0, 0, 1, 1, 1, .64); add(sph, 0, 1.4, 0, 0, 1, .2, .06, .115); add(sph, 0, .9, 0, 0, 2, .165, .12, .125);
  [-1, 1].forEach(function (s, i) { add(leg, s * .088, .5, 0, 1 + i, 2); add(sph, s * .088, .07, .045, 1 + i, 4, .055, .06, .13); add(sph, s * .225, 1.36, 0, 3 + i, 1, .068, .075, .07); add(arm, s * .245, 1.07, 0, 3 + i, 0); add(arm, s * .24, 1.25, 0, 3 + i, 1, 1.35, .38, 1.35); add(sph, s * .247, .76, .01, 3 + i, 0, .042, .06, .045); });
  var g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('part', new T.Float32BufferAttribute(part, 1)); g.setAttribute('mt', new T.Float32BufferAttribute(mat, 1)); g.setIndex(idx);
  ['iA', 'iSh', 'iPa', 'iSk', 'iHa'].forEach(function (n) { g.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(PN * 3), 3)); });
  var mt = new T.MeshLambertMaterial({ color: 0xffffff });
  mt.onBeforeCompile = function (s) {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float part,mt;attribute vec3 iA,iSh,iPa,iSk,iHa;varying vec3 vC;vec3 rx(vec3 p,float a,float y){p.y-=y;float c=cos(a),s=sin(a);p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c);p.y+=y;return p;}')
      .replace('#include <beginnormal_vertex>', 'float an=0.,py=0.;float sw=sin(iA.x)*iA.y;if(part>.5&&part<1.5){an=sw;py=.9;}else if(part>1.5&&part<2.5){an=-sw;py=.9;}else if(part>2.5&&part<3.5){an=-sw*.8-iA.z;py=1.36;}else if(part>3.5){an=sw*.8-iA.z;py=1.36;}vec3 objectNormal=rx(normal,an,0.);')
      .replace('#include <begin_vertex>', 'vec3 transformed=rx(position,an,py);transformed.y+=abs(cos(iA.x))*iA.y*.05;vC=mt<.5?iSk:mt<1.5?iSh:mt<2.5?iPa:mt<3.5?iHa:vec3(.05,.05,.06);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC;').replace('#include <color_fragment>', 'diffuseColor.rgb*=vC;');
  };
  A.pm = new T.InstancedMesh(g, mt, PN); A.pm.frustumCulled = false; A.pm.castShadow = true; scene.add(A.pm);
}
var SK = ['#e8b48f', '#d39a72', '#b87950', '#8a5636', '#f0c3a3'], HA = ['#2b1d16', '#5a3a22', '#1a1614', '#a87a42', '#8f8a86', '#7a2f1c'], SH = ['#e4572e', '#29335c', '#f3a712', '#a8c686', '#fafafa', '#2e8b9a', '#d66ba0', '#4b5d67', '#7ec4cf', '#c9ada7'], PA = ['#2f3e52', '#d8c9a8', '#4a4a4a', '#6b7f99', '#8c5a3c', '#f0ede4', '#1f6f78'];
A.newPed = function (o) { o.ph = Math.random() * 6; o.h = o.h || 0; o.y = o.y || 0; o.sp = 0; o.arm = 0; o.fall = 0; var pk = function (a) { return lin(a[Math.floor(Math.random() * a.length)]); }; o.cSh = o.cSh || pk(SH); o.cPa = o.cPa || pk(PA); o.cSk = o.cSk || pk(SK); o.cHa = o.cHa || pk(HA); o.sc = o.sc || .92 + Math.random() * .13; A.peds.push(o); return o; };
var mm = new T.Matrix4(), qq = new T.Quaternion(), ee = new T.Euler(), vv = new T.Vector3(), ss = new T.Vector3();
function drawPeds(dt) {
  var g = A.pm.geometry, a = g.attributes, n = 0;
  for (var i = 0; i < A.peds.length && n < PN; i++) {
    var p = A.peds[i], st = p.hide && p.seat; if (p.hide && !st) continue; if (st) { p.x = st.x + Math.cos(st.h) * .4 - Math.sin(st.h) * .12; p.z = st.z - Math.sin(st.h) * .4 - Math.cos(st.h) * .12; p.y = st.y - (st.K.off ? .2 : .2); p.h = st.h; p.sp = 0; p.arm = 1.05; }
    p.ph += dt * (2.2 + p.sp * 1.75) * (p.sp > .1 ? 1 : 0); var amp = clamp(p.sp * .22, 0, .95);
    ee.set(p.swim ? 1.25 : -p.fall * 1.5, p.h, 0, 'YXZ'); qq.setFromEuler(ee); mm.compose(vv.set(p.x, p.y + (p.fall ? .14 * p.fall : 0), p.z), qq, ss.set(p.sc, p.sc, p.sc)); A.pm.setMatrixAt(n, mm);
    a.iA.setXYZ(n, p.swim ? performance.now() * .006 : p.ph, p.swim ? .7 : amp, p.arm + (p.swim ? 1.8 : 0)); a.iSh.setXYZ(n, p.cSh.r, p.cSh.g, p.cSh.b); a.iPa.setXYZ(n, p.cPa.r, p.cPa.g, p.cPa.b); a.iSk.setXYZ(n, p.cSk.r, p.cSk.g, p.cSk.b); a.iHa.setXYZ(n, p.cHa.r, p.cHa.g, p.cHa.b);
    p.slot = n++;
  }
  A.pm.count = n; A.pm.instanceMatrix.needsUpdate = true; ['iA', 'iSh', 'iPa', 'iSk', 'iHa'].forEach(function (k) { a[k].needsUpdate = true; });
}

// ---------- coches ----------
A.newCar = function (type, x, z, h, paint) {
  var K = TYPES[type]; paint = paint || (type === 'patrulla' ? '#f4f6f8' : PAINT[Math.floor(Math.random() * PAINT.length)]);
  var c = { type: type, K: K, x: x, z: z, y: 0, h: h, vx: 0, vz: 0, st: 0, spin: 0, roll: 0, pitch: 0, hp: 100, paint: paint, mode: 'idle', wr: 0, thr: 0, brk: 0 };
  c.m = new T.Mesh(carGeometry(type, paint), A.carMat); c.m.castShadow = true; c.m.receiveShadow = false; A.scene.add(c.m); A.cars.push(c); return c;
};
A.delCar = function (c) { A.scene.remove(c.m); var i = A.cars.indexOf(c); if (i >= 0) A.cars.splice(i, 1); c.dead = true; };
A.speed = function (c) { return c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h); };

// física arcade: tracción + deriva lateral
A.drive = function (c, dt, thr, steer, hand) {
  var K = c.K, fx = Math.sin(c.h), fz = Math.cos(c.h), v = c.vx * fx + c.vz * fz, lat = c.vx * fz - c.vz * fx, g = W.ground(c.x, c.z), w = W.nearWay(c.x, c.z), road = w && w.d < w.w.w / 2 + 2, depth = W.height(c.x, c.z);
  var offr = !road && (g === 1 || g === 2 || g === 3) && !K.off, max = K.max * (offr ? .52 : 1) * (c.hp < 25 ? .6 : 1) * (depth < W.SEA - .1 ? .2 : 1), dead = c.hp <= 0; if (dead) thr = 0;
  if (thr > 0) v += (v < 0 ? 20 : K.acc * Math.max(0, 1 - Math.pow(Math.max(0, v) / max, 2))) * thr * dt; else if (thr < 0) v += (v > .5 ? -24 : v > -9 ? -6.5 : 0) * -thr * dt;
  v -= v * (thr ? .05 : .42) * dt; if (offr && Math.abs(v) > max) v -= v * 1.6 * dt; if (depth < W.SEA - .1) v -= v * 2 * dt; if (hand) v -= clamp(v, -14 * dt, 14 * dt); if (dead) v -= v * 1.2 * dt;
  var tgt = steer * lerp(.62, .13, clamp(Math.abs(v) / 38, 0, 1)); c.st += (tgt - c.st) * Math.min(1, dt * 8);
  var yaw = v * Math.tan(c.st) / (K.wb * 2) * (hand ? 1.45 : 1); c.spin += (yaw - c.spin) * Math.min(1, dt * 9); c.h += c.spin * dt;
  lat -= lat * Math.min(1, (hand ? 1.7 : K.grip * (offr ? .55 : 1)) * dt); c.slip = Math.abs(lat);
  fx = Math.sin(c.h); fz = Math.cos(c.h); c.vx = fx * v + fz * lat; c.vz = fz * v - fx * lat; c.v = v;
  c.pitch += ((thr > 0 ? -.022 : thr < 0 && v > 1 ? .035 : 0) - c.pitch) * Math.min(1, dt * 6); c.roll += (clamp(c.spin * v * .0045, -.07, .07) - c.roll) * Math.min(1, dt * 6);
  A.move(c, dt);
};
A.move = function (c, dt) {
  var n = Math.ceil(Math.hypot(c.vx, c.vz) * dt / .7) || 1, imp = 0;
  for (var s = 0; s < n; s++) {
    c.x += c.vx * dt / n; c.z += c.vz * dt / n; var o = c.K.L / 2 - .85;
    for (var e = -1; e <= 1; e++) { var px = c.x + Math.sin(c.h) * o * e, pz = c.z + Math.cos(c.h) * o * e, h = W.push(px, pz, .9), T2 = null; if (!h.on) T2 = trunkHit(px, pz, .85); var nx = h.on ? h.nx : T2 && T2[0], nz = h.on ? h.nz : T2 && T2[1]; if (h.on || T2) { var dx = h.on ? h.x - px : T2[2], dz = h.on ? h.z - pz : T2[3]; c.x += dx; c.z += dz; var vn = c.vx * nx + c.vz * nz; if (vn < 0) { imp = Math.max(imp, -vn); c.vx -= nx * vn * 1.25; c.vz -= nz * vn * 1.25; c.vx *= .96; c.vz *= .96; if (e) c.spin += clamp((nx * Math.cos(c.h) - nz * Math.sin(c.h)) * e * -vn * .12, -1.5, 1.5); } } }
  }
  var B = W.map.box; if (c.x < B[0] + 6) { c.x = B[0] + 6; c.vx = 0; } if (c.z < B[2] + 6) { c.z = B[2] + 6; c.vz = 0; } if (c.z > B[3] - 6) { c.z = B[3] - 6; c.vz = 0; }
  if (imp > 3.5) { c.hp -= (imp - 2) * .6; if (c.onHit) c.onHit(imp); }
};
function trunkHit(x, z, r) { var L = W.trunks.at(x, z); for (var i = 0; i < L.length; i++) { var t = L[i], dx = x - t.x, dz = z - t.z, d = Math.hypot(dx, dz), R = r + t.r; if (d < R) { d = d || 1; return [dx / d, dz / d, dx / d * (R - d), dz / d * (R - d)]; } } return null; }
A.trunkHit = trunkHit;

// choques entre coches
function carCar(a, b, ev) {
  var ra = a.K.L / 2 - .8, rb = b.K.L / 2 - .8, dx0 = a.x - b.x, dz0 = a.z - b.z; if (dx0 * dx0 + dz0 * dz0 > 36) return;
  for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) {
    var ax = a.x + Math.sin(a.h) * ra * i, az = a.z + Math.cos(a.h) * ra * i, bx = b.x + Math.sin(b.h) * rb * j, bz = b.z + Math.cos(b.h) * rb * j, dx = ax - bx, dz = az - bz, d = Math.hypot(dx, dz), R = 1.82; if (d >= R || d < .01) continue;
    var nx = dx / d, nz = dz / d, p = (R - d) / 2; a.x += nx * p; a.z += nz * p; b.x -= nx * p; b.z -= nz * p;
    var rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (rel < 0) { var J = -rel * .62; a.vx += nx * J; a.vz += nz * J; b.vx -= nx * J; b.vz -= nz * J; a.spin += i * rel * .05 * (nx * Math.cos(a.h) - nz * Math.sin(a.h)); b.spin -= j * rel * .05 * (nx * Math.cos(b.h) - nz * Math.sin(b.h)); if (rel < -2.5) { a.hp += rel * .8; b.hp += rel * .8; ev(a, b, -rel); } }
  }
}

// ---------- tráfico ----------
function pickEdge(from, at) { var L = W.adj[at], c = []; for (var i = 0; i < L.length; i++) if (!L[i].wrong && L[i].to !== from) c.push(L[i]); if (!c.length) for (i = 0; i < L.length; i++) if (!L[i].wrong || L.length === 1) c.push(L[i]); return c[Math.floor(Math.random() * c.length)] || L[0]; }
A.setEdge = function (c, a, e) { c.a = a; c.e = e; c.s = 0; };
function lane(c, s) { var N = W.map.N, a = N[c.a], b = N[c.e.to], t = clamp(s / c.e.l, 0, 1), dx = (b[0] - a[0]) / c.e.l, dz = (b[1] - a[1]) / c.e.l, w = W.map.w[c.e.w], o = w && w.o ? .4 : w ? Math.min(1.9, w.w * .24) : 1.7; return [a[0] + (b[0] - a[0]) * t - dz * o, a[1] + (b[1] - a[1]) * t + dx * o]; }
A.traffic = function (c, dt, foes, spd) {
  if (c.hp <= 0) { A.drive(c, dt, 0, 0, true); return; }
  if (c.stun > 0) { c.stun -= dt; A.drive(c, dt, 0, 0, true); return; }
  var v = Math.max(0, A.speed(c)), look = 4.5 + v * .55, N = W.map.N, a = N[c.a], b = N[c.e.to], ex = (b[0] - a[0]) / c.e.l, ez = (b[1] - a[1]) / c.e.l; c.s = (c.x - a[0]) * ex + (c.z - a[1]) * ez;
  if (!c.nx) c.nx = pickEdge(c.a, c.e.to);
  if (c.s > c.e.l - 3.2) { var at = c.e.to; A.setEdge(c, at, c.nx); c.nx = pickEdge(c.a, c.e.to); c.s = 0; }
  var s = c.s + look, p; if (s > c.e.l) { p = lane({ a: c.e.to, e: c.nx }, Math.max(1.5, s - c.e.l)); } else p = lane(c, s);
  var want = Math.atan2(p[0] - c.x, p[1] - c.z), df = angDiff(want, c.h), w = W.map.w[c.e.w], tv = spd || (w && w.w > 9 ? 13 : 9.5) * c.mood; tv *= clamp(1.15 - Math.abs(df) * 1.2, .28, 1); if (c.e.l - c.s < 13 && W.adj[c.e.to].length > 2) tv = Math.min(tv, spd ? spd * .62 : 6.2);
  // frenar ante lo que haya delante
  if (!spd) { var fx = Math.sin(c.h), fz = Math.cos(c.h); for (var i = 0; i < foes.length; i++) { var o = foes[i]; if (o === c || o.hide) continue; var dx = o.x - c.x, dz = o.z - c.z, f = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx); if (f > 0 && f < 6 + v * 1.1 && l < (o.K ? 1.75 : 1.4)) { var head = o.K && Math.cos(o.h - c.h) < -.3; if (!head || l < 1.1) { tv = Math.min(tv, Math.max(0, (f - (o.K ? 5.6 : 3.8)) * .9)); if (!o.K || o === A.pcar) c.wait = (c.wait || 0) + dt; } } } if (c.wait > 2.4 && tv < 1) { c.honk = true; c.wait = -3; } }
  if (tv < .7 && !spd) { c.stuck = (c.stuck || 0) + dt; } else c.stuck = 0;
  var dv = tv - v; A.drive(c, dt, clamp(dv * .55, -1, 1), clamp(df * 2.1, -1, 1), false); if (tv < .3 && v < .5) { c.vx *= .8; c.vz *= .8; }
};
A.spawnTraffic = function (px, pz, r0, r1, type) { for (var k = 0; k < 14; k++) { var a = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), i = W.nearNode(px + Math.cos(a) * r, pz + Math.sin(a) * r), n = W.map.N[i], d = Math.hypot(n[0] - px, n[1] - pz); if (d < r0 * .8 || d > r1 * 1.25) continue; var L = W.adj[i].filter(function (e) { return !e.wrong && e.l > 9; }); if (!L.length) continue; var e = L[Math.floor(Math.random() * L.length)], c0 = { a: i, e: e }, p = lane(c0, e.l * .4), busy = A.cars.some(function (o) { return Math.hypot(o.x - p[0], o.z - p[1]) < 9; }); if (busy) continue; var b = W.map.N[e.to], ty = type || ['utilitario', 'utilitario', 'berlina', 'berlina', 'furgo', 'descapotable', 'buggy'][Math.floor(Math.random() * 7)], c = A.newCar(ty, p[0], p[1], Math.atan2(b[0] - n[0], b[1] - n[1])); A.setEdge(c, i, e); c.mode = 'traffic'; c.mood = .8 + Math.random() * .4; c.vx = Math.sin(c.h) * 6; c.vz = Math.cos(c.h) * 6; return c; } return null; };
A.hop = function (c) { var i = W.nearNode(c.x, c.z), L = W.adj[i], b = L[0], bs = -9; L.forEach(function (e) { var n = W.map.N[e.to], a = W.map.N[i], s = ((n[0] - a[0]) * Math.sin(c.h) + (n[1] - a[1]) * Math.cos(c.h)) / e.l - (e.wrong ? 1 : 0); if (s > bs) { bs = s; b = e; } }); A.setEdge(c, i, b); c.nx = null; };

// conducir hacia un punto siguiendo el grafo (patrullas y rivales)
A.chase = function (c, tx, tz, dt, top) {
  if (c.hp <= 0 || c.stun > 0) { c.stun -= dt; A.drive(c, dt, 0, 0, true); return; }
  var d = Math.hypot(tx - c.x, tz - c.z), gx = tx, gz = tz; c.rt = (c.rt || 0) - dt;
  if (d > 26) { if (!c.path || c.rt <= 0) { c.path = W.route(c.x, c.z, tx, tz); c.pi = 1; c.rt = 1.6 + Math.random(); c.pi = W.onPath(c.path, c.x, c.z); } while (c.pi < c.path.length - 1 && Math.hypot(c.path[c.pi][0] - c.x, c.path[c.pi][1] - c.z) < 4.5 + Math.abs(c.v || 0) * .24) c.pi++; gx = c.path[c.pi][0]; gz = c.path[c.pi][1]; }
  var df = angDiff(Math.atan2(gx - c.x, gz - c.z), c.h), v = A.speed(c), sp = top * clamp(1.2 - Math.abs(df) * .85, .3, 1); if (c.path && d > 26 && c.path[c.pi + 1]) { var q = c.path[c.pi + 1], bend = Math.abs(angDiff(Math.atan2(q[0] - gx, q[1] - gz), Math.atan2(gx - c.x, gz - c.z))), dd = Math.hypot(gx - c.x, gz - c.z); if (dd < 30) sp = Math.min(sp, top * clamp(1.1 - bend * .62, .24, 1)); }
  if (Math.abs(v) < 1) c.jam = (c.jam || 0) + dt; else c.jam = Math.max(0, (c.jam || 0) - dt); if (c.jam > 1.1) { c.rev = 1.1; c.jam = 0; } if (c.rev > 0) { c.rev -= dt; A.drive(c, dt, -1, -Math.sign(df), false); return; }
  A.drive(c, dt, clamp((sp - v) * .5, -1, 1), clamp(df * 2.3, -1, 1), Math.abs(df) > 1.2 && v > 12);
};

// ---------- peatones ----------
A.spawnPed = function (px, pz, r0, r1) {
  for (var k = 0; k < 12; k++) { var a = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r; if (W.ground(x, z) === 3 && W.height(x, z) > W.SEA + .15 && Math.random() < .8) return A.newPed({ x: x, z: z, ai: 'beach', h: Math.random() * 6, cPa: lin(SH[Math.floor(Math.random() * 10)]), cSh: Math.random() < .5 ? lin('#d9a27c') : undefined }); var w = W.nearWay(x, z); if (!w || w.w.t > 1 || w.w.rb) continue; var s = Math.random() * w.w.len, o = w.w.t === 1 ? (Math.random() - .5) * 4.5 : (w.w.w / 2 + 1.7) * (Math.random() < .5 ? 1 : -1), p = W.wayAt(w.w, s); x = p.x - p.dz * o; z = p.z + p.dx * o; var d = Math.hypot(x - px, z - pz); if (d < r0 * .8 || d > r1 * 1.3 || W.push(x, z, .4).on) continue; return A.newPed({ x: x, z: z, ai: 'walk', w: w.w, s: s, o: o, dir: Math.random() < .5 ? 1 : -1, pace: 1.1 + Math.random() * .6 }); } return null;
};
A.pedAI = function (p, dt, cars) {
  if (p.fall > 0) { p.ft -= dt; if (p.ft > 0) { p.fall = Math.min(1, p.fall + dt * 5); p.x += p.kx * dt; p.z += p.kz * dt; p.kx *= 1 - 3 * dt; p.kz *= 1 - 3 * dt; var h = W.push(p.x, p.z, .4); p.x = h.x; p.z = h.z; } else { p.fall -= dt * 1.4; if (p.fall <= 0) { p.fall = 0; p.fear = 6; } } p.sp = 0; p.y = W.height(p.x, p.z); return; }
  var tx, tz, sp = 0, i;
  for (i = 0; i < cars.length; i++) { var c = cars[i], dx = p.x - c.x, dz = p.z - c.z, v = Math.hypot(c.vx, c.vz); if (v < 4 || dx * dx + dz * dz > 260) continue; var f = (dx * c.vx + dz * c.vz) / v, l = (dx * c.vz - dz * c.vx) / v; if (f > 0 && f < 3 + v * .75 && Math.abs(l) < 1.7) { p.dodge = .55; var s = l >= 0 ? 1 : -1; p.dx = c.vz / v * s; p.dz = -c.vx / v * s; } }
  if (p.dodge > 0) { p.dodge -= dt; p.x += p.dx * 5 * dt; p.z += p.dz * 5 * dt; p.h = Math.atan2(p.dx, p.dz); p.sp = 5; p.arm = .6; }
  else if (p.ai === 'walk') { var fa = p.fear > 0 ? 3.4 : 1; if (p.fear > 0) p.fear -= dt; p.arm = 0; p.s += p.dir * p.pace * fa * dt; if (p.s > p.w.len - 1.5 || p.s < 1.5) { p.dir *= -1; p.s = clamp(p.s, 1.5, p.w.len - 1.5); } var q = W.wayAt(p.w, p.s); tx = q.x - q.dz * p.o; tz = q.z + q.dx * p.o; var d = Math.hypot(tx - p.x, tz - p.z); sp = Math.min(d / dt, p.pace * fa * 1.3); if (d > .02) { p.x += (tx - p.x) / d * sp * dt; p.z += (tz - p.z) / d * sp * dt; p.h += angDiff(Math.atan2(tx - p.x, tz - p.z), p.h) * Math.min(1, dt * 7); } p.sp = p.pace * fa; }
  else if (p.ai === 'beach') { p.tm = (p.tm || 0) - dt; if (p.tm < 0) { p.tm = 2 + Math.random() * 7; p.go = Math.random() < .6; p.th = Math.random() * 6.283; } if (p.go) { var nx = p.x + Math.sin(p.th) * dt * 1.1, nz = p.z + Math.cos(p.th) * dt * 1.1; if (W.ground(nx, nz) === 3 && W.height(nx, nz) > W.SEA - .1) { p.x = nx; p.z = nz; p.h += angDiff(p.th, p.h) * Math.min(1, dt * 5); p.sp = 1.1; } else { p.th += 2; p.sp = 0; } } else p.sp = 0; }
  else if (p.ai === 'race') p.sp = 0;
  var h2 = W.push(p.x, p.z, .35); p.x = h2.x; p.z = h2.z; p.y = W.height(p.x, p.z);
};

// ---------- paso global ----------
A.collide = function (ev) { for (var i = 0; i < A.cars.length; i++) for (var j = i + 1; j < A.cars.length; j++) carCar(A.cars[i], A.cars[j], ev.crash); for (i = 0; i < A.cars.length; i++) { var c = A.cars[i], v = Math.hypot(c.vx, c.vz); if (v < 3) continue; for (j = 0; j < A.peds.length; j++) { var p = A.peds[j]; if (p.hide || p.fall > 0 || p.safe) continue; var dx = p.x - c.x, dz = p.z - c.z; if (dx * dx + dz * dz > 12) continue; var f = dx * Math.sin(c.h) + dz * Math.cos(c.h), l = dx * Math.cos(c.h) - dz * Math.sin(c.h); if (Math.abs(f) < c.K.L / 2 + .2 && Math.abs(l) < c.K.w / 2 + .22) { p.fall = .15; p.ft = 1.6; p.kx = c.vx * .75; p.kz = c.vz * .75; p.dodge = 0; ev.bump(c, p, v); } } } };
A.draw = function (dt, cam, night, t) {
  var wn = 0, bn = 0, hn = 0, gn = 0, G = A.glows.geometry.attributes; function gl(x, y, z, r, g, b) { if (gn >= 240) return; G.position.setXYZ(gn, x, y, z); G.color.setXYZ(gn++, r, g, b); }
  for (var i = 0; i < A.cars.length; i++) {
    var c = A.cars[i], K = c.K, ds = Math.hypot(c.x - cam.x, c.z - cam.z), s = Math.sin(c.h), k = Math.cos(c.h), yf = W.height(c.x + s * K.wb, c.z + k * K.wb), yb = W.height(c.x - s * K.wb, c.z - k * K.wb); c.y += ((yf + yb) / 2 - c.y) * Math.min(1, dt * 14); var pit = Math.atan2(yb - yf, K.wb * 2) + c.pitch;
    ee.set(pit, c.h, c.roll, 'YXZ'); c.m.quaternion.setFromEuler(ee); c.m.position.set(c.x, c.y + .07, c.z); c.m.visible = ds < 260; if (ds > 260) continue; c.wr += (c.v || Math.hypot(c.vx, c.vz)) * dt / K.wr;
    for (var j = 0; j < 4 && wn < 200; j++) { var fr = j < 2 ? 1 : -1, sd = j % 2 ? 1 : -1, lx = sd * (K.w / 2 - .13), lz = fr * K.wb; ee.set(c.wr, c.h + (fr > 0 ? c.st : 0), 0, 'YXZ'); qq.setFromEuler(ee); mm.compose(vv.set(c.x + k * lx + s * lz, c.y + K.wr + .07 + (fr > 0 ? -1 : 1) * Math.sin(pit) * K.wb * .5, c.z - s * lx + k * lz), qq, ss.set(K.wr * (K.off ? .95 : .72), K.wr, K.wr)); A.wheels.setMatrixAt(wn++, mm); }
    if (bn < 140) { ee.set(0, c.h, 0); qq.setFromEuler(ee); mm.compose(vv.set(c.x, c.y + .135, c.z), qq, ss.set(K.w * 1.35, 1, K.L * 1.2)); A.blobs.setMatrixAt(bn++, mm); }
    if (c.mode !== 'idle' || c === A.pcar) { if (night > .25) { if (hn < 60 && ds < 120) { ee.set(0, c.h, 0); qq.setFromEuler(ee); mm.compose(vv.set(c.x + s * (K.L / 2 + 6.5), c.y + .16, c.z + k * (K.L / 2 + 6.5)), qq, ss.set(9, 1, -14)); A.beams.setMatrixAt(hn++, mm); } [1, -1].forEach(function (q) { var X = c.x + k * q * (K.w / 2 - .27), Z = c.z - s * q * (K.w / 2 - .27); gl(X + s * K.L / 2, c.y + .75, Z + k * K.L / 2, .9, .82, .6); gl(X - s * K.L / 2, c.y + .78, Z - k * K.L / 2, .6, .04, .03); }); } else if (c.brk) [1, -1].forEach(function (q) { gl(c.x + k * q * (K.w / 2 - .27) - s * K.L / 2, c.y + .78, c.z - s * q * (K.w / 2 - .27) - k * K.L / 2, .6, .04, .03); }); }
    if (c.type === 'patrulla' && c.siren) { var on = Math.floor(t * 7) % 2; gl(c.x + k * .4 - s * .25, c.y + K.h + .2, c.z - s * .4 - k * .25, 0, on ? .3 : .05, on ? 1.4 : .1); gl(c.x - k * .4 - s * .25, c.y + K.h + .2, c.z + s * .4 - k * .25, 0, on ? .05 : .3, on ? .1 : 1.4); }
  }
  for (i = 0; i < A.peds.length && bn < 140; i++) { var p = A.peds[i]; if (p.hide || p.swim) continue; mm.makeScale(.85, 1, .85); mm.setPosition(p.x, W.height(p.x, p.z) + .125, p.z); A.blobs.setMatrixAt(bn++, mm); }
  A.wheels.count = wn; A.wheels.instanceMatrix.needsUpdate = true; A.blobs.count = bn; A.blobs.instanceMatrix.needsUpdate = true; A.beams.count = hn; A.beams.instanceMatrix.needsUpdate = true; A.beams.visible = night > .25; A.glows.geometry.setDrawRange(0, gn); G.position.needsUpdate = G.color.needsUpdate = true;
  drawPeds(dt);
};
