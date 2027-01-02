o=open('site_v1/js/world.js').read()
def cut(a,b): i=o.index(a);return o[i:o.index(b,i)]
sea=cut("  W.seaU = {","  // --- calles\n")
ways=cut("  var wg = W.wgrid","  var cAsp = lin")
terr=cut("  W.locs.forEach(function (l) { if (l.k !== 'rest'","\n  // --- mallas por bloque").replace("trunk(x, z, .55); put2++;","trunk(x, z, .55); put2++;")
rest=cut("  // montañas al oeste","  // --- minimapa")
b=open('build.js').read().replace('//SEA//',sea).replace('//WAYS//',ways).replace('//TERR//',terr).replace('//REST//',rest).replace('//ROJO//',open('rojo.js').read()).replace('//SALOBRE//',open('salobre.js').read()).replace('//PORTAL//',open('portal.js').read()).replace('//BARCA//',open('barca.js').read()).replace('//NOBAR//',open('nobar.js').read()).replace('//HORAS24//',open('horas24.js').read())
b=b.replace("cMetal), cEnd","cMetal)")
i=o.index("function facades()");j=o.index("// ---------- suelo: tipos");k=o.index("// ---------- construcción ----------");l=o.index("function glow(rgb)")
s=o[:i]+o[j:k]+b+o[l:]
# altura del agua, rótulos y niebla
s=s.replace("var GCOL = ['#cbbfae', '#86a653', '#a9a35a', '#ecd6a3', '#d9c391', '#d8c3b2', '#3f8f78', '#8f8c89'];\n","")
s=s.replace("1.45 * (y > 4 ? 1 : .12)",".14").replace("onWall(o, idx['b' + o.n], tall ? 1.7 : 1, tall ? o.h - 2.6 : Math.max(2.4, o.h - 1.5))","onWall(o, idx['b' + o.n], tall ? 1.15 : .8, tall ? o.h - .55 : Math.max(2.3, o.h - 1))")
s=s.replace("c.left = c.bottom = -62; c.right = c.top = 62;","c.left = c.bottom = -78; c.right = c.top = 78;").replace("mapSize.set(1536, 1536)","mapSize.set(2048, 2048)")
s=s.replace("W.nightMats.forEach(function (m) { m.emissiveIntensity = night * .85; });","W.facU.nt.value = night; if (W.rojoN) { W.rojoN.visible = night > .05; W.rojoN.material.opacity = night; }")
# cielo y luz más naturales
s=s.replace("[8.5, '#3579c4', '#cfe0e6', '#fff0d8', 1.15, .66], [13, '#2a70c2', '#c3dfec', '#fff8ea', 1.3, .72], [17.8, '#3673b8', '#e3dcc6', '#ffe2b0', 1.2, .64]","[8.5, '#3f78b4', '#c9d6dc', '#ffe9cc', 1.75, .62], [13, '#356fb0', '#c2d5df', '#fff3e0', 2.0, .7], [17.8, '#40719f', '#d9d0bd', '#ffdba6', 1.75, .6]")
i=s.index("W.update = function");s=s[:i]+"""W.update = function (px, pz, far) {
  for (var i = 0; i < W.chunks.length; i++) { var c = W.chunks[i]; c.visible = Math.hypot(c.userData.x - px, c.userData.z - pz) < far + 110; }
  var tf = Math.min(far, W.lowVeg ? 210 : 380); for (i = 0; i < W.veg.length; i++) { var v = W.veg[i], d = Math.hypot(v[0] - px, v[1] - pz); v[2].visible = d < (v[2].userData.k === 'tuft' ? 170 : v[2].userData.k === 'palm' ? far : tf) + 60; }
  // hierba cercana
  var gx = Math.floor(px / 5), gz = Math.floor(pz / 5);
  if (gx !== W.ggx || gz !== W.ggz) {
    W.ggx = gx; W.ggz = gz; var n = 0, m = new T.Matrix4(), q = new T.Quaternion(), u = new T.Vector3(0, 1, 0), C = new T.Color(), S = 1.7, rad = W.lowVeg ? 9 : 16;
    for (var a = -rad; a <= rad && n < 700; a++) for (var b = -rad; b <= rad && n < 700; b++) { var ix = Math.round(px / S) + a, iz = Math.round(pz / S) + b, h = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5; h -= Math.floor(h); var h2 = (h * 57.3) % 1, x = (ix + h - .5) * S, z = (iz + h2 - .5) * S, p = W.photo(x, z); if (2 * p[1] - p[0] - p[2] < 9 || W.ground(x, z) > 2) continue; var w = W.nearWay(x, z); if (w && w.d < w.w.w / 2 + 2.6 || W.blocked(x, z)) continue; var sc = .45 + h * .6; m.compose(new T.Vector3(x, 0, z), q.setFromAxisAngle(u, h * 6), new T.Vector3(sc, sc * (.6 + h2 * .7), sc)); W.grass.setMatrixAt(n, m); C.setRGB(clamp(p[0] / 118, .4, 1), clamp(p[1] / 112, .5, 1.1), clamp(p[2] / 125, .35, .9)); W.grass.setColorAt(n++, C); }
    W.grass.count = n; W.grass.instanceMatrix.needsUpdate = true; W.grass.instanceColor.needsUpdate = true;
  }
"""+s[s.index("  if (W.night > .02 && --poolT"):]
s=s.replace("if (2 * p[1] - p[0] - p[2] < 9 ||","if (2 * p[1] - p[0] - p[2] < 9 || p[2] > p[1] - 6 ||");s=s.replace("c = lin('#39505a'), w = lin('#fff3d6')","c = lin('#7d8488'), w = lin('#fff3d6')");s=s.replace("'#40719f', '#d9d0bd'","'#3d74ac', '#d3d3cb'");s=s.replace("'#1c2a58', '#a35a6c'","'#1b2a55', '#77586c'");a="var N = W.map.N, s = W.nearNode(ax, az), e = W.nearNode(bx, bz), dist = {}, prev = {}, open = [[0, s]]; dist[s] = 0;"
assert a in s
s=s.replace(a,"""var N = W.map.N, e = W.nearNode(bx, bz), dist = {}, prev = {}, open = [], be = null, bd = 1e9;
  // se parte del tramo de calle más cercano, no del cruce más cercano
  W.map.E.forEach(function (q) { var p = N[q[0]], r = N[q[1]], dx = r[0] - p[0], dz = r[1] - p[1], t = clamp(((ax - p[0]) * dx + (az - p[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(p[0] + dx * t - ax, p[1] + dz * t - az); if (d < bd) { bd = d; be = q; } });
  [0, 1].forEach(function (k) { var n = be[k], d = Math.hypot(N[n][0] - ax, N[n][1] - az) * (be[2] && !k ? 3 : 1); dist[n] = d; open.push([d + Math.hypot(N[n][0] - N[e][0], N[n][1] - N[e][1]), n]); });""")
open('site/js/world.js','w').write(s)
a=open('site_v1/js/actors.js').read()
a=a.replace("A.carMat = new T.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x555555 });","""var face = function (k) { return canvas(64, 64, function (g) { var q = g.createLinearGradient(0, 0, 0, 64); if (k === 'u') { g.fillStyle = '#6f9cc8'; } else if (k === 'd') g.fillStyle = '#57534e'; else { q.addColorStop(0, '#6f9cc8'); q.addColorStop(.47, '#dfe7ea'); q.addColorStop(.5, '#8b8377'); q.addColorStop(1, '#57534e'); g.fillStyle = q; } g.fillRect(0, 0, 64, 64); if (k === 's') for (var i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#b8ab98' : '#8e8a84'; g.fillRect(i * 10, 20 + (i * 7) % 9, 7, 14); } }); };
  A.env = new T.CubeTexture([face('s'), face('s'), face('u'), face('d'), face('s'), face('s')]); A.env.encoding = T.sRGBEncoding; A.env.needsUpdate = true;
  A.carMat = new T.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x666666, envMap: A.env, combine: T.MixOperation, reflectivity: .2 });""")
