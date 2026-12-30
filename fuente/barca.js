  // --- Plaça de la Barca: fuente con una barca de trencadís. Diseño propio del juego, no copia la escultura real.
  // Ejes: s a lo largo del paseo, o hacia el mar
  (function () {
    var X0 = 45.5, Z0 = -9, ax = .538, az = .843, nx = .843, nz = -.538, F = chunk(X0, Z0, 'flat'), C = new Buf(), rr = rng(1492), i, j, k, one = lin('#ffffff');
    function at(s, o) { return [X0 + ax * s + nx * o, Z0 + az * s + nz * o]; }
    var HUL = [0, 0, 1024, 256], VEL = [0, 256, 640, 640], VAS = [0, 900, 1024, 120], PAL = [650, 260, 120, 500], BAN = [780, 260, 240, 120], CUB = [780, 390, 240, 240], NAR = [780, 640, 240, 60];
    // malla de n × m puntos con la textura estirada encima
    function malla(n, m, f, t, rep) { var b = C.p.length / 3; for (var u = 0; u <= n; u++) for (var v = 0; v <= m; v++) { var q = f(u / n, v / m), U = rep ? (u / n * rep) : u / n; C.v(q[0], q[1], q[2], 0, 1, 0, one, (t[0] + 2 + U * (t[2] - 4)) / 1024, 1 - (t[1] + 2 + (1 - v / m) * (t[3] - 4)) / 1024); } for (u = 0; u < n; u++) for (v = 0; v < m; v++) { var a = b + u * (m + 1) + v; C.i.push(a, a + m + 1, a + m + 2, a, a + m + 2, a + 1); } }
    function P3(s, y, o) { var p = at(s, o); return [p[0], y, p[1]]; }
    // vaso ovalado: cara exterior, borde ancho y cara interior
    var RA = 3.9, RB = 2.35; function ova(t, e) { return [Math.cos(t * 6.2832) * (RA + e), Math.sin(t * 6.2832) * (RB + e)]; }
    malla(48, 1, function (u, v) { var q = ova(u, .06 - v * .06); return P3(q[0], .02 + v * .6, q[1]); }, VAS); trozos(16, 3, function (u, v) { var q = ova(u, -v * .34); return P3(q[0], .62, q[1]); }); malla(48, 1, function (u, v) { var q = ova(u, -.34); return P3(q[0], .62 - v * .4, q[1]); }, VAS);
    function trozos(n, m, f) { for (var a = 0; a < n; a++) (function (a) { malla(m, 1, function (u, v) { return f((a + u) / n, v); }, NAR); })(a); }
    // casco: del borde a la quilla, con las puntas levantadas
    var LH = 2.75; function bor(x) { return 1.28 + .62 * Math.pow(Math.abs(x), 2.4); } function anc(x) { return 1.02 * Math.pow(1 - Math.pow(Math.abs(x), 2.3), .75); }
    [1, -1].forEach(function (g) { malla(28, 7, function (u, v) { var x = u * 2 - 1, w = Math.sqrt(v), y = lerp(.28, bor(x), v), e = 1 - .14 * (1 - v); return P3(x * LH * e, y, g * anc(x) * (.25 + .75 * w)); }, HUL); });
    malla(20, 2, function (u, v) { var x = (u * 2 - 1) * .95; return P3(x * LH, bor(x) - .22, (v * 2 - 1) * anc(x) * .95); }, CUB);
    [1, -1].forEach(function (g) { trozos(7, 4, function (u, v) { var x = u * 2 - 1; return P3(x * LH, bor(x) + .05, g * (anc(x) + .07 - v * .2)); }); trozos(7, 4, function (u, v) { var x = u * 2 - 1; return P3(x * LH, bor(x) - .07 + v * .12, g * (anc(x) + .07)); }); });
    // roda y codaste
    [1, -1].forEach(function (g) { malla(8, 1, function (u, v) { var a = u * 6.2832; return P3(g * (LH + .02) + Math.cos(a) * .09, 1.1 + v * 1.12, Math.sin(a) * .09); }, [PAL[0], PAL[1], 90, 120]); });
    // palo, entena y vela latina hinchada
    function tubo(p, q, r0, r1, t) { var d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(d[0], d[1], d[2]), D = new T.Vector3(d[0] / l, d[1] / l, d[2] / l), A1 = new T.Vector3(nx, 0, nz), B1 = new T.Vector3().crossVectors(D, A1).normalize(); A1.crossVectors(B1, D).normalize(); malla(10, 1, function (u, v) { var a = u * 6.2832, r = lerp(r0, r1, v), c = Math.cos(a) * r, s = Math.sin(a) * r; return [p[0] + d[0] * v + A1.x * c + B1.x * s, p[1] + d[1] * v + A1.y * c + B1.y * s, p[2] + d[2] * v + A1.z * c + B1.z * s]; }, t); }
    tubo(P3(-.15, 1.05, 0), P3(.1, 5.15, 0), .15, .1, PAL); var V0 = [-2.5, 2.05], V1 = [1.55, 6.35], V2 = [2.2, 2.15]; tubo(P3(V0[0] - .12, V0[1] - .12, .14), P3(V1[0] + .1, V1[1] + .1, .14), .07, .055, PAL);
    malla(16, 16, function (u, v) { // u por la entena, v del puño a la entena
      var a = [lerp(V0[0], V1[0], u), lerp(V0[1], V1[1], u)], s = lerp(V2[0], a[0], v), y = lerp(V2[1], a[1], v), h = Math.sin(v * 3.1416) * Math.sin(Math.min(1, u * .9 + .08) * 3.1416) * .55; return P3(s, y, .2 + h); }, VEL);
    var bol = at(.1, 0); F.add(new T.SphereGeometry(.13, 10, 8), new T.Matrix4().makeTranslation(bol[0], 5.25, bol[1]), lin('#e8902c'));
    // bancos de trencadís y pavimento
    [-6.1, 6.1].forEach(function (s) { [[.3, 1], [-.3, -1]].forEach(function (q) { malla(1, 1, function (u, v) { return P3(s + q[0], .05 + v * .42, (u * 2 - 1) * 1.1); }, BAN); }); [1.1, -1.1].forEach(function (o) { malla(1, 1, function (u, v) { return P3(s + (u * 2 - 1) * .3, .05 + v * .42, o); }, NAR); }); malla(1, 1, function (u, v) { return P3(s + (v * 2 - 1) * .3, .47, (u * 2 - 1) * 1.1); }, BAN); });
    function disco(ea, eb, y, c) { var P = []; for (var m = 0; m < 40; m++) { var t = m / 40 * 6.2832, q = at(Math.cos(t) * ea, Math.sin(t) * eb); P.push(q[0], q[1]); } tri(F, P, y, function () { return [0, 0]; }, c); }
    disco(7.4, 4.9, .05, lin('#b77a6c')); disco(7.1, 4.6, .06, lin('#cdbfa6')); disco(5.1, 3.5, .068, lin('#b77a6c')); disco(4.85, 3.25, .076, lin('#d8ccb4'));
    // agua
    var ag = new Buf(), id = [], c0 = at(0, 0), aq = lin('#3aa6bf'); id.push(ag.v(c0[0], .5, c0[1], 0, 1, 0, aq)); for (k = 0; k <= 40; k++) { var e = ova(k / 40, -.33), p = at(e[0], e[1]); id.push(ag.v(p[0], .5, p[1], 0, 1, 0, aq)); if (k) ag.i.push(id[0], id[k + 1], id[k]); }
    var am = new T.Mesh(ag.geo(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); am.receiveShadow = true; am.matrixAutoUpdate = false; scene.add(am);
    // chorros: arcos desde el borde hacia el casco
    var NJ = 12, NP = 13, pos = new Float32Array(NJ * NP * 3), jg = new T.BufferGeometry(); jg.setAttribute('position', new T.BufferAttribute(pos, 3)); jg.boundingSphere = new T.Sphere(new T.Vector3(X0, 1, Z0), 6); var jt = new T.Points(jg, new T.PointsMaterial({ color: 0xeefaff, size: .13, map: tex(canvas(32, 32, function (g) { var q = g.createRadialGradient(16, 16, 1, 16, 16, 15); q.addColorStop(0, '#fff'); q.addColorStop(.55, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); })), transparent: true, opacity: .8, depthWrite: false })); scene.add(jt);
    // choques
    function solid(ra, rb, h) { var c = [], s = 0; for (var m = 0; m < 14; m++) { var t = m / 14 * 6.2832; c.push(at(Math.cos(t) * ra, Math.sin(t) * rb)); } c.forEach(function (q, m) { var w = c[(m + 1) % 14]; s += q[0] * w[1] - w[0] * q[1]; }); if (s < 0) c.reverse(); put(c, h); }
    function put(c, h) { var xs = c.map(function (q) { return q[0]; }), zs = c.map(function (q) { return q[1]; }), o = { p: [].concat.apply([], c), x0: Math.min.apply(0, xs), x1: Math.max.apply(0, xs), z0: Math.min.apply(0, zs), z1: Math.max.apply(0, zs), h: h, i: -1 }; W.bgrid.put(o.x0 - 3, o.z0 - 3, o.x1 + 3, o.z1 + 3, o); }
    solid(RA + .05, RB + .05, .62); [-6.1, 6.1].forEach(function (s) { var c = [at(s - .3, -1.1), at(s + .3, -1.1), at(s + .3, 1.1), at(s - .3, 1.1)], a = 0; c.forEach(function (q, m) { var w = c[(m + 1) % 4]; a += q[0] * w[1] - w[0] * q[1]; }); if (a < 0) c.reverse(); put(c, .47); });
    var sh = W.sinHierba; W.sinHierba = function (x, z) { return Math.hypot(x - X0, z - Z0) < 8 || sh(x, z); };

    // --- texturas de trencadís: rejilla deformada de trozos de azulejo con junta clara
    var tx = tex(canvas(1024, 1024, function (g) {
      g.fillStyle = '#eee9dc'; g.fillRect(0, 0, 1024, 1024);
      function mos(t, cel, col) { var nx2 = Math.ceil(t[2] / cel), ny = Math.ceil(t[3] / cel), J = [], x, y; for (y = 0; y <= ny; y++) for (x = 0; x <= nx2; x++) J.push([(x + (x && x < nx2 ? (rr() - .5) * .75 : 0)) * t[2] / nx2, (y + (y && y < ny ? (rr() - .5) * .75 : 0)) * t[3] / ny]); g.save(); g.beginPath(); g.rect(t[0], t[1], t[2], t[3]); g.clip(); g.fillStyle = '#e6e0d2'; g.fillRect(t[0], t[1], t[2], t[3]);
        for (y = 0; y < ny; y++) for (x = 0; x < nx2; x++) { var q = [J[y * (nx2 + 1) + x], J[y * (nx2 + 1) + x + 1], J[(y + 1) * (nx2 + 1) + x + 1], J[(y + 1) * (nx2 + 1) + x]], cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, tr = rr() < .4 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2, 3]]; tr.forEach(function (T3) { var mx = 0, my = 0; T3.forEach(function (n) { mx += q[n][0] / T3.length; my += q[n][1] / T3.length; }); var c = col(mx / t[2], my / t[3]); if (Array.isArray(c)) c = c[Math.floor(rr() * c.length)]; g.fillStyle = c; g.beginPath(); T3.forEach(function (n, a) { var X1 = t[0] + mx + (q[n][0] - mx) * .88, Y1 = t[1] + my + (q[n][1] - my) * .88; if (a) g.lineTo(X1, Y1); else g.moveTo(X1, Y1); }); g.closePath(); g.fill(); if (rr() < .3) { g.fillStyle = 'rgba(255,255,255,.16)'; g.fill(); } }); } g.restore(); }
      var COB = ['#1f4fa3', '#2a62bd', '#183f86'], TUR = ['#2fa5b5', '#4bbcc4', '#23889c'], BLA = ['#fbfaf4', '#f1ede0', '#ffffff'], NAA = ['#ef8a26', '#f59c33', '#de7418'], VER = ['#3f8f45', '#5aa651', '#2f7438'], AMA = ['#f5cf55', '#f8dc7e', '#efc03c'];
      mos(HUL, 17, function (u, v) { var x = Math.abs(u * 2 - 1); if (Math.hypot((x - .8) * 5.4, (v - .3) * 1.35) < .1) return '#1b2430'; if (Math.hypot((x - .8) * 5.4, (v - .3) * 1.35) < .24) return BLA; if (v < .13) return BLA; if (v < .3) return COB; if (v < .52) return Math.abs((u * 14 % 1) - .5) * .36 + .3 > v ? AMA : TUR; if (v < .64) return BLA; return COB; });
      // vela: olas abajo, rama de naranjo en medio y cielo cálido
      var N2 = [[.3, .56], [.44, .43], [.55, .6], [.66, .37], [.78, .52], [.62, .22], [.83, .3], [.9, .66], [.4, .7]], HO = [[.37, .5], [.5, .51], [.6, .48], [.72, .45], [.7, .29], [.86, .42], [.48, .66], [.86, .59], [.57, .33]];
      mos(VEL, 19, function (u, v) { var o = N2.some(function (p) { return Math.hypot(u - p[0], v - p[1]) < .058; }); if (o) return NAA; if (HO.some(function (p, m) { var dx = u - p[0], dy = v - p[1], a = m * 1.1, X2 = dx * Math.cos(a) + dy * Math.sin(a), Y2 = -dx * Math.sin(a) + dy * Math.cos(a); return Math.hypot(X2 / .075, Y2 / .032) < 1; })) return VER; var w = v + Math.sin(u * 15) * .035; if (w > .9) return COB; if (w > .82) return TUR; if (w > .78) return BLA; return v < .2 ? ['#cfe6ea', '#e4f0ee', '#b9dbe2'] : v < .5 ? BLA : ['#fdf0c9', '#fbe6ae', '#fffaf0']; });
      mos(VAS, 15, function (u, v) { var w = v + Math.sin(u * 75) * .16; return v < .12 || v > .9 ? COB : w < .42 ? BLA : w < .6 ? TUR : ['#2a62bd', '#2fa5b5', '#1f4fa3']; });
      mos(PAL, 15, function (u, v) { return Math.floor(v * 16 + u * 2) % 4 === 0 ? NAA : Math.floor(v * 16 + u * 2) % 4 === 2 ? COB : BLA; });
      mos(BAN, 15, function (u, v) { return Math.hypot((u * 4 % 1) - .5, v - .5) < .24 ? NAA : Math.hypot((u * 4 % 1) - .5, v - .5) < .36 ? VER : BLA; });
      mos(CUB, 17, function () { return ['#c98f52', '#b87d42', '#d6a066']; }); mos(NAR, 13, function () { return NAA; });
    })); tx.anisotropy = 8;
    var ge = C.geo(); ge.computeVertexNormals(); var mt = new T.MeshLambertMaterial({ map: tx, side: T.DoubleSide, vertexColors: true, emissive: 0xffe2b0, emissiveMap: tx, emissiveIntensity: 0 }), me = new T.Mesh(ge, mt); me.castShadow = me.receiveShadow = true; me.matrixAutoUpdate = false; scene.add(me);
    W.barca = { x: X0, z: Z0, at: at, tick: function (t, night) { mt.emissiveIntensity = night * .42; for (var j = 0; j < NJ; j++) { var u = (j + .5) / NJ, a = ova(u, -.36), b = [a[0] * .8, a[1] * .52]; for (var m = 0; m < NP; m++) { var f = (m / NP + t * 1.15 + j * .37) % 1, q = at(lerp(a[0], b[0], f), lerp(a[1], b[1], f)), n = (j * NP + m) * 3; pos[n] = q[0]; pos[n + 1] = .52 + 4 * f * (1 - f) * .62; pos[n + 2] = q[1]; } } jg.attributes.position.needsUpdate = true; } };
  })();
