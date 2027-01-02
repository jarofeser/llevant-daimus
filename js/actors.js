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
  [1, -1].forEach(function (s) { bx(s * (w / 2 - .27), hood - .25, hl - .06, .36, .15, .1, wh); bx(s * (w / 2 - .22), belt - .22, -hl + .05, .26, .18, .1, red); bx(s * (w / 2 + .0), belt + .05, hl * .3, .1, .035, .05, dk); bx(s * (w / 2 + .1), belt + .03, hl * .3, .17, .13, .09, P); bx(s * (w / 2 + .1), belt + .045, hl * .3 - .05, .14, .1, .015, lin('#9fb4c2')); bx(s * (w / 2 - .0), belt - .16, -.1, .02, .035, .2, tr); });
  bx(0, hood - .3, hl - .04, w * .46, .15, .08, dk); [0, 1, 2].forEach(function (i) { bx(0, hood - .28 + i * .042, hl + .003, w * .43, .012, .012, lin('#a9b0b5')); }); [[hl + .034, .44, 1], [-hl - .034, .5, -1]].forEach(function (q) { bx(-q[2] * .225, q[1], q[0], .045, .13, .006, lin('#1f4fa0')); bx(0, q[1] - .012, q[0] - q[2] * .022, .54, .154, .03, dk); });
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
  A.scene = scene; var face = function (k) { return canvas(64, 64, function (g) { var q = g.createLinearGradient(0, 0, 0, 64); if (k === 'u') { g.fillStyle = '#6f9cc8'; } else if (k === 'd') g.fillStyle = '#57534e'; else { q.addColorStop(0, '#6f9cc8'); q.addColorStop(.47, '#dfe7ea'); q.addColorStop(.5, '#8b8377'); q.addColorStop(1, '#57534e'); g.fillStyle = q; } g.fillRect(0, 0, 64, 64); if (k === 's') for (var i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#b8ab98' : '#8e8a84'; g.fillRect(i * 10, 20 + (i * 7) % 9, 7, 14); } }); };
  A.env = new T.CubeTexture([face('s'), face('s'), face('u'), face('d'), face('s'), face('s')]); A.env.encoding = T.sRGBEncoding; A.env.needsUpdate = true;
  A.carMat = new T.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x666666, envMap: A.env, combine: T.MixOperation, reflectivity: .2 });
  A.carMat.onBeforeCompile = function (s) {
    s.uniforms.skT = W.skyU.top; s.uniforms.skH = W.skyU.hor; s.uniforms.sD = W.skyU.sun; s.uniforms.sC = W.skyU.sunC;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 skT,skH,sD,sC;').replace('#include <envmap_fragment>', '#include <envmap_fragment>\nvec3 Vv=normalize(vViewPosition),Rw=(vec4(reflect(-Vv,normal),0.)*viewMatrix).xyz;vec3 ck=mix(skH,skT,clamp(Rw.y*1.5,0.,1.));ck=mix(skH*.3,ck,smoothstep(-.1,.08,Rw.y));float os=smoothstep(.0,.03,dot(diffuseColor.rgb,vec3(.33))),fr=pow(1.-clamp(dot(normal,Vv),0.,1.),4.);outgoingLight=mix(outgoingLight,ck,(.03+.4*fr)*(.45+.55*os))+sC*pow(max(dot(Rw,sD),0.),180.)*.8;');
  };
  // ruedas: una sola malla instanciada para todos los coches
  var B = new Buf(), m = new T.Matrix4().makeRotationZ(Math.PI / 2); B.add(new T.CylinderGeometry(1, 1, .72, 18), m, lin('#17181a')); B.add(new T.CylinderGeometry(.6, .6, .76, 10), m, lin('#b9c0c5')); B.add(new T.BoxGeometry(.8, 1.05, .18), new T.Matrix4(), lin('#7a8288')); B.add(new T.BoxGeometry(.8, .18, 1.05), new T.Matrix4(), lin('#7a8288'));
  A.wheels = new T.InstancedMesh(B.geo(), new T.MeshLambertMaterial({ vertexColors: true }), 200); A.wheels.frustumCulled = false; A.wheels.castShadow = true; scene.add(A.wheels);
  // sombra de contacto y luces
  var sg = new T.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2); var st = new T.CanvasTexture(canvas(64, 64, function (g) { var q = g.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(.55, 'rgba(0,0,0,.4)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }));
  A.blobs = new T.InstancedMesh(sg, new T.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 140); A.blobs.frustumCulled = false; A.blobs.renderOrder = 1; scene.add(A.blobs);
  var hg = new T.PlaneGeometry(1, 1); hg.rotateX(-Math.PI / 2); A.beams = new T.InstancedMesh(hg, new T.MeshBasicMaterial({ map: tex(canvas(64, 128, function (g) { for (var y = 0; y < 128; y++) { var k = y / 128, a = Math.pow(1 - k, 1.2) * Math.min(1, k * 9), hw = 9 + k * 22, q = g.createLinearGradient(32 - hw, 0, 32 + hw, 0); q.addColorStop(0, 'rgba(255,240,200,0)'); q.addColorStop(.5, 'rgba(255,240,200,' + a + ')'); q.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = q; g.fillRect(0, 127 - y, 64, 1); } })), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .8 }), 60); A.beams.frustumCulled = false; A.beams.renderOrder = 3; scene.add(A.beams);
  var gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(new Float32Array(240 * 3), 3)); gg.setAttribute('color', new T.BufferAttribute(new Float32Array(240 * 3), 3)); A.glows = new T.Points(gg, new T.PointsMaterial({ size: 1.5, map: tex(glow('255,255,255')), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); A.glows.frustumCulled = false; scene.add(A.glows);
  initPeds(scene); initAcc(scene);
};

// ---------- gente: una sola malla instanciada, animada en el sombreador ----------
var PN = 88, pedData = [];
function initPeds(scene) {
  var pos = [], nor = [], part = [], mat = [], idx = [], m = new T.Matrix4();
  // parte: 0 cuerpo, 1-2 piernas, 3-4 brazos. Material: 0 piel, 1 camiseta, 2 pantalón, 3 pelo (3 + peinado/20), 4 negro, 5 suela, 6 blanco del ojo, 7 cinturón, 8 remate, 9 cejas, 10 zapato, 11 boca, 12 gafas
  function add(g, x, y, z, pt, mt, sx, sy, sz, f) { m.makeScale(sx || 1, sy || 1, sz || 1); m.setPosition(x, y, z); var P = g.attributes.position, N = g.attributes.normal, b = pos.length / 3, v = new T.Vector3(), i, nm = new T.Matrix3().getNormalMatrix(m); for (i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); if (f) f(v); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); part.push(pt); mat.push(mt); } for (i = 0; i < g.index.count; i++) idx.push(b + g.index.getX(i)); }
  var sph = new T.SphereGeometry(1, 9, 7), cab = new T.SphereGeometry(1, 14, 11), cap = new T.SphereGeometry(1, 12, 9), chi = new T.SphereGeometry(1, 6, 4);
  function lat(pts, n) { return new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), n || 14); }
  function pelo(s) { return 3 + s / 20; }
  // cabeza de una pieza, con mandíbula; orejas, ojos con brillo, cejas y boca
  add(cab, 0, 1.61, .012, 0, 0, .092, .125, .108, function (v) { var t = clamp((1.6 - v.y) / .11, 0, 1); v.x *= 1 - .2 * t; v.z += .016 * t * (v.z > 0 ? 1 : .2); });
  add(sph, 0, 1.598, .118, 0, 0, .0135, .024, .018); add(sph, 0, 1.548, .1095, 0, 11, .023, .0042, .007);
  [-1, 1].forEach(function (s) { add(sph, s * .092, 1.602, -.002, 0, 0, .013, .029, .019); add(sph, s * .036, 1.628, .1005, 0, 6, .0155, .0098, .0085); add(chi, s * .0355, 1.6278, .1075, 0, 4, .0074, .0078, .0042); add(chi, s * .0355 + .0024, 1.6306, .1116, 0, 6, .0021, .0021, .0012); add(sph, s * .037, 1.6485, .1005, 0, 9, .0195, .0042, .0085); });
  var gaf = new T.TorusGeometry(.0235, .0031, 3, 12); [-1, 1].forEach(function (s) { add(gaf, s * .037, 1.627, .1185, 0, 12); add(new T.BoxGeometry(.004, .005, .11), s * .086, 1.63, .062, 0, 12); }); add(new T.BoxGeometry(.022, .004, .004), 0, 1.63, .121, 0, 12);
  // peinados: 0 corto, 1 con flequillo, 2 media melena, 3 coleta, 4 rizado, 5 rapado
  function gorro(v) { if (v.z > .02 && v.y < 1.668) v.z = Math.max(.02, v.z - .05); }
  // base común de los peinados 0 a 3 (código 3,4)
  add(cap, 0, 1.655, -.016, 0, 3.4, .102, .1, .112, gorro); add(sph, 0, 1.6, -.045, 0, 3.4, .096, .094, .078);
  add(sph, -.022, 1.727, .05, 0, pelo(1), .082, .034, .07); add(sph, .052, 1.715, .052, 0, pelo(1), .045, .028, .058);
  add(sph, 0, 1.56, -.062, 0, pelo(2), .108, .15, .062); [-1, 1].forEach(function (s) { add(sph, s * .088, 1.565, -.012, 0, pelo(2), .026, .115, .05); }); add(sph, .03, 1.712, .048, 0, pelo(2), .07, .03, .062);
  add(sph, 0, 1.69, -.128, 0, pelo(3), .03, .03, .03); add(sph, 0, 1.6, -.158, 0, pelo(3), .032, .1, .034);
  for (var q = 0; q < 16; q++) { var ty = 1 - (q + .5) / 16 * 1.35, tr = Math.sqrt(1 - ty * ty), ta = q * 2.4; if (Math.sin(ta) * tr > .62 && ty < .45) continue; add(chi, Math.cos(ta) * tr * .096, 1.65 + ty * .092, -.014 + Math.sin(ta) * tr * .1, 0, pelo(4), .042, .038, .042); } add(sph, 0, 1.648, -.022, 0, pelo(4), .098, .098, .104);
  add(cap, 0, 1.648, -.008, 0, pelo(5), .0965, .096, .109, gorro);
  // cuello, torso, cuello de camiseta, cinturón y cadera
  add(lat([[.056, 1.4], [.047, 1.5], [.05, 1.55]], 12), 0, 0, 0, 0, 0);
  add(lat([[.001, .915], [.151, .915], [.155, .97], [.147, 1.08], [.158, 1.2], [.177, 1.31], [.173, 1.385], [.13, 1.43], [.066, 1.452], [.05, 1.446]], 16), 0, 0, 0, 0, 1, 1, 1, .66);
  add(lat([[.062, 1.438], [.071, 1.447], [.066, 1.459], [.055, 1.455]], 12), 0, 0, 0, 0, 8, 1, 1, .84);
  add(lat([[.15, .9], [.1595, .903], [.1595, .936], [.15, .94]], 16), 0, 0, 0, 0, 7, 1, 1, .69); add(new T.BoxGeometry(.04, .03, .012), 0, .919, .11, 0, 8);
  add(lat([[.001, .79], [.1, .8], [.146, .85], [.154, .915]], 14), 0, 0, 0, 0, 2, 1, 1, .69);
  [-1, 1].forEach(function (s, i) {
    add(lat([[.054, .085], [.059, .1], [.055, .3], [.064, .42], [.066, .5], [.072, .58], [.082, .7], [.088, .85], [.062, .92]], 10), s * .078, 0, 0, 1 + i, 2, 1, 1, 1.06);
    add(sph, s * .081, .062, .04, 1 + i, 10, .05, .05, .125); add(sph, s * .081, .022, .045, 1 + i, 5, .0545, .024, .136, function (v) { v.y = clamp(v.y, .004, .036); });
    add(sph, s * .17, 1.345, 0, 3 + i, 1, .063, .062, .062); add(lat([[.046, 1.135], [.052, 1.138], [.056, 1.25], [.056, 1.36]], 10), s * .193, 0, 0, 3 + i, 1); add(lat([[.046, 1.13], [.0545, 1.131], [.0548, 1.15], [.05, 1.153]], 10), s * .193, 0, 0, 3 + i, 8);
    add(lat([[.024, .82], [.0325, .93], [.038, 1.02], [.037, 1.08], [.041, 1.2]], 8), s * .196, 0, 0, 3 + i, 0); add(sph, s * .198, .785, .006, 3 + i, 0, .024, .045, .034); add(sph, s * .198, .745, .012, 3 + i, 0, .019, .036, .026); add(chi, s * .176, .785, .026, 3 + i, 0, .011, .03, .013);
  });
  var g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  var pm = []; for (q = 0; q < part.length; q++) pm.push(part[q], mat[q]); g.setAttribute('pm', new T.Float32BufferAttribute(pm, 2)); g.setIndex(idx);
  g.setAttribute('iB', new T.InstancedBufferAttribute(new Float32Array(PN), 1)); ['iA', 'iSh', 'iPa', 'iSk', 'iHa', 'iC'].forEach(function (n) { g.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(PN * 3), 3)); });
  // iC: peinado, gafas + 2 si puede mover la cabeza, color del zapato
  var U = A.pedU = { uT: { value: 0 }, uR: { value: new T.Color(0, 0, 0) } };
  var DEC = '#include <common>\nattribute vec2 pm;attribute float iB;attribute vec3 iA,iSh,iPa,iSk,iHa,iC;uniform float uT;vec3 rx(vec3 p,float a,float y){p.y-=y;float c=cos(a),s=sin(a);p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c);p.y+=y;return p;}vec3 ry(vec3 p,float a){float c=cos(a),s=sin(a);p.xz=vec2(p.x*c+p.z*s,p.z*c-p.x*s);return p;}\n';
  // rodillas y codos doblan al andar; quietos respiran y miran a los lados
  var ANI = 'float part=pm.x,mt=pm.y;float an=0.,py=0.,aR=iA.z,aL=iA.z,fl=0.;if(iA.z>9.){aL=0.;aR=iA.z-10.;if(aR>9.){aR-=10.;fl=1.;}}bool mano=fl>.5&&part>2.5&&part<3.5&&position.y<.835;float sw=sin(iA.x)*iA.y,cw=cos(iA.x),q0=1.-smoothstep(0.,.06,iA.y);'
    + 'float sg=part<1.5||(part>3.5)?1.:-1.,jo=0.,jy=0.;if(part>.5&&part<2.5){an=sw*sg;py=.9;jy=.5;jo=(1.-smoothstep(.45,.55,position.y))*(iA.y*(.18+1.15*max(0.,-cw*sg)));}'
    + 'else if(part>2.5){float ar=part<3.5?aR:aL;an=sw*.8*sg-ar;py=1.36;jy=1.075;jo=-(1.-smoothstep(1.03,1.12,position.y))*(.16+iA.y*(1.05+.3*sg*sw))*(1.-smoothstep(.12,.45,abs(ar)));}'
    + 'float dob=part>2.5?iB:part<.5?iB*smoothstep(.84,1.06,position.y):0.,br=sin(uT*1.7+iA.x*3.)*q0;float gi=0.;if(part<.5&&position.y>1.47&&iC.y>1.5)gi=q0*smoothstep(1.47,1.55,position.y)*.55*sin(iA.x*5.+floor(uT*.28+iA.x)*2.4)*smoothstep(0.,.12,fract(uT*.28+iA.x))*(1.-smoothstep(.75,.95,fract(uT*.28+iA.x)));\n';
  var POS = 'vec3 transformed=position;if(mt>2.9&&mt<3.45&&(mt>3.37?iC.x>3.5:abs((mt-3.)*20.-iC.x)>.5)||mt>11.5&&mod(iC.y,2.)<.5)transformed=vec3(0.,1.62,0.);if(part<.5&&position.y>1.)transformed.xz*=1.+.014*br*(1.-smoothstep(1.3,1.45,position.y));transformed=ry(transformed,gi);if(mano)transformed=rx(transformed,.95,.835);transformed=rx(transformed,jo,jy);transformed=rx(transformed,an,py);transformed=rx(transformed,dob,.93);transformed.y+=abs(cw)*iA.y*.05+(part>2.5||position.y>1.2&&part<.5?.004*br:0.);\n';
  var mt = new T.MeshLambertMaterial({ color: 0xffffff });
  mt.onBeforeCompile = function (s) {
    s.uniforms.uT = U.uT; s.uniforms.uR = U.uR;
    s.vertexShader = s.vertexShader.replace('#include <common>', DEC + 'varying vec3 vC;varying float vRi;')
      .replace('#include <beginnormal_vertex>', ANI + 'vec3 objectNormal=ry(normal,gi);if(mano)objectNormal=rx(objectNormal,.95,0.);objectNormal=rx(rx(rx(objectNormal,jo,0.),an,0.),dob,0.);')
      // sombra de contacto falsa en cuello, cintura, axilas y entrepierna
      .replace('#include <begin_vertex>', POS + 'vec3 cz=iC.z<.5?vec3(.025):iC.z<1.5?vec3(.62):iC.z<2.5?vec3(.16,.075,.035):vec3(.5,.06,.05);vC=mt<.5?iSk:mt<1.5?iSh:mt<2.5?iPa:mt<3.45?iHa:mt<4.5?vec3(.015):mt<5.5?vec3(.7,.68,.63):mt<6.5?vec3(.85):mt<7.5?iPa*.28+vec3(.012,.008,.005):mt<8.5?(distance(iSh,iSk)<.03?iSk:iSh*.62+vec3(.02)):mt<9.5?iHa*.7:mt<10.5?cz:mt<11.5?iSk*vec3(.5,.24,.22):vec3(.02);'
        + 'float ao=1.,yy=position.y,xx=abs(position.x);if(part<.5){float dn=(yy-1.462)/.032,dc=(yy-.9)/.05;ao-=.34*exp(-dn*dn)+.2*exp(-dc*dc)+.3*smoothstep(.12,.17,xx)*smoothstep(1.12,1.24,yy)*(1.-smoothstep(1.3,1.38,yy));}else if(part<2.5)ao-=.34*smoothstep(.66,.84,yy)*(1.-smoothstep(.0,.085,xx))+.1*(1.-smoothstep(.1,.2,yy));else ao-=.3*(1.-smoothstep(.15,.2,xx))*smoothstep(1.,1.2,yy);vC*=ao;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvRi=pow(1.-clamp(dot(normalize(transformedNormal),normalize(-mvPosition.xyz)),0.,1.),3.)*(.35+.65*clamp(objectNormal.y*.6+.5,0.,1.));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC;varying float vRi;uniform vec3 uR;').replace('#include <color_fragment>', 'diffuseColor.rgb*=vC;').replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb+=uR*vRi*(.25+diffuseColor.rgb);\n#include <tonemapping_fragment>');
  };
  A.pm = new T.InstancedMesh(g, mt, PN); A.pm.frustumCulled = false; A.pm.castShadow = A.pm.receiveShadow = true;
  // la sombra camina igual que la persona
  var dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); dm.onBeforeCompile = function (s) { s.uniforms.uT = U.uT; s.vertexShader = s.vertexShader.replace('#include <common>', DEC).replace('#include <begin_vertex>', ANI + POS); }; A.pm.customDepthMaterial = dm;
  scene.add(A.pm);
}
// peinado según quién sea: los que llevan gorro, calva o peluca conservan el suyo de base
var MANOS = /botella|abanico|manga|baston/;
function pinta(p) {
  if (p.hs === undefined) { var r = p.rp = p.rp === undefined ? Math.random() : p.rp; p.hs = p.star || p.spr ? [0, 1, 4, 5][Math.floor(r * 4)] : Math.floor(r * 6); p.ga = !p.star && r * 97 % 1 < .14 ? 1 : 0; p.za = Math.floor(r * 31 % 1 * 4); }
  if (p === A.peds[0]) { p.hs = 1; p.ga = 0; p.za = 1; }
  if (p._ac !== p.acc) { p._ac = p.acc; p.cb = !!p.acc && p.acc.some(function (k) { return !MANOS.test(k[0]); }); p.corto = !!p.acc && p.acc.some(function (k) { return k[0] === 'chilaba' || k[0] === 'bata'; }); }
  return p;
}
var SK = ['#e8b48f', '#d39a72', '#b87950', '#8a5636', '#f0c3a3'], HA = ['#2b1d16', '#5a3a22', '#1a1614', '#a87a42', '#8f8a86', '#7a2f1c'], SH = ['#e4572e', '#29335c', '#f3a712', '#a8c686', '#fafafa', '#2e8b9a', '#d66ba0', '#4b5d67', '#7ec4cf', '#c9ada7'], PA = ['#2f3e52', '#d8c9a8', '#4a4a4a', '#6b7f99', '#8c5a3c', '#f0ede4', '#1f6f78'];
A.newPed = function (o) { o.ph = Math.random() * 6; o.h = o.h || 0; o.y = o.y || 0; o.sp = 0; o.arm = 0; o.fall = 0; var pk = function (a) { return lin(a[Math.floor(Math.random() * a.length)]); }; o.cSh = o.cSh || pk(SH); o.cPa = o.cPa || pk(PA); o.cSk = o.cSk || pk(SK); o.cHa = o.cHa || pk(HA); o.sc = o.sc || .92 + Math.random() * .13; A.peds.push(o); return o; };
var mm = new T.Matrix4(), qq = new T.Quaternion(), ee = new T.Euler(), vv = new T.Vector3(), ss = new T.Vector3();
function drawPeds(dt) {
  var g = A.pm.geometry, a = g.attributes, n = 0;
  for (var i = 0; i < A.peds.length && n < PN; i++) {
    var p = A.peds[i], st = p.hide && p.seat; if (p.hide && !st || p.ghost) continue; if (st) { p.x = st.x + Math.cos(st.h) * .4 - Math.sin(st.h) * .12; p.z = st.z - Math.sin(st.h) * .4 - Math.cos(st.h) * .12; p.y = st.y - (st.K.off ? .2 : .2); p.h = st.h; p.sp = 0; p.arm = 1.05; }
    p.ph += dt * (2.2 + p.sp * 1.75) * (p.sp > .1 ? 1 : 0); var amp = clamp(p.sp * .22, 0, .95);
    ee.set(p.swim ? 1.25 : -p.fall * 1.5 + (p.vol || 0), p.h, 0, 'YXZ'); qq.setFromEuler(ee); vv.set(p.x, p.y + (p.fall ? .14 * p.fall : 0), p.z); if (p.vol) { ss.set(0, -.9 * p.sc, 0).applyQuaternion(qq); vv.x += ss.x; vv.y += ss.y + .9 * p.sc; vv.z += ss.z; } mm.compose(vv, qq, ss.set(p.sc, p.sc, p.sc)); A.pm.setMatrixAt(n, mm); if (p.acc) accDraw(p);
    a.iA.setXYZ(n, p.swim ? performance.now() * .006 : p.ph, p.swim ? .7 : p.corto ? amp * .42 : amp, p.arm + (p.swim ? 1.8 : 0)); a.iB.setX(n, p.dob || 0); a.iSh.setXYZ(n, p.cSh.r, p.cSh.g, p.cSh.b); a.iPa.setXYZ(n, p.cPa.r, p.cPa.g, p.cPa.b); a.iSk.setXYZ(n, p.cSk.r, p.cSk.g, p.cSk.b); a.iHa.setXYZ(n, p.cHa.r, p.cHa.g, p.cHa.b);
    pinta(p); a.iC.setXYZ(n, p.cb ? 0 : p.hs, (p.cb ? 0 : p.ga) + (p.cb || p.hold > 0 || p.dob ? 0 : 2), p.za); p.slot = n++;
  }
  accEnd(); A.pm.count = n; A.pm.instanceMatrix.needsUpdate = true; A.carMat.reflectivity = .2 * (1 - .8 * (W.night || 0)); A.pedU.uT.value = (A.pedU.uT.value + dt) % 7200; A.pedU.uR.value.copy(W.skyU.hor.value).lerp(W.skyU.sunC.value, .35).multiplyScalar(.55); ['iB', 'iA', 'iSh', 'iPa', 'iSk', 'iHa', 'iC'].forEach(function (k) { a[k].needsUpdate = true; });
}