a=a.replace("o = w && w.o ? .4 : w ? Math.min(1.9, w.w * .24) : 1.7","o = w && w.o ? .4 : w ? Math.min(1.7, w.w * .24) : 1.6")
i=a.index("  add(sph, 0, 1.6, .01");j=a.index("  var g = new T.InstancedBufferGeometry()")
a=a[:i]+'''  function lat(pts, n) { return new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), n || 14); }
  add(sph, 0, 1.61, .012, 0, 0, .092, .125, .108); add(sph, 0, 1.545, .035, 0, 0, .066, .062, .07); add(sph, 0, 1.6, .118, 0, 0, .014, .024, .018);[-1, 1].forEach(function (s) { add(sph, s * .094, 1.6, 0, 0, 0, .014, .03, .02); add(sph, s * .036, 1.628, .104, 0, 4, .011, .008, .008); });
  add(sph, 0, 1.655, -.016, 0, 3, .102, .1, .112); add(sph, 0, 1.6, -.045, 0, 3, .096, .09, .078); add(lat([[.052, 1.42], [.047, 1.5], [.05, 1.55]], 10), 0, 0, 0, 0, 0);
  add(lat([[.001, .9], [.15, .9], [.156, .97], [.146, 1.08], [.158, 1.2], [.178, 1.32], [.172, 1.39], [.12, 1.435], [.058, 1.45], [.05, 1.445]], 16), 0, 0, 0, 0, 1, 1, 1, .64);
  add(lat([[.001, .8], [.1, .8], [.15, .86], [.152, .95]], 14), 0, 0, 0, 0, 2, 1, 1, .68);
  [-1, 1].forEach(function (s, i) { add(lat([[.05, .09], [.054, .3], [.064, .48], [.08, .68], [.088, .86], [.06, .92]], 10), s * .08, 0, 0, 1 + i, 2, 1, 1, 1.06); add(sph, s * .082, .055, .045, 1 + i, 4, .048, .05, .125); add(sph, s * .082, .02, .045, 1 + i, 3, .052, .022, .132); add(sph, s * .188, 1.345, 0, 3 + i, 1, .062, .07, .066); add(lat([[.05, 1.12], [.057, 1.13], [.058, 1.25], [.056, 1.36]], 10), s * .206, 0, 0, 3 + i, 1); add(lat([[.024, .82], [.033, .95], [.038, 1.06], [.043, 1.2]], 8), s * .21, 0, 0, 3 + i, 0); add(sph, s * .212, .775, .008, 3 + i, 0, .027, .055, .038); });
'''+a[j:]
a=a.replace("if (p.hide && !st) continue;","if (p.hide && !st || p.ghost) continue;")
a=a.replace('(imp - 2) * .6','(imp - 2) * .34').replace('a.hp += rel * .8; b.hp += rel * .8','a.hp += rel * .45; b.hp += rel * .45')
q="tv = Math.min(tv, Math.max(0, (f - (o.K ? 5.6 : 3.8)) * .9));"
assert q in a
a=a.replace(q,"tv = Math.min(tv, Math.max(o.K && o !== A.pcar && c.stuck2 > 0 ? 3 : 0, (f - (o.K ? 5.6 : 3.8)) * .9));")
q="  var dv = tv - v; A.drive(c"
assert q in a
a=a.replace(q,"  if (c.stuck > 5 + c.mood * 3) { c.stuck2 = 3; c.stuck = 0; c.jams = (c.jams || 0) + 1; } if (c.stuck2 > 0) c.stuck2 -= dt; if (v > 5) c.jams = 0;\n"+q)
open('site/js/actors.js','w').write(a)
g=open('site_v1/js/game.js').read()
i=g.index("  var img = new Image(), map = null");j=g.index("  window.addEventListener('resize', size); size();")
g=g[:i]+"""  if (!renderer.capabilities.isWebGL2) return fatal('Este navegador es demasiado antiguo: hace falta WebGL 2 (iOS 15 o posterior, o un Chrome o Firefox actual).');
  var bad = function () { fatal('No se ha podido cargar el mapa. Recarga la página.'); }, got = 0;
  function pic(u) { return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { got++; $('fill').style.width = got * 4 + '%'; ok(im); }; im.onerror = no; im.src = u; }); }
  fetch('map.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (m) { return Promise.all([pic('ground.png')].concat(m.ot.map(function (t) { return pic('o/' + t + '.jpg'); }))).then(function (L) { var tl = {}; m.ot.forEach(function (t, i) { tl[t] = L[i + 1]; }); step(function () { W.build(m, L[0], tl, scene, ready, function (p) { $('fill').style.width = 56 + p * 44 + '%'; }); }); }); }).catch(function (e) { if (window.console) console.error(e); bad(); });
"""+g[j:]
g=g.replace("renderer.toneMappingExposure = 1.12","renderer.toneMappingExposure = .92").replace("W.sun.castShadow = sh;","W.sun.castShadow = sh; W.lowVeg = low || G.weak;")
g=g.replace("shake *= 1 - 5 * dt; cam","P.ghost = !c && cdist < 1.5; shake *= 1 - 5 * dt; cam").replace("renderer.shadowMap.type = T.PCFShadowMap","renderer.shadowMap.type = T.PCFSoftShadowMap")
g=g.replace("ok = Math.max(1, s - .7)","ok = Math.max(.6, s - .6)")
g=g.replace("tienes tres minutos","tienes cuatro minutos").replace("G.timer = 180; this.set","G.timer = 240; this.set").replace("h = W.push(h.x, h.z, 1.2); q.position","var hx = p[0], hz = p[1]; for (var k = 0; k < 90 && (W.blocked(hx, hz) || W.push(hx, hz, 1).on); k++) { hx = p[0] + Math.cos(k * 2.4) * k * .4; hz = p[1] + Math.sin(k * 2.4) * k * .4; } h = { x: hx, z: hz }; q.position")
g=g.replace('c.stuck > 14 && d > 50','c.jams > 2 && d > 45')
open('site/js/game.js','w').write(g)
h=open('site_v1/index.html').read()
i=h.index("<small>Juego original.");j=h.index("</small>",i)
h=h[:i]+"""<small>Juego original. Calles y nombres: <a href="https://www.openstreetmap.org/copyright">© colaboradores de OpenStreetMap</a>. Plantas y alturas: Dirección General del Catastro. Foto aérea: PNOA CC BY 4.0 <a href="https://www.scne.es">scne.es</a>, modificada. Las fachadas son una recreación. Personajes e historia ficticios, sin relación con los negocios del lugar."""+h[j:]
open('site/index.html','w').write(h)
# ===== tercera versión: locales con carta y efecto de las cervezas =====
def P(f,L):
    s=open(f).read()
    for a,c in L:
        assert a in s,(f,a[:80]);s=s.replace(a,c,1)
    open(f,'w').write(s)
P('site/js/world.js',[("map.loc.forEach(function (l) { var k = idx['l' + l[0]], best","map.loc.forEach(function (l) { if (W.special[l[0]]) return W.special[l[0]](plate, idx['l' + l[0]], l); var k = idx['l' + l[0]], best"),
 ("info: ['#e0a11b'","bar: ['#4a3323', '#ffe6b5'], info: ['#e0a11b'"),
 ("lp.push(l[0], 5.6, l[1])","lp.push(l[0], l[2] || 5.6, l[1])"),
 ("n[1]] || skin[0];","n[1]] || skin[0]; if (n[0] === 'Casa Carmen') s = ['#dcc49a', '#4b3a26'];")])
g=open('site/js/game.js').read()
i=g.index("else W.locs.forEach(function (l) { if ((l.k === 'gel'");
g=g[:i]+"else W.locs.forEach(function (l) { if (l.m) { if ((l.t || []).some(function (q) { return Math.hypot(q[0] - x, q[1] - z) < 5; })) G.actn = { k: 'carta', t: l.m[0].n + ' ' + l.m[0].p + ' €', t2: l.m[1].n + ' ' + l.m[1].p + ' €', m: l.m }; return; } if ("+g[i+len("else W.locs.forEach(function (l) { if ("):]
open('site/js/game.js','w').write(g)
P('site/js/game.js',[
 ("function act() {","""function act(two) {
  if (two && (!G.actn || !G.actn.t2)) return;"""),
 ("  else if (a.k === 'shop')","""  else if (a.k === 'carta') { var it = a.m[two ? 1 : 0]; if (G.cash < it.p) return toast('No te llega', 'Cuesta ' + it.p + ' €', 2); if (it.h && G.energy >= 99) return toast('Tienes la salud al máximo', 'Guárdate ' + (it.n === 'Kikos' ? 'los kikos' : 'las tellinas') + ' para luego', 2.2); G.cash -= it.p; save(); if (it.h) { G.energy = Math.min(100, G.energy + it.h); Snd.ding(); toast(it.n, '+' + it.h + ' de salud', 2.4); } else beer(it.n); }
  else if (a.k === 'shop')"""),
 ("// carreras de taxi","""// Alhambras y Mahous suman en la misma cuenta: a partir de la sexta, un minuto de controles locos
var DRUNK = 60, LIMIT = 5;
function beer(n) { G.beers = (G.beers || 0) + 1; G.sip = .9; Snd.door(); if (G.beers > LIMIT) { G.beers = 0; G.drunk = DRUNK; toast('Una más de la cuenta', 'Los controles van a su aire durante un minuto', 4); Snd.lose(); } else toast(n, 'Llevas ' + G.beers + (G.beers === LIMIT ? '. Con la próxima se te va a ir la mano' : ' de ' + LIMIT), 2.4); }
// devuelve la entrada [x, y] deformada
function woozy(x, y) { var t = G.t, a = Math.sin(t * 1.25) * 1.5 + Math.sin(t * .53 + 1) * 1.7, k = Math.min(1, G.drunk / 4), c = Math.cos(a * k), s = Math.sin(a * k); return [clamp(x * c - y * s + Math.sin(t * 2.1) * .28 * k, -1, 1), clamp(x * s + y * c + Math.cos(t * 1.7) * .2 * k, -1, 1)]; }
function drunkTick(dt) { if (G.sip > 0) { G.sip -= dt; P.arm = G.sip > 0 ? 2.1 : 0; } if (!(G.drunk > 0)) return; G.drunk -= dt; var s = Math.max(0, Math.ceil(G.drunk)); $('drk').className = 'on'; $('drk').textContent = 'Contentillo · ' + s + ' s'; if (G.drunk <= 0) { G.drunk = 0; $('drk').className = ''; toast('Ya se te ha pasado', 'Bebe agua', 2.6); } }
// carreras de taxi"""),
 ("if (G.talk || l < .12) l = 0;","if (G.drunk > 0) { var wz = woozy(ix, iy); ix = wz[0]; iy = wz[1]; l = Math.hypot(ix, iy); } if (G.talk || l < .12) l = 0;"),
 ("if (G.talk) { thr = 0; hand = true; }","if (G.drunk > 0) { var wz = woozy(-steer, thr); steer = clamp(-wz[0] * 1.2, -1, 1); thr = clamp(wz[1], -1, 1); } if (G.talk) { thr = 0; hand = true; }"),
 ("cam.lookAt(ct);","cam.lookAt(ct); if (G.drunk > 0) { var dk = Math.min(1, G.drunk / 4); cam.rotateZ(Math.sin(G.t * 1.1) * .17 * dk); cam.rotateY(Math.sin(G.t * .8 + 2) * .09 * dk); }"),
 ("pagesTick(x, z);","pagesTick(x, z); drunkTick(dt);"),
 ("if (k === 'e' || k === 'enter') act();","if (k === 'e' || k === 'enter') act(); if (k === 'q') act(true);"),
 ("tap('bact', act);","tap('bact', function () { act(); }); tap('bact2', function () { act(true); });"),
 ("if (G.actn) $('bact').textContent = G.actn.t;","if (G.actn) $('bact').textContent = G.actn.t; $('bact2').style.display = G.actn && G.actn.t2 ? '' : 'none'; if (G.actn && G.actn.t2) $('bact2').textContent = G.actn.t2;"),
 ("G.actn ? 'E · ' + G.actn.t :","G.actn ? 'E · ' + G.actn.t + (G.actn.t2 ? '     Q · ' + G.actn.t2 : '') :"),
 ("if (l.k !== 'rest'","if (l.k !== 'rest'") if "if (l.k !== 'rest'" in open('site/js/game.js').read() else ("l.k === 'rest' ? '#b5402b'","l.k === 'rest' || l.k === 'bar' ? '#b5402b'")])
h=open('site/index.html').read()
h=h.replace('<button id="bcar" style="display:none">Subir</button>','<button id="bact2" style="display:none"></button><button id="bcar" style="display:none">Subir</button>').replace('<div id="obj"></div></div>','<div id="obj"></div><div id="drk"></div></div>')
h=h.replace("#obj,#tim{display:none}","#obj,#tim,#drk{display:none}#drk.on{display:block;background:#2f7d45;border-radius:11px;padding:6px 13px;font-size:14px;font-weight:700}#ctx #bact2{background:#2f7d45;box-shadow:0 4px 0 #1b4f2a}")
open('site/index.html','w').write(h)
P('site/js/game.js',[("thrIn = thr > 0;","""thrIn = thr > 0;
    // coche encajado: tras unos segundos acelerando sin moverse, vuelve a la calle
    if (thr && !G.talk && !(G.cd > 0) && Math.abs(A.speed(c)) < 1.2 && c.hp > 0) { G.stk = (G.stk || 0) + dt; if (G.stk > 3) { G.stk = 0; var rw = W.nearWay(c.x, c.z, true); if (rw) { var hh = Math.atan2(rw.dx, rw.dz); if (Math.cos(hh - c.h) < 0 && !rw.w.o) hh += Math.PI; c.x = rw.x; c.z = rw.z; c.h = hh; c.vx = c.vz = c.spin = 0; toast('De vuelta a la calle', 'El coche se había quedado encajado', 2.2); } } } else G.stk = 0;""")])

# ===== cuarta versión: atajos a los locales en el mapa e iconos en el minimapa =====
P('site/js/game.js',[
 ("var ca = Math.cos(G.yaw), sa = Math.sin(G.yaw); g.setTransform(1, 0, 0, 1, 0, 0); blips().forEach(function (b) {","var ca = Math.cos(G.yaw), sa = Math.sin(G.yaw); g.setTransform(1, 0, 0, 1, 0, 0); W.locs.filter(function (l) { return l.m && Math.hypot(l.x - x, l.z - z) < 78; }).map(function (l) { return [l.x, l.z, '#b5402b', l.n === 'Casa Carmen' ? 'C' : 'T']; }).concat(blips()).forEach(function (b) {"),
 ("tap('mapx',","['Casa Carmen', 'Chiringuito Trangol'].forEach(function (n, i) { tap('go' + i, function () { var l = W.locs.filter(function (q) { return q.n === n; })[0]; G.way = [l.x, l.z]; G.gt = 0; gpsTick(1); bigMap(false); toast('Ruta a ' + n.replace('Chiringuito ', ''), 'Sigue la línea naranja del minimapa', 3); }); }); tap('mapx',"),
])
P('site/index.html',[
 ('</header><div id="mapw"','</header><nav id="gos"><button id="go0">Casa Carmen</button><button id="go1">Trangol</button></nav><div id="mapw"'),
 ('#mapw{flex:1','#gos{display:flex;gap:8px;padding:0 calc(16px + var(--r)) 10px calc(16px + var(--l))}#gos button{font:600 15px Rubik,sans-serif;min-height:44px;padding:0 16px;border:0;border-radius:22px;background:#fff6e4;color:#123a5c}#mapw{flex:1'),
])

# ===== quinta versión: planta alta en el Arena, ambiente y bebidas =====
P('site/js/game.js',[
 ("function nearCar() {","function nearCar() { if (P.y > 1.2) return null;"),
 ("P.y <= W.height(P.x, P.z) + .02","P.y <= Math.max(W.height(P.x, P.z), W.deck(P.x, P.z, P.y)) + .02"),
 ("h = W.push(P.x, P.z, .36)","h = W.pushY(P.x, P.z, .36, P.y)"),
 ("var t = A.trunkHit(P.x, P.z, .3); if (t)","var t = P.y < 1 && A.trunkHit(P.x, P.z, .3); if (t)"),
 ("A.cars.forEach(function (c) { var dx = P.x - c.x, dz = P.z - c.z, f","if (P.y < 1.4) A.cars.forEach(function (c) { var dx = P.x - c.x, dz = P.z - c.z, f"),
 ("var gy = W.height(P.x, P.z), sea","var gy = Math.max(W.height(P.x, P.z), W.deck(P.x, P.z, P.y)), sea"),
 ("if (P.y <= gy) {","if (P.y <= gy || P.vy <= 0 && gy > .02 && P.y - gy < .3) {"),
 ("b = W.blocked(x, z); if (b && ty + dy * s < b.h + .3) {","b = W.camHit(x, z, ty + dy * s, c ? 0 : P.y); if (b) {"),
 ("function act(two) {","function price(m) { return m.n + (m.p ? ' ' + m.p + ' €' : ''); }\nfunction act(two) {\n  if (G.die > 0) return;"),
 ("t: l.m[0].n + ' ' + l.m[0].p + ' €', t2: l.m[1].n + ' ' + l.m[1].p + ' €'","t: price(l.m[0]), t2: price(l.m[1])"),
 ("if (l.m) { if ((l.t || [])","if (l.m) { if ((l.up ? P.y > 3 : P.y < 3) && (l.t || [])"),
 ("'Guárdate ' + (it.n === 'Kikos' ? 'los kikos' : 'las tellinas') + ' para luego'","'Guarda el hambre para luego'"),
 ("G.cash -= it.p; save(); if (it.h) {","if (it.kill) return poison(); G.cash -= it.p; save(); if (it.hurt) { G.energy = Math.max(0, G.energy - it.hurt); beer(it.n); if (!(G.drunk > 0)) toast(it.n, '−' + it.hurt + ' de salud. Llevas ' + G.beers + ' de ' + LIMIT, 2.6); } else if (it.h) {"),
 ("function drunkTick(dt) {","""function poison() { G.die = 2.6; G.drunk = 0; G.beers = 0; $('drk').className = ''; P.fall = .15; P.ft = 6; P.kx = P.kz = 0; Snd.lose(); toast('Has muerto', 'La botella especial no era para beber', 3); }
function drunkTick(dt) { if (G.die > 0 && (G.die -= dt) <= 0) G.energy = 0; A.club(dt, P.x, P.z, G.q === 'baja' || G.weak); var cq = W.arena.at(2, -10), cd = Math.hypot(cq[0] - P.x, cq[1] - P.z); Snd.cl = clamp(1 - cd / 48, 0, 1) * .34; if (W.neon) W.neon.color.setScalar(.86 + .14 * Math.sin(G.t * 6)); if (cd < 34 && !G.saw) { G.saw = true; toast('Zona Arena', 'Ambiente LGTBIQ+ y música en la primera planta', 3.4); } else if (cd > 90) G.saw = false;"""),
 ("mus.gain.setTargetAtTime(car && st ? .5 : 0, t, .25)","var cl = car ? 0 : S.cl || 0; mus.gain.setTargetAtTime(car && st ? .5 : cl, t, .25)"),
 ("var q = ST[st]; if (st && car) while","var q = car ? ST[st] : ST[2]; if (car ? st : cl > .01) while"),
 ("l.n === 'Casa Carmen' ? 'C' : 'T'","{ C: 'C', T: 'T', M: 'M', D: 'D', L: 'L' }[l.n.replace('Chiringuito ', '')[0]]"),
 ("['Casa Carmen', 'Chiringuito Trangol'].forEach","['Casa Carmen', 'Chiringuito Trangol', 'Mala Pécora'].forEach"),
 ("toast('Ruta a ' + n.replace('Chiringuito ', '')","toast('Ruta a ' + (i === 2 ? 'C. C. Arena' : n.replace('Chiringuito ', ''))"),
])
P('site/index.html',[('<button id="go1">Trangol</button>','<button id="go1">Trangol</button><button id="go2">C. C. Arena</button>'),("#gos{display:flex;","#gos{display:flex;flex-wrap:wrap;")])
P('site/js/actors.js',[
 ("var PN = 46","var PN = 76"),
 ("p.sp = 0; p.y = W.height(p.x, p.z); return; }","p.sp = 0; p.y = Math.max(W.height(p.x, p.z), W.deck(p.x, p.z, p.y)); return; }"),
 ("var h = W.push(p.x, p.z, .4); p.x = h.x","var h = W.pushY(p.x, p.z, .4, p.y); p.x = h.x"),
 ("else if (p.ai === 'race') p.sp = 0;","else if (p.ai === 'race') p.sp = 0;\n  else if (p.ai === 'club') return clubAI(p, dt);"),
 ("if (p.hide || p.fall > 0 || p.safe) continue;","if (p.hide || p.fall > 0 || p.safe || p.y > 1.4) continue;"),
 ("mm.setPosition(p.x, W.height(p.x, p.z) + .125, p.z);","mm.setPosition(p.x, Math.max(W.height(p.x, p.z), W.deck(p.x, p.z, p.y)) + .125, p.z);"),
 ("A.pm.setMatrixAt(n, mm);","A.pm.setMatrixAt(n, mm); if (p.acc) accDraw(p);"),
 ("  A.pm.count = n;","  accEnd(); A.pm.count = n;"),
 ("// ---------- coches ----------",open('club.js').read()+"\n// ---------- coches ----------"),
 ("  initPeds(scene);\n","  initPeds(scene); initAcc(scene);\n"),
])