// ---------- ambiente del Arena: parejas, drags, gente bailando ----------
var ACC = {}, ACN = 26, RBW = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#2c59c9', '#8a2a9a'];
function initAcc(scene) {
  function mk(k, f, side) { var p = [], c = [], ix = []; f(function (a, b, d, e, col) { var o = p.length / 3, q = lin(col);[a, b, d, e].forEach(function (v) { p.push(v[0], v[1], v[2]); c.push(q.r, q.g, q.b); }); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }); var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); set(k, g); }
  function set(k, g) { var m = new T.InstancedMesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), ACN); m.frustumCulled = false; m.castShadow = true; m.setColorAt(0, lin('#ffffff')); m.count = 0; scene.add(m); ACC[k] = { m: m, n: 0 }; }
  function white(g) { var n = g.attributes.position.count; g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return g; }
  mk('capa', function (q) { for (var i = 0; i < 6; i++) for (var j = 0; j < 4; j++) { var y0 = 1.42 - i * .15, y1 = y0 - .15, w0 = .2 + i * .035, w1 = w0 + .035, f = function (t, w, y) { return [(t - .5) * 2 * w, y, -.15 - .09 * Math.cos((t - .5) * 3) - (1.42 - y) * .16]; }; q(f(j / 4, w0, y0), f((j + 1) / 4, w0, y0), f((j + 1) / 4, w1, y1), f(j / 4, w1, y1), RBW[i]); } });
  mk('abanico', function (q) { for (var i = 0; i < 12; i++) { var a = i / 12 * 2.9 - 1.45, b = (i + 1) / 12 * 2.9 - 1.45, s = i % 2 ? .012 : -.012; q([Math.sin(a) * .05, Math.cos(a) * .05, 0], [Math.sin(b) * .05, Math.cos(b) * .05, 0], [Math.sin(b) * .3, Math.cos(b) * .3, -s], [Math.sin(a) * .3, Math.cos(a) * .3, s], RBW[i >> 1]); } });
  mk('banda', function (q) { for (var i = 0; i < 6; i++) { var o = i * .026; q([-.17 + o, 1.41, .1], [-.144 + o, 1.41, .1], [.09 + o * .9, .97, .125], [.066 + o * .9, .97, .125], RBW[i]); } });
  set('falda', white(new T.LatheGeometry([[.13, 1.02], [.17, .93], [.27, .7], [.36, .5]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 16)));
  function parts(L) { var P = [], N = [], C = [], I = []; L.forEach(function (q) { var g = q[0], m = new T.Matrix4().makeRotationX(q[5] || 0), o = P.length / 3, a, c = lin(q[4]), i; m.setPosition(q[1], q[2], q[3]); g.applyMatrix4(m); a = g.attributes; for (i = 0; i < a.position.count; i++) { P.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); N.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); C.push(c.r, c.g, c.b); } for (i = 0; i < g.index.count; i++) I.push(o + g.index.getX(i)); }); var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; }
  function cy(r, h) { return new T.CylinderGeometry(r, r, h, 10); }
  set('baston', parts([[cy(.016, .82), 0, -.38, .02, '#6b4630'], [new T.TorusGeometry(.055, .015, 6, 10, 3.2), .055, .03, .02, '#6b4630']]));
  set('oxigeno', parts([[cy(.075, .5), -.36, .42, -.12, '#3f8f6a'], [cy(.03, .09), -.36, .71, -.12, '#b9bfc2'], [new T.BoxGeometry(.2, .03, .2), -.36, .15, -.12, '#33363a'], [cy(.012, .75), -.36, .55, -.23, '#33363a'], [cy(.009, .72), -.25, 1.08, -.02, '#cfe3e6', .12], [new T.TorusGeometry(.1, .007, 5, 14), 0, 1.565, .025, '#cfe3e6', 1.45], [new T.BoxGeometry(.05, .016, .02), 0, 1.57, .125, '#cfe3e6']]));
  set('botella', parts([[cy(.036, .17), 0, .02, 0, '#1f7a3d'], [cy(.014, .1), 0, .15, 0, '#1f7a3d'], [cy(.037, .07), 0, .02, 0, '#e9dfb8'], [cy(.016, .02), 0, .2, 0, '#d8b13a']]));
  // chilaba de rayas con capucha, y sus mangas
  (function () {
    var P1 = [], C = [], I = [], pr = [[.075, 1.475], [.13, 1.445], [.215, 1.395], [.222, 1.28], [.205, 1.08], [.225, .85], [.262, .5], [.3, .1]], n = 60, i, j, o, cr = lin('#eadfc6'), ma = lin('#8d6a45'), hi = lin('#c9a24a');
    for (i = 0; i < n; i++) { var c = i === 0 || i === n - 1 ? hi : i % 5 === 2 ? ma : cr; for (j = 0; j < pr.length; j++) for (o = 0; o < 2; o++) { var a = (i + o) / n * 6.28318, ap = j < 5 ? .7 : .7 + (j - 4) * .1; P1.push(Math.sin(a) * pr[j][0], pr[j][1], Math.cos(a) * pr[j][0] * ap); C.push(c.r, c.g, c.b); } for (j = 0; j < pr.length - 1; j++) { o = i * pr.length * 2 + j * 2; I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }
    var g = new T.BufferGeometry(), h = parts([[bola(.115, .15, .075), 0, 1.4, -.155, '#e2d5b8', .35], [bola(.05, .1, .035), 0, 1.24, -.2, '#8d6a45', .25], [bola(.05, .03, .11), -.08, .035, .05, '#d9a52c'], [bola(.05, .03, .11), .08, .035, .05, '#d9a52c']]), hp = h.attributes, b = P1.length / 3; g.setAttribute('position', new T.Float32BufferAttribute(P1, 3)); g.setIndex(I); g.computeVertexNormals(); var N = Array.from(g.attributes.normal.array); for (i = 0; i < hp.position.count; i++) { P1.push(hp.position.getX(i), hp.position.getY(i), hp.position.getZ(i)); N.push(hp.normal.getX(i), hp.normal.getY(i), hp.normal.getZ(i)); C.push(hp.color.getX(i), hp.color.getY(i), hp.color.getZ(i)); } for (i = 0; i < h.index.count; i++) I.push(b + h.index.getX(i));
    g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P1, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); set('chilaba', g);
    set('manga', parts([[new T.CylinderGeometry(.075, .115, .5, 12, 1, true), 0, -.24, 0, '#eadfc6'], [new T.CylinderGeometry(.116, .118, .035, 12, 1, true), 0, -.475, 0, '#8d6a45'], [bola(.078, .08, .078), 0, 0, 0, '#eadfc6']]));
  })();
  // bata de flores con toquilla, y moño con gafas
  (function () { var L = [[new T.CylinderGeometry(.2, .27, .62, 18, 1, true).scale(1, 1, .78), 0, .72, 0, '#4a3f5c'], [new T.CylinderGeometry(.16, .2, .4, 18, 1, true).scale(1.06, 1, .76), 0, 1.2, 0, '#4a3f5c'], [new T.CylinderGeometry(.1, .255, .27, 18, 1, true).scale(1, 1, .78), 0, 1.345, 0, '#8f5a6c'], [bola(.075, .04, .13), -.085, .05, .05, '#b0484f'], [bola(.075, .04, .13), .085, .05, .05, '#b0484f']]; for (var i = 0; i < 44; i++) { var a = i * 2.4, y = .45 + i % 11 * .068, r = y < 1.03 ? .27 - (y - .41) * .113 + .004 : .2; L.push([bola(.017, .017, .017), Math.sin(a) * r, y, Math.cos(a) * r * .78, i % 3 ? '#e3a9b8' : '#f0e2b0']); } set('bata', parts(L)); })();
  set('mono', parts([[bola(.07, .062, .07), 0, 1.755, -.07, '#f1efea'], [bola(.108, .09, .1), 0, 1.668, -.02, '#e6e3dc'], [new T.TorusGeometry(.027, .005, 6, 14), -.037, 1.627, .119, '#3a3230'], [new T.TorusGeometry(.027, .005, 6, 14), .037, 1.627, .119, '#3a3230'], [bola(.012, .004, .004), 0, 1.63, .122, '#3a3230']]));
  // Juanvi: calvo con pelo blanco a los lados y cinta de deportista
  set('juanvi', parts([[bola(.03, .042, .062), -.094, 1.612, -.022, '#f7f7f4'], [bola(.03, .042, .062), .094, 1.612, -.022, '#f7f7f4'], [bola(.086, .04, .034), 0, 1.6, -.096, '#f7f7f4'], [bola(.024, .008, .012), -.036, 1.654, .106, '#f7f7f4'], [bola(.024, .008, .012), .036, 1.654, .106, '#f7f7f4'], [new T.CylinderGeometry(.117, .119, .04, 26, 1, true).scale(.92, 1, 1.03), 0, 1.69, .004, '#d8283a'], [new T.CylinderGeometry(.1192, .1198, .011, 26, 1, true).scale(.92, 1, 1.03), 0, 1.69, .004, '#ffffff'], [bola(.018, .018, .014), 0, 1.688, -.124, '#d8283a'], [new T.BoxGeometry(.018, .075, .008), -.016, 1.645, -.13, '#d8283a'], [new T.BoxGeometry(.018, .065, .008), .016, 1.65, -.13, '#d8283a']]));
  // barba con bigote y patillas; el color lo pone el pelo de cada uno
  function bola(x, y, z) { return new T.SphereGeometry(1, 10, 8).scale(x, y, z); }
  set('barba', parts([[bola(.076, .068, .066), 0, 1.515, .047, '#ffffff'], [bola(.046, .05, .042), 0, 1.468, .072, '#ffffff'], [bola(.04, .012, .02), 0, 1.572, .108, '#ffffff'], [bola(.017, .055, .035), -.083, 1.565, .03, '#ffffff'], [bola(.017, .055, .035), .083, 1.565, .03, '#ffffff']]));
  // camiseta del Trangol: estampado curvo en pecho y espalda, pegado al torso
  (function () {
    var pf = [[1.13, .152], [1.2, .158], [1.32, .178], [1.37, .174]], p = [], u = [], c = [], ix = [], n = 8, r = function (y) { for (var i = 1; i < pf.length; i++) if (y <= pf[i][0]) { var a = pf[i - 1], b = pf[i]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); } return pf[3][1]; };
    [0, 1].forEach(function (back) { var o = p.length / 3; for (var j = 0; j < 4; j++) for (var i = 0; i <= n; i++) { var y = 1.17 + j * .06, t = (i / n - .5) * 1.7 + back * Math.PI, R = r(y) + .005; p.push(Math.sin(t) * R, y, Math.cos(t) * R * .66); u.push(i / n, j / 3); c.push(1, 1, 1); if (i < n && j < 3) { var q = o + j * (n + 1) + i; ix.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1); } } });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); set('camiseta', g);
    var m = ACC.camiseta.m.material; m.map = tex(canvas(256, 192, function (g) { g.fillStyle = '#17363d'; g.fillRect(0, 0, 256, 192); g.textAlign = 'center'; g.fillStyle = '#ffe6b5'; g.font = '700 24px sans-serif'; g.fillText('CHIRINGUITO', 128, 58); g.font = '900 52px sans-serif'; g.fillText('TRANGOL', 128, 112, 236); g.fillRect(30, 126, 196, 5); g.font = '700 24px sans-serif'; g.fillText('DAIMÚS', 128, 160); })); m.polygonOffset = true; m.polygonOffsetFactor = -1; ACC.camiseta.m.castShadow = false;
  })();
  var P = [], N = [], I = [], sp = new T.SphereGeometry(1, 9, 7); [[0, 1.78, -.02, .17], [-.12, 1.7, -.04, .13], [.12, 1.7, -.04, .13], [-.14, 1.54, -.06, .11], [.14, 1.54, -.06, .11], [0, 1.6, -.13, .16], [0, 1.9, -.03, .11]].forEach(function (s) { var o = P.length / 3, a = sp.attributes.position, n = sp.attributes.normal; for (var i = 0; i < a.count; i++) { P.push(a.getX(i) * s[3] + s[0], a.getY(i) * s[3] + s[1], a.getZ(i) * s[3] + s[2]); N.push(n.getX(i), n.getY(i), n.getZ(i)); } for (i = 0; i < sp.index.count; i++) I.push(o + sp.index.getX(i)); }); var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); set('peluca', white(g));
}
var am = new T.Matrix4(), am2 = new T.Matrix4();
function accDraw(p) { for (var i = 0; i < p.acc.length; i++) { var k = p.acc[i], A1 = ACC[k[0]]; if (A1.n >= ACN) continue; am.copy(mm); if (k[0] === 'abanico') { var a = p.arm; am2.makeRotationZ(Math.sin(p.ph * 1.6) * .5); am2.setPosition(.212, 1.36 - .58 * Math.cos(a), .58 * Math.sin(a) + .03); am.multiply(am2); } if (k[0] === 'botella') { var bd = p.arm > 9, ba = bd ? p.arm - 10 : p.arm; am2.makeRotationX(-.15 - (bd ? Math.max(0, ba - .7) * 1.25 : 0)); am2.setPosition(bd ? -.23 : .23, 1.38 - .58 * Math.cos(ba), .58 * Math.sin(ba) + .05); am.multiply(am2); } if (k[0] === 'manga') { var mw = Math.sin(p.ph) * clamp(p.sp * .22, 0, .95) * .8; for (var ms = -1; ms < 2; ms += 2) { am.copy(mm); am2.makeRotationX(ms * mw - p.arm); am2.setPosition(ms * .2, 1.36, 0); am.multiply(am2); A1.m.setMatrixAt(A1.n, am); A1.m.setColorAt(A1.n++, WHT); } continue; } if (k[0] === 'baston') { var e = p.arm; am2.makeRotationX(-e); am2.setPosition(.23, 1.36 - .56 * Math.cos(e), .56 * Math.sin(e) + .05); am.multiply(am2); } A1.m.setMatrixAt(A1.n, am); A1.m.setColorAt(A1.n, k[1] || WHT); A1.n++; } }
var WHT = new T.Color(1, 1, 1);
function accEnd() { for (var k in ACC) { var a = ACC[k]; a.m.count = a.n; a.m.visible = a.n > 0; a.m.instanceMatrix.needsUpdate = true; if (a.m.instanceColor) a.m.instanceColor.needsUpdate = true; a.n = 0; } }
function clubAI(p, dt) {
  var o = W.arena, t = p.t0 = (p.t0 || 0) + dt, q;
  if (p.act === 'dance') { q = o.at(p.u + Math.sin(t * 1.1 + p.k) * .22, p.b + Math.cos(t * .9 + p.k) * .18); p.x = q[0]; p.z = q[1]; p.y = p.fl + Math.abs(Math.sin(t * 6.4 + p.k)) * .07; p.h = p.h0 + Math.sin(t * 1.6 + p.k) * .9; p.sp = 1.3; p.arm = 1.5 + Math.sin(t * 3.2 + p.k) * 1.1; }
  else if (p.act === 'chat') { q = o.at(p.u, p.b); p.x = q[0]; p.z = q[1]; p.y = p.fl; p.h = p.h0 + Math.sin(t * .7 + p.k) * .12; p.sp = 0; p.arm = Math.max(0, Math.sin(t * 1.3 + p.k)) * .9; }
  else { // parejas de la mano: la segunda persona va pegada a la primera
    if (p.mate) { var m = p.mate, s = Math.sin(m.h), c = Math.cos(m.h); p.h = m.h; p.x = m.x + c * .47; p.z = m.z - s * .47; p.y = m.fl; p.sp = m.sp; p.arm = 0; p.ph = m.ph; return; }
    p.st = (p.st || 0) - dt; var g = p.way[p.wi]; q = o.at(g[0], g[1]); var dx = q[0] - p.x, dz = q[1] - p.z, d = Math.hypot(dx, dz); if (p.st > 0) { p.sp = 0; } else if (d < .3) { p.wi = (p.wi + 1) % p.way.length; if (Math.random() < .35) p.st = 2 + Math.random() * 4; } else { p.h += angDiff(Math.atan2(dx, dz), p.h) * Math.min(1, dt * 5); p.x += dx / d * 1.05 * dt; p.z += dz / d * 1.05 * dt; p.sp = 1.05; } p.y = p.fl; p.arm = 0;
  }
}
var clubOn = false;
A.club = function (dt, x, z, weak) {
  var o = W.arena, d = Math.hypot(x - o.ox, z - o.oz); if (clubOn && d > 135) { A.peds = A.peds.filter(function (p) { return p.ai !== 'club'; }); clubOn = false; } if (clubOn || d > 110) return; clubOn = true;
  var C = function (a) { return lin(a[Math.floor(Math.random() * a.length)]); }, U = o.H1, vivo = ['#ff4fa3', '#ffd23f', '#35c4c9', '#8f5bd6', '#ff6b35', '#fafafa', '#e02f5a', '#59c36a'], jean = ['#5b7fa8', '#2f3e52', '#f0ede4', '#d66ba0', '#22232a', '#c9b28a'], pelo = ['#2b1d16', '#5a3a22', '#ff5bb0', '#4bc6e8', '#d9c36a', '#8f8a86', '#7a3fc0', '#1a1614'], list = [];
  function add(u, b, fl, act, h, e) { var q = o.at(u, b), p = A.newPed({ x: q[0], z: q[1], y: fl, ai: 'club', keep: true, h: h, cSh: C(vivo), cPa: C(jean), cHa: C(pelo) }); p.u = u; p.b = b; p.fl = fl; p.act = act; p.h0 = h; p.k = Math.random() * 6; for (var k in e) p[k] = e[k]; list.push(p); return p; }
  function face(u, b, u2, b2) { var a = o.at(u, b), c = o.at(u2, b2); return Math.atan2(c[0] - a[0], c[1] - a[1]); }
  function duo(way, fl, a, b) { var p = add(way[0][0], way[0][1], fl, 'walk', 0, { way: way, wi: 1 }), q = add(way[0][0] + .5, way[0][1], fl, 'walk', 0, { mate: p }); if (a) p.acc = a; if (b) q.acc = b; p.sc = .98 + Math.random() * .06; q.sc = p.sc - .05 + Math.random() * .08; }
  // plaza: parejas paseando
  duo([[-9, 6], [6, 8], [12, 11], [-4, 9.2]], 0, [['banda']]); duo([[10, 3], [5, 7], [-8, 8], [-9, 2]], 0, null, [['capa']]); duo([[-6, 1], [-6, 7.6], [9, 7], [9, 1]], 0); if (!weak) duo([[11, 9], [-7, 9], [-3.5, 7.4], [8, 5]], 0, [['capa']], [['banda']]);
  // planta alta
  duo([[-3.6, 3], [3.6, 3.2], [4, -3], [-3.4, -3]], U, null, [['banda']]); if (!weak) duo([[-1, -7], [-1, -21], [3, -22], [-.6, -15]], U, [['banda']]);
  // drags con peluca, falda y abanico
  [[-1.2, -8, '#ff5bb0', '#c22a8a'], [2.9, -10.4, '#ffd23f', '#5a2fc0'], [2.6, 5, '#4bc6e8', '#e0245e']].forEach(function (g, i) { var p = add(g[0], g[1], i < 2 ? U : U, 'dance', face(g[0], g[1], g[0], 9), { acc: [['peluca', lin(g[2])], ['falda', lin(g[3])], ['abanico']], sc: 1.08 }); p.cHa = lin(g[2]); p.cSh = lin(g[3]); p.cPa = lin('#2a1a30'); });
  // pista de baile
  var n = weak ? 5 : 10; for (var i = 0; i < n; i++) { var u = .9 + (i % 4) * 1.55 + Math.random() * .4, b = -9.6 - Math.floor(i / 4) * 2 - Math.random() * .7, p = add(u, b, U, 'dance', Math.random() * 6); if (i % 4 === 0) p.acc = [['abanico']]; else if (i % 4 === 2) p.acc = [['capa']]; else if (i % 4 === 3) { p.cSh = p.cSk; p.acc = [['banda']]; } }
  // corrillos en las mesas altas y en la terraza
  [[-2, -16.5, U], [1.5, -18.2, U], [4.6, 1.2, U], [-8.5, 4, 0]].slice(0, weak ? 2 : 4).forEach(function (m, i) { for (var j = 0; j < 2 + i % 2; j++) { var a = j * 2.2 + i, u = m[0] + Math.cos(a) * .85, b = m[1] + Math.sin(a) * .85, p = add(u, b, m[2], 'chat', face(u, b, m[0], m[1])); if (j === 1) p.acc = [['banda']]; } });
};