# ===== sexta versión: hablar con la gente, personajes con estrella y el Charter =====
P('site/js/game.js',[
 ("// ---------- patrullas ----------",open('gente.js').read()+"\n// ---------- patrullas ----------"),
 ("function dlgNext() { if (!dq.length)","function dlgNext() { if (ASK) return; if (!dq.length)"),
 ("function key(e) { var d = e.type === 'keydown', k = e.key.toLowerCase();","function key(e) { var d = e.type === 'keydown', k = e.key.toLowerCase(); if (ASK && d && k >= '1' && k <= '4') { choose(+k - 1); return; }"),
 ("G.actn = null; if (!A.pcar && !G.talk) { if (!mis","gente(dt, x, z); G.actn = null; if (!A.pcar && !G.talk) { var sn0 = starNear(x, z); if (sn0) G.actn = { k: 'npc', t: 'Hablar', p: sn0 }; else if (!mis"),
 ("  var mk = G.goal && G.goal.r","  if (!G.actn && !A.pcar && !G.talk && P.fall <= 0 && !(G.die > 0)) { var np = near(x, z); if (np) G.actn = { k: 'npc', t: 'Hablar', p: np }; }\n  var mk = G.goal && G.goal.r"),
 ("if (a.k === 'emp') {","if (a.k === 'npc') { if (a.p.star) a.p.star(a.p); else charla(a.p); } else if (a.k === 'emp') {"),
 ("if (it.kill) return poison(); G.cash -= it.p; save();","if (it.kill) return poison(); G.cash -= it.p; save(); if (it.sober) { G.beers = 0; if (G.drunk > 0) G.drunk = .01; else toast(it.n, 'Cuenta de copas a cero', 2.4); Snd.ding(); return; }"),
 ("L: 'L' }","L: 'L', S: 'S', N: 'N' }"),
 (".concat(blips()).forEach(function (b) {",".concat(STARS.filter(function (p) { return Math.hypot(p.x - x, p.z - z) < 78; }).map(function (p) { return [p.x, p.z, '#d99a00', '★']; }), blips()).forEach(function (b) {"),
 ("blips().forEach(function (b) { lab(","STARS.forEach(function (p) { lab(p.x, p.z, '★ ' + p.nom, '#d99a00', 6); }); blips().forEach(function (b) { lab("),
 ("'Mala Pécora'].forEach(function (n, i)","'Mala Pécora', 'Supermercado Charter'].forEach(function (n, i)"),
 ("n.replace('Chiringuito ', ''))","n.replace('Chiringuito ', '').replace('Supermercado ', ''))"),
])
g=open('site/js/game.js').read(); i=g.index("P.vy = 0;",g.index("P = A.player = A.newPed"))+len("P.vy = 0;"); g=g[:i]+" starInit();"+g[i:]; open('site/js/game.js','w').write(g)
P('site/js/actors.js',[
 ("  var tx, tz, sp = 0, i;\n","  if (p.ai === 'star') return;\n  if (p.hold > 0) { p.hold -= dt; p.sp = 0; var pl = A.player; p.h += angDiff(Math.atan2(pl.x - p.x, pl.z - p.z), p.h) * Math.min(1, dt * 8); p.arm = Math.max(0, Math.sin(p.hold * 9 + performance.now() * .004)) * .9; return; }\n  var tx, tz, sp = 0, i;\n"),
])
P('site/index.html',[
 ('<button id="go2">C. C. Arena</button>','<button id="go2">C. C. Arena</button><button id="go3">Charter</button>'),
 ('<button id="dlg">','<div id="dw"><button id="dlg">'),
 ('<i>Continuar</i></button>','<i>Continuar</i></button><div id="ops"></div></div>'),
 ("#dlg i{","#dw{position:absolute;left:50%;bottom:calc(22px + var(--b));transform:translateX(-50%);width:min(560px,calc(100vw - 28px));z-index:3;display:flex;flex-direction:column;gap:8px}#dw #dlg{position:static;transform:none;width:100%}#dlg.ask i{display:none}#ops{display:none;flex-direction:column;gap:8px}#ops.on{display:flex}#ops button{min-height:48px;padding:8px 16px;border-radius:14px;background:#fff6e4;color:#123a5c;font-weight:700;font-size:16px;line-height:1.2;text-align:left;box-shadow:0 3px 0 rgba(18,58,92,.5)}#dlg i{"),
])

# ===== séptima versión: Mike el silencioso. arm: +10 = solo el brazo derecho; +20 = además, muñeca caída =====
P('site/js/actors.js',[
 ("float an=0.,py=0.;","float an=0.,py=0.;float aR=iA.z,aL=iA.z,fl=0.;if(iA.z>9.){aL=0.;aR=iA.z-10.;if(aR>9.){aR-=10.;fl=1.;}}bool mano=fl>.5&&part>2.5&&part<3.5&&position.y<.835;"),
 ("an=-sw*.8-iA.z;","an=-sw*.8-aR;"),("an=sw*.8-iA.z;","an=sw*.8-aL;"),
 ("vec3 objectNormal=rx(normal,an,0.);","vec3 objectNormal=rx(mano?rx(normal,.95,0.):normal,an,0.);"),
 ("vec3 transformed=rx(position,an,py);","vec3 transformed=rx(mano?rx(position,.95,.835):position,an,py);"),
])

# ===== octava versión: Camping L'Aventura =====
P('site/js/game.js',[
 ("'Mala Pécora', 'Supermercado Charter'].forEach(function (n, i)","'Mala Pécora', 'Supermercado Charter', 'Camping L’Aventura'].forEach(function (n, i)"),
 ("function gente(dt, x, z) {","""// campistas por la calle interior del camping, solo cuando estás cerca
var acampan = [];
function campistas(x, z) {
  var d = Math.hypot(x + 885, z - 115); if (acampan.length && d > 230) { A.peds = A.peds.filter(function (p) { return acampan.indexOf(p) < 0; }); acampan = []; }
  if (acampan.length || d > 190) return; var w = W.map.w.filter(function (q) { return q.n === 'Camping L’Aventura'; })[0]; if (!w) return;
  for (var i = 0; i < 7; i++) { var s = 14 + i * 21, q = W.wayAt(w, s), o = (i % 2 ? 1 : -1) * (.7 + i % 3 * .5); acampan.push(A.newPed({ x: q.x - q.dz * o, z: q.z + q.dx * o, ai: 'walk', keep: true, w: w, s: s, o: o, dir: i % 2 ? 1 : -1, pace: .8 + i * .07 })); }
}
function gente(dt, x, z) {
  campistas(x, z);"""),
])
P('site/index.html',[('<button id="go3">Charter</button>','<button id="go3">Charter</button><button id="go4">Camping</button>')])
P('site/js/world.js',[("w.d < w.w.w / 2 + 2.6 || W.blocked(x, z)) continue; var sc","w.d < w.w.w / 2 + 2.6 || W.blocked(x, z) || W.campZone(x, z) || W.sinHierba(x, z)) continue; var sc")])

# ===== novena versión: los calzoncillos de Ricky =====
P('site/js/game.js',[
 ("// ---------- patrullas ----------",open('ricky.js').read()+"\n// ---------- patrullas ----------"),
 ("G.pages = sv.pages || {};","G.pages = sv.pages || {}; G.calz = sv.calz || 0;"),
 ("pages: G.pages, q: G.q","pages: G.pages, calz: G.calz || 0, q: G.q"),
 ("pagesTick(x, z); drunkTick(dt);","pagesTick(x, z); rkTick(dt, x, z); drunkTick(dt);"),
 ("+ ' de ' + pageMesh.length; }\nfunction clock","+ ' de ' + pageMesh.length + ' · Calzoncillos de Ricky ' + (G.calz || 0); }\nfunction clock"),
 (".concat(STARS.filter(",".concat(RK.m.filter(function (m) { return Math.hypot(m.position.x - x, m.position.z - z) < 60; }).map(function (m) { return [m.position.x, m.position.z, '#2f7d45', 'R']; }), STARS.filter("),
 ("G.done = 0; G.pages = {}; save();","G.done = 0; G.pages = {}; G.calz = 0; save();"),
])

# ===== undécima versión: modo foto y plaza reservada en Piles =====
P('site/js/game.js',[
 ("// ---------- patrullas ----------",open('foto.js').read()+"\n// ---------- patrullas ----------"),
 ("makePages(); parkedInit();","makePages(); parkedInit(); fotoInit();"),
 ("rkTick(dt, x, z); drunkTick(dt);","rkTick(dt, x, z); fotoTick(dt, x, z); drunkTick(dt);"),
 ("if (G.pause) return; tick(dt);","if (G.pause) { if (FO.on) fotoFrame(); return; } tick(dt);"),
 ("if (k === 'r') Snd.next();","if (k === 'r') Snd.next(); if (k === 'c') { fotoOn(); return; }"),
 ("{ bigMap(false); closeMenu(); }","{ if (FO.on) { fotoOff(); return; } bigMap(false); closeMenu(); }"),
])
P('site/index.html',[
 ('<button id="bmenu"','<button id="bfoto" aria-label="Modo foto"><svg width="22" height="20" viewBox="0 0 22 20"><path d="M7 2h8l1.500 3H20a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h3.500z" fill="#fffaf0"/><circle cx="11" cy="11" r="4" fill="#123a5c"/></svg></button><button id="bmenu"'),
 ("#bmenu{width:44px;","#bmenu,#bfoto{width:44px;"),
 ('<div id="fade"></div>','<section id="foto"><div id="fbar"><button id="fsal">Salir</button><button id="fpose">De pie</button><button id="fdisp" aria-label="Hacer la foto"></button><button id="fmas" aria-label="Acercar">+</button><button id="fmen" aria-label="Alejar">−</button></div><div id="fl"></div><div id="fver"><img id="fimg" alt="Tu foto"><div><button class="x" id="fgu">Guardar o compartir</button><button class="x" id="fotra">Otra foto</button></div></div></section><div id="fade"></div>'),
 ("#set{z-index:6;","#foto{display:none}#foto.on{display:block;position:fixed;inset:0;z-index:5;pointer-events:none}#fbar{position:absolute;left:0;right:0;bottom:calc(20px + var(--b));display:flex;gap:9px;align-items:center;justify-content:center}#fbar button{pointer-events:auto;min-width:48px;height:48px;border-radius:14px;background:rgba(18,58,92,.85);color:var(--tile);font-weight:700;padding:0 13px;white-space:nowrap}#fbar #fdisp{width:68px;height:68px;flex:none;border-radius:50%;background:var(--tile);border:6px solid var(--or);padding:0}#fver{display:none}#fver.on{pointer-events:auto;position:absolute;inset:0;background:rgba(9,40,58,.93);display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;padding:calc(12px + var(--t)) 14px calc(14px + var(--b))}#fver>div{display:flex;gap:10px}#fimg{max-width:100%;min-height:0;flex:0 1 auto;max-height:calc(100% - 64px);object-fit:contain;-webkit-touch-callout:default}#fl{position:absolute;inset:0;background:#fff;opacity:0}#fl.on{animation:fl .35s}@keyframes fl{0%{opacity:.9}100%{opacity:0}}#set{z-index:6;"),
])

# ===== duodécima versión: Charly =====
P('site/js/game.js',[
 ("// ---------- patrullas ----------",open('charly.js').read()+"\n// ---------- patrullas ----------"),
 ("s.acc = [['barba', pe], ['camiseta']]; s.mike = true;","s.acc = [['barba', pe], ['camiseta']]; s.mike = true; charlyInit(mk);"),
 ("    if (p.mike) mikeTick(p, dt, d, to);","    if (p.mike) mikeTick(p, dt, d, to); else if (p.charly) charlyTick(p, dt, d, to);"),
 ("var p = STARS[i]; if (!(p.sw > 0)","var p = STARS[i]; if (!(p.sw > 0) && !p.charly"),
 ("if (np) G.actn = { k: 'npc', t: 'Hablar', p: np }; }","if (np) G.actn = { k: 'npc', t: 'Hablar', p: np }; else if (CH && !(CH.sue > 0) && Math.hypot(CH.x - x, CH.z - z) < 2.8 && Math.abs(CH.y - P.y) < 1) G.actn = { k: 'npc', t: 'Hablar', p: CH }; }"),
])
P('site/js/actors.js',[
 ("  // barba con bigote y patillas;","  set('botella', parts([[cy(.036, .17), 0, .02, 0, '#1f7a3d'], [cy(.014, .1), 0, .15, 0, '#1f7a3d'], [cy(.037, .07), 0, .02, 0, '#e9dfb8'], [cy(.016, .02), 0, .2, 0, '#d8b13a']]));\n  // barba con bigote y patillas;"),
 ("if (k[0] === 'baston') {","if (k[0] === 'botella') { am2.makeRotationX(-.15); am2.setPosition(.23, 1.38 - .58 * Math.cos(p.arm), .58 * Math.sin(p.arm) + .05); am.multiply(am2); } if (k[0] === 'baston') {"),
])

# ===== decimotercera versión: Nou Salobre, tapas de Iván y mocos en Casa Carmen =====
P('site/js/game.js',[
 ("// ---------- patrullas ----------",open('tapas.js').read()+"\n// ---------- patrullas ----------"),
 ("s.mike = true; charlyInit(mk);","s.mike = true; charlyInit(mk); ivanInit(mk);"),
 ("parkedInit(); fotoInit();","parkedInit(); fotoInit(); tapaInit();"),
 ("if (k === 'q') act(true);","if (k === 'q') act(true); if (k === 'x' && G.actn && G.actn.t3) pegaMoco();"),
 ("{ if (FO.on) { fotoOff(); return; }","{ if (TA.on) { tapaCierra(); return; } if (FO.on) { fotoOff(); return; }"),
 ("var nc = !A.pcar && nearCar(); $('bcar')","tapaTick(dt); var nc = !A.pcar && nearCar(); $('bcar')"),
 ("'Supermercado Charter', 'Camping L’Aventura'].forEach","'Supermercado Charter', 'Camping L’Aventura', 'Nou Salobre'].forEach"),
])
P('site/index.html',[
 ('<button id="bcar" style','<button id="bact3" style="display:none"></button><button id="bcar" style'),
 ('<button id="go4">Camping</button>','<button id="go4">Camping</button><button id="go5">Nou Salobre</button>'),
 ('<div id="fade"></div>','<section id="tapas"><div class="scr"><header><b>La tapa de Iván</b><button id="tsa">Salir</button></header><p id="tpi"></p><div id="tpl"><i></i><i></i><i></i></div><div id="tve"></div><div id="tgr"></div><p id="tpr"></p><footer><button id="tot">Otros ingredientes</button><button class="x" id="tse">Servir a Iván</button></footer></div></section><div id="fade"></div>'),
 ("#set{z-index:6;","#ctx #bact3{background:#6f8f22;box-shadow:0 4px 0 #475c14}#tapas{display:none}#tapas.on{display:flex;position:fixed;inset:0;z-index:5;background:rgba(9,40,58,.72);align-items:center;justify-content:center;padding:calc(10px + var(--t)) 12px calc(10px + var(--b))}#tapas>div{background:var(--tile);color:var(--ink);border-radius:20px;border-bottom:8px solid var(--or);width:min(560px,100%);max-height:100%;overflow:auto;padding:14px 16px 16px}#tapas header,#tapas footer{display:flex;justify-content:space-between;align-items:center;gap:10px}#tapas header b{font:400 25px Shrikhand,Georgia,serif;color:#123a5c}#tapas p{margin:8px 0;font-size:16px;line-height:1.35}#tsa,#tot{min-height:44px;padding:0 14px;border-radius:13px;border:2px solid #123a5c;color:#123a5c;font-weight:700}#tse{flex:1}#tse:disabled{opacity:.45}#tpl{display:flex;justify-content:center;gap:10px;margin:8px auto;padding:9px 20px;width:max-content;border-radius:999px;background:#fff;box-shadow:inset 0 0 0 5px #dfe7ea,0 3px 0 #c9d2d6}#tpl i{font-style:normal;font-size:30px;line-height:38px;width:42px;text-align:center}#tgr{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}#tgr button{min-height:76px;border-radius:13px;background:#fff;border:2px solid #dcd5c3;color:inherit;font-size:14px;line-height:1.15;font-weight:500;padding:6px 5px}#tgr button.on{border-color:var(--or);background:#ffe9d2}#tgr i{display:block;font-style:normal;font-size:25px;line-height:31px}#tve{font-size:19px;line-height:1.35;font-weight:700;text-align:center}#tve.si{color:#2f7d45;padding:12px 0}#tve.no{color:#a3341f;padding:12px 0}#tpr{text-align:center;font-weight:500}@media(max-height:430px){#tgr{grid-template-columns:repeat(5,1fr)}#tgr button{min-height:58px;font-size:12px}#tgr i{font-size:20px;line-height:23px}#tapas p{margin:4px 0;font-size:14px}#tpl{margin:3px auto;padding:3px 18px}}#set{z-index:6;"),
])

# ===== decimocuarta versión: El Portal y el crazy futbolín =====
P('site/js/game.js',[
 ("// ---------- patrullas ----------",open('futbolin.js').read()+"\n// ---------- patrullas ----------"),
 ("charlyInit(mk); ivanInit(mk);","charlyInit(mk); ivanInit(mk); tetesInit(mk);"),
 ("fotoInit(); tapaInit();","fotoInit(); tapaInit(); futInit();"),
 ("gente(dt, x, z); G.actn = null;","gente(dt, x, z); if (FB.ba) FB.L[0].arm = FB.ba; G.actn = null;"),
 ("fotoTick(dt, x, z); drunkTick(dt);","fotoTick(dt, x, z); futTick(dt); drunkTick(dt);"),
 ("k = e.key.toLowerCase(); if (ASK && d","k = e.key.toLowerCase(); if (FB.on) return futTecla(e, k); if (ASK && d"),
 ("'Camping L’Aventura', 'Nou Salobre'].forEach","'Camping L’Aventura', 'Nou Salobre', 'El Portal'].forEach"),
 ("[l.n.replace('Chiringuito ', '')[0]]","[l.n.replace('Chiringuito ', '')[0]] || (l.n === 'El Portal' ? 'P' : 'B')"),
 ("G.calz = sv.calz || 0;","G.calz = sv.calz || 0; G.dien = sv.dien === undefined ? 32 : sv.dien;"),
 ("calz: G.calz || 0, q: G.q","calz: G.calz || 0, dien: G.dien === undefined ? 32 : G.dien, q: G.q"),
 ("' · Calzoncillos de Ricky ' + (G.calz || 0);","' · Calzoncillos de Ricky ' + (G.calz || 0) + ' · Dientes ' + (G.dien === undefined ? 32 : G.dien) + ' de 32';"),
 ("G.pages = {}; G.calz = 0;","G.pages = {}; G.calz = 0; G.dien = 32;"),
 ("S.horn = safe(","S.tok = safe(function (v) { tone(190 + Math.random() * 90, c.currentTime, .05, .22 * v, 'triangle'); }); S.horn = safe("),
])
P('site/index.html',[
 ('<button id="go5">Nou Salobre</button>','<button id="go5">Nou Salobre</button><button id="go6">El Portal</button>'),
 ('<div id="fade"></div>','<section id="futb"><header><b id="fmc"></b><button id="fuo">Rajarse</button></header><div id="fzo"><canvas id="fcv"></canvas><div id="fbn"><b id="fev"></b><span id="fes"></span></div></div><footer><span>Arrastra a los lados para mover tus muñecos</span><button id="fch">Chutar</button></footer></section><div id="fade"></div>'),
 ("#set{z-index:6;","#futb{display:none}#futb.on{display:flex;flex-direction:column;position:fixed;inset:0;z-index:5;background:#3a1a18;color:var(--tile);padding:calc(8px + var(--t)) calc(10px + var(--r)) calc(10px + var(--b)) calc(10px + var(--l));touch-action:none}#futb header,#futb footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex:none}#fmc{font:400 26px Shrikhand,Georgia,serif}#fuo{min-height:44px;padding:0 15px;border-radius:13px;background:rgba(255,250,240,.14);color:inherit;font-weight:700}#fzo{position:relative;flex:1;min-height:0;touch-action:none;margin:6px 0}#fcv{position:absolute;inset:0;width:100%;height:100%;display:block}#fbn{position:absolute;left:50%;top:0;transform:translateX(-50%) scale(.8);opacity:0;transition:.18s;pointer-events:none;text-align:center;background:rgba(255,250,240,.94);color:#3a1a18;border-radius:16px;padding:9px 18px;width:max-content;max-width:86%}#fbn.on{opacity:1;transform:translateX(-50%)}#fev{display:block;font:400 24px/1.15 Shrikhand,Georgia,serif;color:#b3301f}#fes{font-size:15px;font-weight:500}#futb footer span{font-size:14px;line-height:1.25;opacity:.85}#fch{min-width:132px;min-height:62px;border-radius:18px;background:var(--or);box-shadow:0 5px 0 #a34d02;font-size:19px;font-weight:700;color:var(--tile);touch-action:none}#fch:active{transform:translateY(4px);box-shadow:0 1px 0 #a34d02}@media(max-height:430px){#fmc{font-size:20px}#futb.on{padding-top:calc(4px + var(--t));padding-bottom:calc(4px + var(--b))}#fch{min-height:46px}#fzo{margin:2px 0}#fbn,#fbn.on{left:0;top:12%;transform:none;max-width:calc(50% - 130px);padding:7px 12px}#fev{font-size:19px}#fes{font-size:13px}}#set{z-index:6;"),
])