// ---------- coches ----------
A.newCar = function (type, x, z, h, paint) {
  var K = TYPES[type]; paint = paint || (type === 'patrulla' ? '#f4f6f8' : PAINT[Math.floor(Math.random() * PAINT.length)]);
  var c = { type: type, K: K, x: x, z: z, y: 0, h: h, vx: 0, vz: 0, st: 0, spin: 0, roll: 0, pitch: 0, hp: 100, paint: paint, mode: 'idle', wr: 0, thr: 0, brk: 0 };
  c.m = new T.Mesh(carGeometry(type, paint), A.carMat); c.m.castShadow = true; c.m.receiveShadow = true; A.scene.add(c.m); A.cars.push(c); return c;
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
  if (imp > 3.5) { c.hp -= (imp - 2) * .34; if (c.onHit) c.onHit(imp); }
};
function trunkHit(x, z, r) { var L = W.trunks.at(x, z); for (var i = 0; i < L.length; i++) { var t = L[i], dx = x - t.x, dz = z - t.z, d = Math.hypot(dx, dz), R = r + t.r; if (d < R) { d = d || 1; return [dx / d, dz / d, dx / d * (R - d), dz / d * (R - d)]; } } return null; }
A.trunkHit = trunkHit;

// choques entre coches
function carCar(a, b, ev) {
  var ra = a.K.L / 2 - .8, rb = b.K.L / 2 - .8, dx0 = a.x - b.x, dz0 = a.z - b.z; if (dx0 * dx0 + dz0 * dz0 > 36) return;
  for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) {
    var ax = a.x + Math.sin(a.h) * ra * i, az = a.z + Math.cos(a.h) * ra * i, bx = b.x + Math.sin(b.h) * rb * j, bz = b.z + Math.cos(b.h) * rb * j, dx = ax - bx, dz = az - bz, d = Math.hypot(dx, dz), R = 1.82; if (d >= R || d < .01) continue;
    var nx = dx / d, nz = dz / d, p = (R - d) / 2; a.x += nx * p; a.z += nz * p; b.x -= nx * p; b.z -= nz * p;
    var rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (rel < 0) { var J = -rel * .62; a.vx += nx * J; a.vz += nz * J; b.vx -= nx * J; b.vz -= nz * J; a.spin += i * rel * .05 * (nx * Math.cos(a.h) - nz * Math.sin(a.h)); b.spin -= j * rel * .05 * (nx * Math.cos(b.h) - nz * Math.sin(b.h)); if (rel < -2.5) { a.hp += rel * .45; b.hp += rel * .45; ev(a, b, -rel); } }
  }
}