# ===== decimoquinta versión: la barca de trencadís de la plaza =====
P('site/js/game.js',[
 ("futTick(dt); drunkTick(dt);","futTick(dt); if (W.barca) { var bd = Math.hypot(W.barca.x - x, W.barca.z - z); if (bd < 90) W.barca.tick(G.t, W.night); if (bd < 13 && !G.barca && !G.talk && !(tt > 0)) { G.barca = true; toast('Plaça de la Barca', 'La fuente de trencadís', 3); } else if (bd > 60) G.barca = false; } drunkTick(dt);"),
 ("'Nou Salobre', 'El Portal'].forEach","'Nou Salobre', 'El Portal', 'Plaça de la Barca'].forEach"),
 ("var l = W.locs.filter(function (q) { return q.n === n; })[0]; G.way","var l = n === 'Plaça de la Barca' ? W.barca : W.locs.filter(function (q) { return q.n === n; })[0]; G.way"),
])
P('site/index.html',[('<button id="go6">El Portal</button>','<button id="go6">El Portal</button><button id="go7">La Barca</button>')])

# ===== decimosexta versión: Pasow, y Charly y Ricky de día y de noche =====
P('site/js/game.js',[
 ("// ---------- patrullas ----------",open('pasow.js').read()+"\n// ---------- patrullas ----------"),
 ("charlyInit(mk); ivanInit(mk);","charlyInit(mk); amigosInit(mk); ivanInit(mk);"),
 ("else if (p.charly) charlyTick(p, dt, d, to);","else if (p.charly) { if (esNoche() || !charlyDia(p, dt, d, to)) { p.dia = false; charlyTick(p, dt, d, to); } } else if (p.ricky) rickyTick(p, dt, d, to); else if (p.pasow) pasowTick(p, dt, d, to);"),
 ("&& !p.charly && Math.hypot(p.x - x","&& !(p.charly && !p.dia) && !(p.pasow && (AB || p.va)) && Math.hypot(p.x - x"),
 ("Math.abs(p.y - P.y) < 1) return p; } return null; }","Math.abs(p.y - P.y) < 1 && (!b0 || Math.hypot(p.x - x, p.z - z) < Math.hypot(b0.x - x, b0.z - z))) b0 = p; } return b0; }"),
 ("function starNear(x, z) { for","function starNear(x, z) { var b0 = null; for"),
 ("  var N = 'Charly'; G.who = p; CHB.s = 0;","  if (p.dia) return charlyTarde(p); var N = 'Charly'; G.who = p; CHB.s = 0;"),
 ("G.calz = sv.calz || 0;","G.calz = sv.calz || 0; G.abr = sv.abr || 0;"),
 ("calz: G.calz || 0,","calz: G.calz || 0, abr: G.abr || 0,"),
 ("G.pages = {}; G.calz = 0;","G.pages = {}; G.calz = 0; G.abr = 0;"),
 ("' · Calzoncillos de Ricky ' + (G.calz || 0)","' · Calzoncillos de Ricky ' + (G.calz || 0) + ' · Abrazos ' + (G.abr || 0)"),
 ("S.horn = safe(","S.puaj = safe(function (v) { for (var i = 0; i < 7; i++) tone(95 + Math.random() * 70 - i * 6, c.currentTime + i * .13, .16, .16 * v, 'sawtooth'); }); S.horn = safe("),
])
P('site/js/actors.js',[
 ("var PN = 76,","var PN = 80,"),
 ("attribute float part,mt;","attribute float part,mt,iB;"),
 ("['iA', 'iSh', 'iPa', 'iSk', 'iHa'].forEach(function (n) { g.setAttribute(","g.setAttribute('iB', new T.InstancedBufferAttribute(new Float32Array(PN), 1)); ['iA', 'iSh', 'iPa', 'iSk', 'iHa'].forEach(function (n) { g.setAttribute("),
 ("rx(mano?rx(normal,.95,0.):normal,an,0.);'","rx(mano?rx(normal,.95,0.):normal,an,0.);float dob=part>2.5?iB:part<.5?iB*smoothstep(.84,1.06,position.y):0.;objectNormal=rx(objectNormal,dob,0.);'"),
 ("position,an,py);","position,an,py);transformed=rx(transformed,dob,.93);"),
 ("a.iSh.setXYZ(n,","a.iB.setX(n, p.dob || 0); a.iSh.setXYZ(n,"),
 ("A.pm.instanceMatrix.needsUpdate = true; ['iA',","A.pm.instanceMatrix.needsUpdate = true; ['iB', 'iA',"),
 ("{ am2.makeRotationX(-.15); am2.setPosition(.23, 1.38 - .58 * Math.cos(p.arm), .58 * Math.sin(p.arm) + .05); am.multiply(am2); }","{ var bd = p.arm > 9, ba = bd ? p.arm - 10 : p.arm; am2.makeRotationX(-.15 - (bd ? Math.max(0, ba - .7) * 1.25 : 0)); am2.setPosition(bd ? -.23 : .23, 1.38 - .58 * Math.cos(ba), .58 * Math.sin(ba) + .05); am.multiply(am2); } if (k[0] === 'manga') { var mw = Math.sin(p.ph) * clamp(p.sp * .22, 0, .95) * .8; for (var ms = -1; ms < 2; ms += 2) { am.copy(mm); am2.makeRotationX(ms * mw - p.arm); am2.setPosition(ms * .2, 1.36, 0); am.multiply(am2); A1.m.setMatrixAt(A1.n, am); A1.m.setColorAt(A1.n++, WHT); } continue; }"),
 ("  // barba con bigote y patillas;","""  // chilaba de rayas con capucha, y sus mangas
  (function () {
    var P1 = [], C = [], I = [], pr = [[.075, 1.475], [.13, 1.445], [.215, 1.395], [.222, 1.28], [.205, 1.08], [.225, .85], [.262, .5], [.3, .1]], n = 60, i, j, o, cr = lin('#eadfc6'), ma = lin('#8d6a45'), hi = lin('#c9a24a');
    for (i = 0; i < n; i++) { var c = i === 0 || i === n - 1 ? hi : i % 5 === 2 ? ma : cr; for (j = 0; j < pr.length; j++) for (o = 0; o < 2; o++) { var a = (i + o) / n * 6.28318, ap = j < 5 ? .7 : .7 + (j - 4) * .1; P1.push(Math.sin(a) * pr[j][0], pr[j][1], Math.cos(a) * pr[j][0] * ap); C.push(c.r, c.g, c.b); } for (j = 0; j < pr.length - 1; j++) { o = i * pr.length * 2 + j * 2; I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }
    var g = new T.BufferGeometry(), h = parts([[bola(.115, .15, .075), 0, 1.4, -.155, '#e2d5b8', .35], [bola(.05, .1, .035), 0, 1.24, -.2, '#8d6a45', .25], [bola(.05, .03, .11), -.08, .035, .05, '#d9a52c'], [bola(.05, .03, .11), .08, .035, .05, '#d9a52c']]), hp = h.attributes, b = P1.length / 3; g.setAttribute('position', new T.Float32BufferAttribute(P1, 3)); g.setIndex(I); g.computeVertexNormals(); var N = Array.from(g.attributes.normal.array); for (i = 0; i < hp.position.count; i++) { P1.push(hp.position.getX(i), hp.position.getY(i), hp.position.getZ(i)); N.push(hp.normal.getX(i), hp.normal.getY(i), hp.normal.getZ(i)); C.push(hp.color.getX(i), hp.color.getY(i), hp.color.getZ(i)); } for (i = 0; i < h.index.count; i++) I.push(b + h.index.getX(i));
    g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P1, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); set('chilaba', g);
    set('manga', parts([[new T.CylinderGeometry(.075, .115, .5, 12, 1, true), 0, -.24, 0, '#eadfc6'], [new T.CylinderGeometry(.116, .118, .035, 12, 1, true), 0, -.475, 0, '#8d6a45'], [bola(.078, .08, .078), 0, 0, 0, '#eadfc6']]));
  })();
  // barba con bigote y patillas;"""),
])