// ---------- tráfico ----------
function pickEdge(from, at) { var L = W.adj[at], c = []; for (var i = 0; i < L.length; i++) if (!L[i].wrong && L[i].to !== from) c.push(L[i]); if (!c.length) for (i = 0; i < L.length; i++) if (!L[i].wrong || L.length === 1) c.push(L[i]); return c[Math.floor(Math.random() * c.length)] || L[0]; }
A.setEdge = function (c, a, e) { c.a = a; c.e = e; c.s = 0; };
function lane(c, s) { var N = W.map.N, a = N[c.a], b = N[c.e.to], t = clamp(s / c.e.l, 0, 1), dx = (b[0] - a[0]) / c.e.l, dz = (b[1] - a[1]) / c.e.l, w = W.map.w[c.e.w], o = w && w.o ? .4 : w ? Math.min(1.7, w.w * .24) : 1.6; return [a[0] + (b[0] - a[0]) * t - dz * o, a[1] + (b[1] - a[1]) * t + dx * o]; }
A.traffic = function (c, dt, foes, spd) {
  if (c.hp <= 0) { A.drive(c, dt, 0, 0, true); return; }
  if (c.stun > 0) { c.stun -= dt; A.drive(c, dt, 0, 0, true); return; }
  var v = Math.max(0, A.speed(c)), look = 4.5 + v * .55, N = W.map.N, a = N[c.a], b = N[c.e.to], ex = (b[0] - a[0]) / c.e.l, ez = (b[1] - a[1]) / c.e.l; c.s = (c.x - a[0]) * ex + (c.z - a[1]) * ez;
  if (!c.nx) c.nx = pickEdge(c.a, c.e.to);
  if (c.s > c.e.l - 3.2) { var at = c.e.to; A.setEdge(c, at, c.nx); c.nx = pickEdge(c.a, c.e.to); c.s = 0; }
  var s = c.s + look, p; if (s > c.e.l) { p = lane({ a: c.e.to, e: c.nx }, Math.max(1.5, s - c.e.l)); } else p = lane(c, s);
  var want = Math.atan2(p[0] - c.x, p[1] - c.z), df = angDiff(want, c.h), w = W.map.w[c.e.w], tv = spd || (w && w.w > 9 ? 13 : 9.5) * c.mood; tv *= clamp(1.15 - Math.abs(df) * 1.2, .28, 1); if (c.e.l - c.s < 13 && W.adj[c.e.to].length > 2) tv = Math.min(tv, spd ? spd * .62 : 6.2);
  // frenar ante lo que haya delante
  if (!spd) { var fx = Math.sin(c.h), fz = Math.cos(c.h); for (var i = 0; i < foes.length; i++) { var o = foes[i]; if (o === c || o.hide) continue; var dx = o.x - c.x, dz = o.z - c.z, f = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx); if (f > 0 && f < 6 + v * 1.1 && l < (o.K ? 1.75 : 1.4)) { var head = o.K && Math.cos(o.h - c.h) < -.3; if (!head || l < 1.1) { tv = Math.min(tv, Math.max(o.K && o !== A.pcar && c.stuck2 > 0 ? 3 : 0, (f - (o.K ? 5.6 : 3.8)) * .9)); if (!o.K || o === A.pcar) c.wait = (c.wait || 0) + dt; } } } if (c.wait > 2.4 && tv < 1) { c.honk = true; c.wait = -3; } }
  if (tv < .7 && !spd) { c.stuck = (c.stuck || 0) + dt; } else c.stuck = 0;
  if (c.stuck > 5 + c.mood * 3) { c.stuck2 = 3; c.stuck = 0; c.jams = (c.jams || 0) + 1; } if (c.stuck2 > 0) c.stuck2 -= dt; if (v > 5) c.jams = 0;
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
  if (p.fall > 0) { p.ft -= dt; if (p.ft > 0) { p.fall = Math.min(1, p.fall + dt * 5); p.x += p.kx * dt; p.z += p.kz * dt; p.kx *= 1 - 3 * dt; p.kz *= 1 - 3 * dt; var h = W.pushY(p.x, p.z, .4, p.y); p.x = h.x; p.z = h.z; } else { p.fall -= dt * 1.4; if (p.fall <= 0) { p.fall = 0; p.fear = 6; } } p.sp = 0; p.y = Math.max(W.height(p.x, p.z), W.deck(p.x, p.z, p.y)); return; }
  if (p.ai === 'star') return;
  if (p.hold > 0) { p.hold -= dt; p.sp = 0; var pl = A.player; p.h += angDiff(Math.atan2(pl.x - p.x, pl.z - p.z), p.h) * Math.min(1, dt * 8); p.arm = Math.max(0, Math.sin(p.hold * 9 + performance.now() * .004)) * .9; return; }
  var tx, tz, sp = 0, i;
  for (i = 0; i < cars.length; i++) { var c = cars[i], dx = p.x - c.x, dz = p.z - c.z, v = Math.hypot(c.vx, c.vz); if (v < 4 || dx * dx + dz * dz > 260) continue; var f = (dx * c.vx + dz * c.vz) / v, l = (dx * c.vz - dz * c.vx) / v; if (f > 0 && f < 3 + v * .75 && Math.abs(l) < 1.7) { p.dodge = .55; var s = l >= 0 ? 1 : -1; p.dx = c.vz / v * s; p.dz = -c.vx / v * s; } }
  if (p.dodge > 0) { p.dodge -= dt; p.x += p.dx * 5 * dt; p.z += p.dz * 5 * dt; p.h = Math.atan2(p.dx, p.dz); p.sp = 5; p.arm = .6; }
  else if (p.ai === 'walk') { var fa = p.fear > 0 ? 3.4 : 1; if (p.fear > 0) p.fear -= dt; p.arm = 0; p.s += p.dir * p.pace * fa * dt; if (p.s > p.w.len - 1.5 || p.s < 1.5) { p.dir *= -1; p.s = clamp(p.s, 1.5, p.w.len - 1.5); } var q = W.wayAt(p.w, p.s); tx = q.x - q.dz * p.o; tz = q.z + q.dx * p.o; var d = Math.hypot(tx - p.x, tz - p.z); sp = Math.min(d / dt, p.pace * fa * 1.3); if (d > .02) { p.x += (tx - p.x) / d * sp * dt; p.z += (tz - p.z) / d * sp * dt; p.h += angDiff(Math.atan2(tx - p.x, tz - p.z), p.h) * Math.min(1, dt * 7); } p.sp = p.pace * fa; }
  else if (p.ai === 'beach') { p.tm = (p.tm || 0) - dt; if (p.tm < 0) { p.tm = 2 + Math.random() * 7; p.go = Math.random() < .6; p.th = Math.random() * 6.283; } if (p.go) { var nx = p.x + Math.sin(p.th) * dt * 1.1, nz = p.z + Math.cos(p.th) * dt * 1.1; if (W.ground(nx, nz) === 3 && W.height(nx, nz) > W.SEA - .1) { p.x = nx; p.z = nz; p.h += angDiff(p.th, p.h) * Math.min(1, dt * 5); p.sp = 1.1; } else { p.th += 2; p.sp = 0; } } else p.sp = 0; }
  else if (p.ai === 'race') p.sp = 0;
  else if (p.ai === 'club') return clubAI(p, dt);
  var h2 = W.push(p.x, p.z, .35); p.x = h2.x; p.z = h2.z; p.y = W.height(p.x, p.z);
};