# ===== decimoséptima versión: el Bar No Bar y la ancianita =====
P('site/js/game.js',[
 ("// ---------- patrullas ----------",open('anciana.js').read()+"\n// ---------- patrullas ----------"),
 ("amigosInit(mk); ivanInit(mk);","amigosInit(mk); ancianaInit(mk); ivanInit(mk);"),
 ("else if (p.pasow) pasowTick(p, dt, d, to);","else if (p.pasow) pasowTick(p, dt, d, to); else if (p.anc) ancianaTick(p, dt, d, to);"),
 ("&& !(p.charly && !p.dia)","&& !p.anc && !(p.charly && !p.dia)"),
 ("futTick(dt); if (W.barca)","futTick(dt); nobarTick(dt); if (W.barca)"),
 ("'El Portal', 'Plaça de la Barca'].forEach","'El Portal', 'Plaça de la Barca', 'Bar No Bar'].forEach"),
 ("var l = n === 'Plaça de la Barca' ? W.barca :","var l = n === 'Plaça de la Barca' ? W.barca : n === 'Bar No Bar' ? W.nobar :"),
 ("G.abr = sv.abr || 0;","G.abr = sv.abr || 0; G.nob = sv.nob || 0;"),
 ("abr: G.abr || 0,","abr: G.abr || 0, nob: G.nob || 0,"),
 ("G.calz = 0; G.abr = 0;","G.calz = 0; G.abr = 0; G.nob = 0;"),
])
P('site/index.html',[('<button id="go7">La Barca</button>','<button id="go7">La Barca</button><button id="go8">Bar No Bar</button>')])
P('site/js/actors.js',[
 ("  // barba con bigote y patillas;","""  // bata de flores con toquilla, y moño con gafas
  (function () { var L = [[new T.CylinderGeometry(.2, .27, .62, 18, 1, true).scale(1, 1, .78), 0, .72, 0, '#4a3f5c'], [new T.CylinderGeometry(.16, .2, .4, 18, 1, true).scale(1.06, 1, .76), 0, 1.2, 0, '#4a3f5c'], [new T.CylinderGeometry(.1, .255, .27, 18, 1, true).scale(1, 1, .78), 0, 1.345, 0, '#8f5a6c'], [bola(.075, .04, .13), -.085, .05, .05, '#b0484f'], [bola(.075, .04, .13), .085, .05, .05, '#b0484f']]; for (var i = 0; i < 44; i++) { var a = i * 2.4, y = .45 + i % 11 * .068, r = y < 1.03 ? .27 - (y - .41) * .113 + .004 : .2; L.push([bola(.017, .017, .017), Math.sin(a) * r, y, Math.cos(a) * r * .78, i % 3 ? '#e3a9b8' : '#f0e2b0']); } set('bata', parts(L)); })();
  set('mono', parts([[bola(.07, .062, .07), 0, 1.755, -.07, '#f1efea'], [bola(.108, .09, .1), 0, 1.668, -.02, '#e6e3dc'], [new T.TorusGeometry(.027, .005, 6, 14), -.037, 1.627, .119, '#3a3230'], [new T.TorusGeometry(.027, .005, 6, 14), .037, 1.627, .119, '#3a3230'], [bola(.012, .004, .004), 0, 1.63, .122, '#3a3230']]));
  // barba con bigote y patillas;"""),
])

# ===== decimoctava versión: mapa grande con zoom =====
s=open('site/js/game.js').read();a=s.index("function bigMap(on)");b=s.index("function gpsTick(dt)");s=s[:a]+open('mapa.js').read()+s[b:];open('site/js/game.js','w').write(s)
P('site/js/game.js',[("$('big').addEventListener('click', mapTap);","mapaInit();")])
P('site/js/world.js',[("  var mg = W.mini.getContext('2d'),","  W.tiles = tiles; var mg = W.mini.getContext('2d'),")])
P('site/index.html',[
 ('<b>Daimús</b><br><span>Toca una calle para marcar la ruta</span>','<b>Daimús</b><br><span id="mapt"></span>'),
 ('<div id="mapw" class="scr"><canvas id="big"></canvas></div>','<div id="mapw"><canvas id="big"></canvas><div id="mz"><button id="mzy" aria-label="Centrar en mí"><svg width="24" height="24" viewBox="0 0 24 24"><path d="M12 2l7 19-7-4-7 4z" fill="#123a5c"/></svg></button><button id="mza" aria-label="Acercar">+</button><button id="mzm" aria-label="Alejar">−</button></div></div>'),
 ("#mapw{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y}","#mapw{flex:1;min-height:0;position:relative;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none}#mapw #big{position:absolute;left:0;top:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}#mz{position:absolute;right:calc(12px + var(--r));bottom:calc(16px + var(--b));display:flex;flex-direction:column;gap:8px}#mz button{width:50px;height:50px;border:0;border-radius:15px;background:#fffaf0;color:#123a5c;font:700 27px/1 Rubik,sans-serif;display:grid;place-items:center;box-shadow:0 2px 9px rgba(9,40,58,.4);touch-action:manipulation}#mz button:disabled{opacity:.45}"),
 ("#gos{display:flex;flex-wrap:wrap;gap:8px;","#gos{display:flex;flex:none;overflow-x:auto;scrollbar-width:none;touch-action:pan-x;gap:8px;"),
 ("#map span{font-size:14px}","#map span{font-size:14px}#mapt{display:block;min-height:42px;line-height:21px}@media(max-height:500px){#mapt{min-height:0}#map header{padding-top:calc(6px + var(--t));padding-bottom:6px}#map b{font-size:20px}}"),
 ("#gos button{","#gos button{flex:none;white-space:nowrap;"),
])

# ===== decimonovena versión: El 24 horas, Salva y los mamporros =====
P('site/js/game.js',[
 ("// ---------- patrullas ----------",open('salva.js').read()+"\n// ---------- patrullas ----------"),
 ("ancianaInit(mk); ivanInit(mk);","ancianaInit(mk); h24Init(mk); ivanInit(mk);"),
 ("else if (p.anc) ancianaTick(p, dt, d, to);","else if (p.anc) ancianaTick(p, dt, d, to); else if (p.salva) salvaTick(p, dt, d, to); else if (p.gol) golTick(p, dt, d);"),
 ("nobarTick(dt); if (W.barca)","nobarTick(dt); h24Tick(dt); if (W.barca)"),
 ("else beer(it.n); }\n  else if (a.k === 'shop')","else { if (it.beer > 1 && (G.beers || 0) < LIMIT) G.beers = (G.beers || 0) + 1; beer(it.n); } }\n  else if (a.k === 'shop')"),
 ("fade(function () { var q = ll(97470, 14460); respawn(q[0], q[1]); G.cash = Math.max(0, G.cash - 20); toast('Te has despertado en el consultorio', 'La cura son 20 €', 4);","fade(function () { if (!salvaRescata()) { var q = ll(97470, 14460); respawn(q[0], q[1]); G.cash = Math.max(0, G.cash - 20); toast('Te has despertado en el consultorio', 'La cura son 20 €', 4); }"),
 ("'Plaça de la Barca', 'Bar No Bar'].forEach","'Plaça de la Barca', 'Bar No Bar', 'El 24 horas'].forEach"),
])
P('site/index.html',[('<button id="go8">Bar No Bar</button>','<button id="go8">Bar No Bar</button><button id="go9">El 24 horas</button>')])
P('site/js/actors.js',[("var PN = 80,","var PN = 86,")])

# ===== vigésima versión: Juanvi, el del parkour =====
P('site/js/game.js',[
 ("// ---------- patrullas ----------",open('juanvi.js').read()+"\n// ---------- patrullas ----------"),
 ("h24Init(mk); ivanInit(mk);","h24Init(mk); juanviInit(mk); ivanInit(mk);"),
 ("else if (p.salva) salvaTick(p, dt, d, to);","else if (p.salva) salvaTick(p, dt, d, to); else if (p.juanvi) juanviTick(p, dt, d, to);"),
 ("&& !p.anc && !(p.charly && !p.dia)","&& !p.anc && !(p.juanvi && p.air) && !(p.charly && !p.dia)"),
])
P('site/js/actors.js',[
 ("var PN = 86,","var PN = 88,"),
 ("ee.set(p.swim ? 1.25 : -p.fall * 1.5, p.h, 0, 'YXZ'); qq.setFromEuler(ee); mm.compose(vv.set(p.x, p.y + (p.fall ? .14 * p.fall : 0), p.z), qq,","ee.set(p.swim ? 1.25 : -p.fall * 1.5 + (p.vol || 0), p.h, 0, 'YXZ'); qq.setFromEuler(ee); vv.set(p.x, p.y + (p.fall ? .14 * p.fall : 0), p.z); if (p.vol) { ss.set(0, -.9 * p.sc, 0).applyQuaternion(qq); vv.x += ss.x; vv.y += ss.y + .9 * p.sc; vv.z += ss.z; } mm.compose(vv, qq,"),
 ("  // barba con bigote y patillas;","""  // Juanvi: calvo con pelo blanco a los lados y cinta de deportista
  set('juanvi', parts([[bola(.03, .042, .062), -.094, 1.612, -.022, '#f7f7f4'], [bola(.03, .042, .062), .094, 1.612, -.022, '#f7f7f4'], [bola(.086, .04, .034), 0, 1.6, -.096, '#f7f7f4'], [bola(.024, .008, .012), -.036, 1.654, .106, '#f7f7f4'], [bola(.024, .008, .012), .036, 1.654, .106, '#f7f7f4'], [new T.CylinderGeometry(.117, .119, .04, 26, 1, true).scale(.92, 1, 1.03), 0, 1.69, .004, '#d8283a'], [new T.CylinderGeometry(.1192, .1198, .011, 26, 1, true).scale(.92, 1, 1.03), 0, 1.69, .004, '#ffffff'], [bola(.018, .018, .014), 0, 1.688, -.124, '#d8283a'], [new T.BoxGeometry(.018, .075, .008), -.016, 1.645, -.13, '#d8283a'], [new T.BoxGeometry(.018, .065, .008), .016, 1.65, -.13, '#d8283a']]));
  // barba con bigote y patillas;"""),
])

# ===== vigesimoprimera versión: issues 1, 2 y 3 (dirección suave, personajes articulados y luz) =====
s=open('site/js/actors.js').read();a=s.index("function initPeds(scene) {");b=s.index("var SK = ['#e8b48f'");s=s[:a]+open('personas.js').read()+s[b:];open('site/js/actors.js','w').write(s)
P('site/js/actors.js',[
 ("    p.slot = n++;\n","    pinta(p); a.iC.setXYZ(n, p.cb ? 0 : p.hs, (p.cb ? 0 : p.ga) + (p.cb || p.hold > 0 || p.dob ? 0 : 2), p.za); p.slot = n++;\n"),
 ("p.swim ? .7 : amp, p.arm","p.swim ? .7 : p.corto ? amp * .42 : amp, p.arm"),
 ("['iB', 'iA', 'iSh', 'iPa', 'iSk', 'iHa'].forEach(function (k) { a[k].needsUpdate","A.carMat.reflectivity = .2 * (1 - .8 * (W.night || 0)); A.pedU.uT.value = (A.pedU.uT.value + dt) % 7200; A.pedU.uR.value.copy(W.skyU.hor.value).lerp(W.skyU.sunC.value, .35).multiplyScalar(.55); ['iB', 'iA', 'iSh', 'iPa', 'iSk', 'iHa', 'iC'].forEach(function (k) { a[k].needsUpdate"),
 # coches: reciben sombra y reflejan el cielo
 ("c.m.receiveShadow = false;","c.m.receiveShadow = true;"),
 ("reflectivity: .2 });\n","""reflectivity: .2 });
  A.carMat.onBeforeCompile = function (s) {
    s.uniforms.skT = W.skyU.top; s.uniforms.skH = W.skyU.hor; s.uniforms.sD = W.skyU.sun; s.uniforms.sC = W.skyU.sunC;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\\nuniform vec3 skT,skH,sD,sC;').replace('#include <envmap_fragment>', '#include <envmap_fragment>\\nvec3 Vv=normalize(vViewPosition),Rw=(vec4(reflect(-Vv,normal),0.)*viewMatrix).xyz;vec3 ck=mix(skH,skT,clamp(Rw.y*1.5,0.,1.));ck=mix(skH*.3,ck,smoothstep(-.1,.08,Rw.y));float os=smoothstep(.0,.03,dot(diffuseColor.rgb,vec3(.33))),fr=pow(1.-clamp(dot(normal,Vv),0.,1.),4.);outgoingLight=mix(outgoingLight,ck,(.03+.4*fr)*(.45+.55*os))+sC*pow(max(dot(Rw,sD),0.),180.)*.8;');
  };
"""),
 # retrovisores con brazo y espejo, rejilla con lamas y matrícula en blanco con su banda azul
 ("bx(s * (w / 2 + .06), belt + .04, hl * .3, .16, .12, .1, dk);","bx(s * (w / 2 + .0), belt + .05, hl * .3, .1, .035, .05, dk); bx(s * (w / 2 + .1), belt + .03, hl * .3, .17, .13, .09, P); bx(s * (w / 2 + .1), belt + .045, hl * .3 - .05, .14, .1, .015, lin('#9fb4c2'));"),
 ("  bx(0, hood - .28, hl - .04, w * .42, .12, .08, dk);\n","  bx(0, hood - .3, hl - .04, w * .46, .15, .08, dk); [0, 1, 2].forEach(function (i) { bx(0, hood - .28 + i * .042, hl + .003, w * .43, .012, .012, lin('#a9b0b5')); }); [[hl + .034, .44, 1], [-hl - .034, .5, -1]].forEach(function (q) { bx(-q[2] * .225, q[1], q[0], .045, .13, .006, lin('#1f4fa0')); bx(0, q[1] - .012, q[0] - q[2] * .022, .54, .154, .03, dk); });\n"),
])
P('site/js/game.js',[
 # dirección progresiva: el teclado gira poco a poco y cuanto más corres, menos ángulo
 ("  if (c) { var steer = (K.a || K.arrowleft ? 1 : 0) - (K.d || K.arrowright ? 1 : 0) - joy.x,","  if (c) { var steer = volante(c, dt, (K.a || K.arrowleft ? 1 : 0) - (K.d || K.arrowright ? 1 : 0), -joy.x, K[' '] || btn.hand),"),
 ("// ---------- patrullas ----------","""// ---------- volante ----------
function volante(c, dt, tec, pal, freno) {
  if (c.vt === undefined) c.vt = 0; var v = Math.abs(A.speed(c)), x;
  if (tec) { if (c.vt * tec < 0) c.vt += tec * 6 * dt; c.vt = clamp(c.vt + tec * lerp(3.1, 2.1, clamp(v / 25, 0, 1)) * dt, -1, 1); } else c.vt -= clamp(c.vt, -5 * dt, 5 * dt);
  x = tec ? (c.vt < 0 ? -1 : 1) * Math.pow(Math.abs(c.vt), 1.2) : c.vt; if (Math.abs(pal) > .02) x = (pal < 0 ? -1 : 1) * Math.pow(Math.min(1, Math.abs(pal)), 1.5);
  // ángulo que aguantan las ruedas a esa velocidad, frente al que pediría A.drive
  var tope = Math.min(.6, Math.atan((freno ? 26 : 18) * c.K.wb * 2 / Math.max(1, v * v))); return clamp(x, -1, 1) * Math.min(1, tope / lerp(.62, .13, clamp(v / 38, 0, 1)));
}
// ---------- patrullas ----------"""),
])
P('site/js/world.js',[
 # sombra anclada a la rejilla del mapa de sombras para que no tiemble al andar
 ("W.sun.color.copy(sc); W.sun.intensity = si; W.sun.position.set(focus.x + s.x * 200, s.y * 200 + 2, focus.z + s.z * 200); W.sun.target.position.set(focus.x, 0, focus.z);","W.sun.color.copy(sc); W.sun.intensity = si; var hl = Math.hypot(s.x, s.z) || 1, rx = s.z / hl, rz = -s.x / hl, ux = -s.y * s.x / hl, uz = -s.y * s.z / hl, tx = 156 / W.sun.shadow.mapSize.x, pa = Math.round((focus.x * rx + focus.z * rz) / tx) * tx, pb = Math.round((focus.x * ux + focus.z * uz) / tx) * tx, fx = rx * pa + ux * pb / (s.y * s.y), fz = rz * pa + uz * pb / (s.y * s.y); W.sun.position.set(fx + s.x * 200, s.y * 200, fz + s.z * 200); W.sun.target.position.set(fx, 0, fz);"),
 # viento en árboles, palmeras y matas
 ("  M.veg.onBeforeCompile = function (s) { s.fragmentShader","  function viento(s, f) { s.uniforms.vt = W.seaU.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\\nuniform float vt;').replace('#include <begin_vertex>', '#include <begin_vertex>\\n#ifdef USE_INSTANCING\\nfloat vh=max(0.,position.y),vp=instanceMatrix[3].x*.13+instanceMatrix[3].z*.09,vk=' + f + ';transformed.xz+=vec2(sin(vt*1.15+vp)+.4*sin(vt*2.7+vp*2.),cos(vt*.9+vp))*vk;transformed.y+=sin(vt*2.3+vp+position.x*1.7+position.z*1.3)*vk*.35*min(1.,length(position.xz));\\n#endif\\n'); }\n  M.veg.onBeforeCompile = function (s) { viento(s, 'min(.11,vh*vh*.0035+vh*.014)'); s.fragmentShader"),
 # suelo: grano muy fino que se apaga con la distancia
 ("float dn=texture2D(dt,vW*.31).r*texture2D(dt,vW*.043+.3).r*1.78;diffuseColor.rgb*=mix(1.,dn,' + amp + ');","float dn=texture2D(dt,vW*.31).r*texture2D(dt,vW*.043+.3).r*1.78;diffuseColor.rgb*=mix(1.,dn,' + amp + ');float dz=1./gl_FragCoord.w,dk=1.-smoothstep(5.,26.,dz);if(dk>0.){float g1=texture2D(dt,vW*1.37+.17).r,g2=texture2D(dt,vW.yx*3.1).r;diffuseColor.rgb*=1.+dk*' + amp + '*((g1-.74)*.75+(g2-.74)*.5);}"),
 # fachadas: relieve leve a partir de la claridad de su propia textura
 ("vec3 V3=normalize(vP-cameraPosition),N3=normalize(vN2)","float zz=1./gl_FragCoord.w,bk=(1.-smoothstep(14.,55.,zz))*(1.-gs);if(bk>0.){float lu=dot(tx.rgb,vec3(.3,.6,.1));vec3 px=dFdx(vP),py=dFdy(vP),bn=normalize(vN2),r1=cross(py,bn),r2=cross(bn,px);float de=dot(px,r1);vec3 gr=sign(de)*(dFdx(lu)*r1+dFdy(lu)*r2)*.03;vec3 pn=normalize(max(abs(de),1e-6)*bn-gr);outgoingLight*=clamp(1.+(dot(pn,sD)-dot(bn,sD))*1.1*bk,.72,1.3);}vec3 V3=normalize(vP-cameraPosition),N3=normalize(vN2)"),
])