// ---------- paso global ----------
A.collide = function (ev) { for (var i = 0; i < A.cars.length; i++) for (var j = i + 1; j < A.cars.length; j++) carCar(A.cars[i], A.cars[j], ev.crash); for (i = 0; i < A.cars.length; i++) { var c = A.cars[i], v = Math.hypot(c.vx, c.vz); if (v < 3) continue; for (j = 0; j < A.peds.length; j++) { var p = A.peds[j]; if (p.hide || p.fall > 0 || p.safe || p.y > 1.4) continue; var dx = p.x - c.x, dz = p.z - c.z; if (dx * dx + dz * dz > 12) continue; var f = dx * Math.sin(c.h) + dz * Math.cos(c.h), l = dx * Math.cos(c.h) - dz * Math.sin(c.h); if (Math.abs(f) < c.K.L / 2 + .2 && Math.abs(l) < c.K.w / 2 + .22) { p.fall = .15; p.ft = 1.6; p.kx = c.vx * .75; p.kz = c.vz * .75; p.dodge = 0; ev.bump(c, p, v); } } } };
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
  for (i = 0; i < A.peds.length && bn < 140; i++) { var p = A.peds[i]; if (p.hide || p.swim) continue; mm.makeScale(.85, 1, .85); mm.setPosition(p.x, Math.max(W.height(p.x, p.z), W.deck(p.x, p.z, p.y)) + .125, p.z); A.blobs.setMatrixAt(bn++, mm); }
  A.wheels.count = wn; A.wheels.instanceMatrix.needsUpdate = true; A.blobs.count = bn; A.blobs.instanceMatrix.needsUpdate = true; A.beams.count = hn; A.beams.instanceMatrix.needsUpdate = true; A.beams.visible = night > .25; A.glows.geometry.setDrawRange(0, gn); G.position.needsUpdate = G.color.needsUpdate = true;
  drawPeds(dt);
};
