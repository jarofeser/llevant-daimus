  // --- Bloque rojo de Roger de Llúria con Piles, medido sobre fotos de calle.
  // Ejes locales: u por Piles (0..51.6), v por Roger de Llúria (0..36.1), con el origen en la esquina de las dos calles.
  // Cada cara se dibuja con f(a, d): a a lo largo, d hacia fuera de la línea de fachada
  (function () {
    var A = [-406.1, -287.8], U = 51.6, V = 36.1, pu = [.8226, -.5686], pv = [.5686, .8226], F = chunk(-374.7, -287.5, 'flat'), C = new Buf(), L = new Buf(), rr = rng(77), i, k;
    var red = lin('#b76960'), redD = lin('#a0544e'), wh = lin('#efeeea'), whd = lin('#d6d4ce'), one = lin('#ffffff'), al = lin('#c9cdd0'), brn = lin('#6b4a35'), ceil = lin('#b9b4aa'), mar = lin('#a3a7ab'), pav = lin('#b06d64'), pave = lin('#d6c6b6'), gls = lin('#c6c8c4'), dk = lin('#2b2c2e');
    var Y0 = 1.5, S1 = 4.6, FH = 2.9, TOP = S1 + 5 * FH;
    function W2(u, v) { return [A[0] + pu[0] * u + pv[0] * v, A[1] + pu[1] * u + pv[1] * v]; }
    function face(fn, d, n) { return { at: fn, dx: d[0], dz: d[1], nx: n[0], nz: n[1] }; }
    var PI = face(function (a, d) { return W2(a, -d); }, pu, [-pv[0], -pv[1]]), JA = face(function (a, d) { return W2(a, V + d); }, pu, pv), LL = face(function (a, d) { return W2(-d, a); }, pv, [-pu[0], -pu[1]]), ES = face(function (a, d) { return W2(U + d, a); }, pv, pu);
    function B(f, a, y, d, l, h, w, c, t) { var p = f.at(a, d); F.box(p[0], y, p[1], l, h, w, f.dx, f.dz, c, t); }
    // caja definida por sus límites: a0..a1, d0..d1
    function X(f, a0, a1, d0, d1, y0, y1, c, t) { B(f, (a0 + a1) / 2, y0, (d0 + d1) / 2, a1 - a0, y1 - y0, d1 - d0, c, t); if (y0 > 2.5) q4(F, [[a0, d0], [a1, d0], [a1, d1], [a0, d1]].map(function (q) { q = f.at(q[0], q[1]); return [q[0], y0, q[1]]; }), [0, -1, 0], c); }
    function q4(M, P, n, c, uv) { // cuadrilátero que siempre mira hacia n
      var a = P[0], b = P[1], e = P[2], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2], s = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
      var id = P.map(function (p, m) { return M.v(p[0], p[1], p[2], n[0], n[1], n[2], c, uv ? uv[m][0] / 1024 : 0, uv ? 1 - uv[m][1] / 1024 : 0); }); if (s > 0) M.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); else M.i.push(id[0], id[2], id[1], id[0], id[3], id[2]);
    }
    function Q(f, a0, a1, y0, y1, d, t, c, M) { var p = f.at(a0, d), q = f.at(a1, d), x0 = t[0] + .5, x1 = t[0] + t[2] - .5, v0 = t[1] + t[3] - .5, v1 = t[1] + .5; if (f.dx * f.nz - f.dz * f.nx > 0) { var s = x0; x0 = x1; x1 = s; } q4(M || C, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], [f.nx, 0, f.nz], c || one, [[x1, v0], [x0, v0], [x0, v1], [x1, v1]]); if (!M && (t === SHH || t === WIN) && rr() < .75) Q(f, a0 + .08, a1 - .08, t === SHH ? y0 : y0, t === SHH ? lerp(y0, y1, .5) : y1 - .06, d + .02, LIT, one, L); }
    // pared lateral, perpendicular a la cara
    function side(f, a, d0, d1, y0, y1, dir, t, c) { var p = f.at(a, d0), q = f.at(a, d1); q4(C, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], [f.dx * dir, 0, f.dz * dir], c || one, [[t[0] + 1, t[1] + t[3] - 1], [t[0] + t[2] - 1, t[1] + t[3] - 1], [t[0] + t[2] - 1, t[1] + 1], [t[0] + 1, t[1] + 1]]); }
    var CON = [0, 0, 512, 128], STU = [512, 0, 256, 256], DOR = [768, 0, 256, 256], LAT = [0, 128, 512, 384], SHU = [512, 256, 160, 160], SHH = [672, 256, 160, 160], WIN = [832, 256, 160, 160], GAR = [0, 512, 256, 192], STR = [256, 512, 512, 64], GRI = [256, 592, 160, 208], MAR = [416, 592, 200, 60], AWN = [416, 660, 256, 40], AWB = [416, 704, 256, 40], SIG = [620, 592, 200, 80], ACU = [832, 416, 128, 100], LIT = [832, 592, 160, 160];

    // estuco rojo sobre un paño: trozos de unos 6 m para que las manchas no se estiren
    function stucco(f, a0, a1, y0, y1, d, c) { var n = Math.max(1, Math.round((a1 - a0) / 6)); for (var m = 0; m < n; m++) Q(f, lerp(a0, a1, m / n), lerp(a0, a1, (m + 1) / n), y0, y1, d, STU, c); }

    // antepecho de hormigón: tramos rectos; el tramo con hueco baja por el centro y lleva la barandilla de barras
    function para(p, q, y, cut, hh) {
      var l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l, nx = p[2], nz = p[3], H1 = hh || .98, H0 = .6, th = .11, e = Math.min(1, l * .17), br = cut ? [[0, H1], [e, H1], [e + .42, H0], [l - e - .42, H0], [l - e, H1], [l, H1]] : [[0, H1], [l, H1]], yb = y - .27, m;
      function pt(s, h, o) { return [p[0] + dx * s - nx * o, h, p[1] + dz * s - nz * o]; }
      function uv(s, h) { return [CON[0] + 2 + (s % 40) / 40 * 508, CON[1] + 126 - (h - yb) / 1.36 * 124]; }
      for (m = 1; m < br.length; m++) { var a = br[m - 1], b = br[m], P = [pt(a[0], yb, 0), pt(b[0], yb, 0), pt(b[0], y + b[1], 0), pt(a[0], y + a[1], 0)]; q4(C, P, [nx, 0, nz], one, [uv(a[0] * 3 + p[0] * 0, yb), uv(b[0] * 3, yb), uv(b[0] * 3, y + b[1]), uv(a[0] * 3, y + a[1])]); q4(F, [pt(a[0], y, th), pt(b[0], y, th), pt(b[0], y + b[1], th), pt(a[0], y + a[1], th)], [-nx, 0, -nz], whd); q4(F, [pt(a[0], y + a[1], 0), pt(b[0], y + b[1], 0), pt(b[0], y + b[1], th), pt(a[0], y + a[1], th)], [0, 1, 0], wh); }
      F.box(p[0] + dx * l / 2 + nx * .025, y - .29, p[1] + dz * l / 2 + nz * .025, l + .03, .2, .05, dx, dz, whd);
      if (cut) { var r0 = e + .12, r1 = l - e - .12, c = pt((r0 + r1) / 2, 0, th / 2);[.7, .81, .94].forEach(function (h, z) { F.box(c[0], y + h, c[2], r1 - r0 - (z < 2 ? .16 : 0), .035, .035, dx, dz, al); }); var np = Math.max(2, Math.round((r1 - r0) / 1.5)); for (m = 0; m <= np; m++) { c = pt(lerp(r0 + .3, r1 - .3, m / np), 0, th / 2); F.box(c[0], y + H0, c[2], .04, .38, .04, dx, dz, al); } }
    }
    // cadena de puntos (a, d) de una cara, con la normal hacia fuera; cuts dice qué tramos llevan hueco
    function chain(f, P, y, cuts, hh) { for (var m = 1; m < P.length; m++) { var a = P[m - 1], b = P[m], l = Math.hypot(b[0] - a[0], b[1] - a[1]), na = -(b[1] - a[1]) / l, nd = (b[0] - a[0]) / l, n = [f.dx * na + f.nx * nd, f.dz * na + f.nz * nd], p = f.at(a[0], a[1]), q = f.at(b[0], b[1]); para([p[0], p[1], n[0], n[1]], [q[0], q[1]], y, cuts.indexOf(m) >= 0, hh); } }
    function slab(f, P, y) { var w = [].concat.apply([], P.map(function (p) { return f.at(p[0], p[1]); })), Pw = P.map(function (p) { return f.at(p[0], p[1]); }); slabAt(F, Pw, y); }
    function awn(f, a0, a1, d, y, t) { Q(f, a0, a1, y - .3, y, d, t); B(f, (a0 + a1) / 2, y - .02, d - .06, a1 - a0, .09, .1, whd); }

    // --- cuerpo
    var WD = -2.1, J = [7.2, 13.4, 19.6, 25.8, 32, 38.2, 44.4];
    X(PI, 0, U, -V - WD, WD, S1 - .3, TOP, red); // plantas altas
    X(PI, .8, U - .8, -V + 2.6, -4.3, 0, S1 - .3, redD); // planta baja, retranqueada
    // remate: losa blanca que vuela sobre las terrazas
    X(PI, -.45, U + .45, -V - .2, .2, TOP, TOP + .3, wh); (function () { var a = [W2(.5, .8), W2(U - .5, .8), W2(U - .5, V - .8), W2(.5, V - .8)]; tri(F, [].concat.apply([], a), TOP + .33, function () { return [0, 0]; }, lin('#8f5a4d')); })();
    [[.5, U - .5, -1, -.8], [.5, U - .5, -V + .8, -V + 1]].forEach(function (r) { X(PI, r[0], r[1], r[2], r[3], TOP + .3, TOP + .62, wh); });[.5, U - .7].forEach(function (a) { X(PI, a, a + .2, -V + .8, -.8, TOP + .3, TOP + .62, wh); });
    [[2, 5, 16.2, 19.4], [U - 5, U - 2, 16.2, 19.4]].forEach(function (r) { X(PI, r[0], r[1], -r[3], -r[2], TOP + .3, TOP + 2.5, red); X(PI, r[0] - .1, r[1] + .1, -r[3] - .1, -r[2] + .1, TOP + 2.5, TOP + 2.66, wh); });
    [[9.7, 14.7, 10.2, 18.2], [24, 29, 9.8, 17.8], [38.9, 43.9, 9.8, 17.8]].forEach(function (r) { X(PI, r[0], r[1], -r[3], -r[2], TOP + .3, TOP + 1.1, wh, dk); }); for (i = 0; i < 9; i++) X(PI, 10 + i * 3.7, 10.9 + i * 3.7, -6 - (i % 3), -5.4 - (i % 3), TOP + .3, TOP + 1.2, i % 2 ? al : whd); B(PI, 6, TOP + 2.6, -18, .05, 2.6, .05, al); B(PI, 6, TOP + 4.9, -18, 1, .04, .04, al); B(PI, 6, TOP + 4.6, -18, .7, .04, .04, al);

    // --- fachadas largas: Piles y jardín
    [PI, JA].forEach(function (f, fi) {
      for (k = 0; k < 5; k++) {
        var y = S1 + k * FH, yc = y + FH - .27; stucco(f, 0, U, y, yc, WD + .015);
        // viviendas de esquina, con el antepecho que dobla hacia la calle
        [0, 1].forEach(function (s) {
          function m(a) { return s ? U - a : a; } var P = [[m(.0), -.1], [m(5.9), -.1], [m(6.35), -.6], [m(6.8), -.6]], S = [[m(.0), WD], [m(.0), -.1], [m(5.9), -.1], [m(6.35), -.6], [m(6.8), -.6], [m(6.8), WD]]; slab(f, S, y); if (s) P.reverse(); chain(f, P, y, [s ? 3 : 1]);
          var w = [m(1.3), m(3.6)].sort(function (a, b) { return a - b; }), w2 = [m(4.5), m(5.9)].sort(function (a, b) { return a - b; }); Q(f, w[0], w[1], y + .02, y + 2.15, WD + .03, rr() < .55 ? SHU : SHH); Q(f, w2[0], w2[1], y + .95, y + 2.15, WD + .03, rr() < .6 ? SHU : SHH);
          if (rr() < .55) { w = [m(1.4), m(5.6)].sort(function (a, b) { return a - b; }); awn(f, w[0], w[1], -.16, yc - .01, rr() < .5 ? AWN : AWB); }
        });
        for (i = 0; i < 6; i++) {
          var a0 = J[i] + .4, a1 = J[i + 1] - .4; P = [[a0, -.6], [a0 + .38, -.6], [a0 + .8, -.1], [a1 - .8, -.1], [a1 - .38, -.6], [a1, -.6]]; slab(f, [[a0, WD]].concat(P, [[a1, WD]]), y); chain(f, P, y, [3]);
          Q(f, a0 + .45, a0 + 2.65, y + .02, y + 2.15, WD + .03, rr() < .6 ? SHU : rr() < .5 ? GRI : SHH); Q(f, a1 - 1.75, a1 - .45, y + .95, y + 2.15, WD + .03, rr() < .65 ? SHU : WIN);
          if (rr() < .6) awn(f, a0 + .95, a1 - .95, -.16, yc - .01, rr() < .5 ? AWN : AWB); else if (rr() < .25) for (var c = 0; c < 6; c++) B(f, a0 + 1.2 + c * .5, yc - .42, -.2, .16, .3, .03, [wh, wh, lin('#4aa3a0'), wh, lin('#c9b8d8'), wh][c]);
        }
        // separadores: cajón rojo a la altura del antepecho y mampara acristalada hasta el techo
        J.forEach(function (a) { X(f, a - .4, a + .4, WD, -.42, y - .29, y + .98, red); X(f, a - .03, a + .03, WD, -.55, y + .98, yc, gls); X(f, a - .05, a + .05, -.6, -.5, y + .98, yc, wh); X(f, a - .05, a + .05, -1.35, -1.27, y + .98, yc, wh); });
      }
      X(f, 0, U, WD, -.2, S1 - .32, S1 - .27, ceil);
      // planta baja: zócalo, terraza corrida con antepecho, pilares y dintel rojos
      var GA = -.8, GW = -2.6, segs = fi ? [[.9, U - .9]] : [[.9, 17.5], [21.7, 29.9], [34.1, U - .9]];
      segs.forEach(function (g, gi) {
        X(f, g[0], g[1], GW - 1.8, GA - .08, 0, Y0 - .28, redD); stucco(f, g[0], g[1], 0, Y0 - .28, GA - .06, lin('#d8c4c0')); if (fi) { X(f, g[0], g[1], GA - .2, GA, Y0 - .3, Y0 + .8, red); X(f, g[0], g[1], GA - .3, GA + .06, Y0 + .8, Y0 + .95, wh); }
        var bays = []; J.forEach(function (a) { if (a > g[0] + 2.5 && a < g[1] - 2.5) bays.push(a); }); bays = [g[0]].concat(bays, [g[1]]);
        if (!fi) for (i = 1; i < bays.length; i++) { chain(f, [[bays[i - 1], GA], [bays[i], GA]], Y0, [1]); var z0 = bays[i - 1] + .45, z1 = bays[i] - .45; Q(f, z0, z1, .82, 1.13, GA - .03, [STR[0], STR[1], Math.min(512, (z1 - z0) / 6 * 512), STR[3]]); }
        stucco(f, g[0], g[1], Y0, S1 - .3, GW, lin('#e6d6d2')); X(f, g[0], g[1], GW - .3, GA, S1 - .75, S1 - .31, red);
        bays.forEach(function (a, m) { var o = m === 0 ? .22 : m === bays.length - 1 ? -.22 : 0; X(f, a + o - .22, a + o + .22, GW, GA - .16, Y0 - .2, S1 - .6, red); });
        for (i = 1; i < bays.length; i++) { var b0 = bays[i - 1], b1 = bays[i]; Q(f, b0 + .8, b0 + 2.9, Y0, Y0 + 2.2, GW + .02, rr() < .5 ? GRI : SHU); if (b1 - b0 > 5) Q(f, b1 - 2.2, b1 - .8, Y0 + .9, Y0 + 2.2, GW + .02, SHU); if (rr() < .65) awn(f, b0 + .5, b1 - .5, GA + .03, S1 - .77, rr() < .5 ? AWN : AWB); }
      });
    });
    // portales de Piles: escalera de mármol, barandilla y puerta de aluminio dorado
    [19.6, 32].forEach(function (a, n) {
      var a0 = a - 2.1, a1 = a + 2.1, m; for (m = 0; m < 9; m++) { X(PI, a0, a1, -4.4, -.75 - m * .3, m / 9 * Y0, (m + 1) / 9 * Y0, m % 2 ? mar : lin('#8b9096'), lin('#b9bcbf')); }
      side(PI, a0, -4.3, -.8, 0, S1 - .3, 1, STU); side(PI, a1, -4.3, -.8, 0, S1 - .3, -1, STU); Q(PI, a0, a1, Y0, S1 - .3, -4.28, STU, lin('#cbb6b2')); Q(PI, a - 1.35, a + 1.35, Y0, Y0 + 2.35, -4.25, DOR); X(PI, a0, a1, -4.3, -.95, S1 - .55, S1 - .3, red); X(PI, a0 - .2, a1 + .2, -1.15, -.8, S1 - .75, S1 - .31, red); Q(PI, a - .3, a + .3, S1 - .62, S1 - .42, -.78, [SIG[0] + 4 + n * 100, SIG[1] + 44, 90, 32]);
      for (m = 0; m < 8; m++) { var s = m / 7; B(PI, a1 - .12, .25 + s * Y0 + .55, -.9 - s * 2.5, .05, .05, .42, dk); if (m % 2) B(PI, a1 - .12, .1 + s * Y0, -.9 - s * 2.5, .04, .75, .04, dk); }
    });

    // --- testeros: Roger de Llúria y el lado del jardín del este
    [LL, ES].forEach(function (f, fi) {
      for (k = 0; k < 5; k++) {
        var y = S1 + k * FH, yc = y + FH - .27; stucco(f, 2.1, 5, y, yc, .015); stucco(f, V - 5, V - 2.1, y, yc, .015); stucco(f, 9, V - 9, y - .02, y + FH, .015);
        [0, 1].forEach(function (s) {
          function m(a) { return s ? V - a : a; } function o(a, b) { a = m(a); b = m(b); return a < b ? [a, b] : [b, a]; } var t;
          // terraza de esquina: el antepecho sigue como banda blanca bajo la ventana
          var P = [[m(.1), .3], [m(5), .3]]; slab(f, [[m(.1), 0], [m(.1), .3], [m(5), .3], [m(5), 0]], y); slab(f, [[m(.1), -.5], [m(.1), .02], [m(2.1), .02], [m(2.1), -.5]], y - .001);
          // el tramo abierto lleva barandilla; el resto es macizo
          var Pa = [[m(.1), .3], [m(2.9), .3]], Pb = [[m(2.9), .3], [m(5), .3]]; if (s) { Pa.reverse(); Pb.reverse(); } chain(f, Pa, y, [1]); chain(f, Pb, y, []);
          t = [[m(.1), -.1], [m(.1), .3]]; var c0 = f.at(m(.1), .1); F.box(c0[0], y - .27, c0[1], .11, 1.25, .42, f.dx, f.dz, wh);
          t = o(3.3, 4.75); Q(f, t[0], t[1], y + 1, y + 2.25, .03, rr() < .8 ? SHU : SHH); X(f, t[0] - .08, t[1] + .08, 0, .07, y + 2.25, y + 2.31, redD);
          t = o(.35, 2.1); X(f, t[0], t[1], -.75, -.3, yc - .34, yc, red); // viga roja en voladizo
          if (rr() < .7) { t = o(1.45, 2.05); X(f, t[0], t[1], -1.3, -.5, y + 1.75, y + 2.3, wh); Q(f, t[0], t[1], y + 1.75, y + 2.3, -.48, ACU); }
          // celosía de la escalera
          t = o(5, 9); X(f, t[0], t[1], -.02, .1, y - .27, y - .02, wh); Q(f, t[0], t[1], y - .02, yc, .06, LAT); X(f, t[0], t[0] + .1, 0, .1, y, yc, wh); X(f, t[1] - .1, t[1], 0, .1, y, yc, wh);
        });
        [10.4, 13.35, 15.65, 20.45, 22.75, 25.7].forEach(function (a) { Q(f, a - .58, a + .58, y + 1.08, y + 2.18, .03, rr() < .86 ? SHU : WIN); X(f, a - .62, a + .62, 0, .06, y + 2.18, y + 2.24, redD); }); X(f, 9.3, V - 9.3, 0, .09, y + 1, y + 1.07, wh);
      }
      // canto blanco del forjado y ménsulas
      X(f, .1, V - .1, -.9, .12, S1 - .3, S1 - .02, wh); X(f, .4, V - .4, -.9, -.02, S1 - .34, S1 - .3, ceil);[2.4, 5.3, 9.1, V - 9.1, V - 5.3, V - 2.4].forEach(function (a) { X(f, a - .18, a + .18, -.8, .0, S1 - .62, S1 - .3, red); });
      // planta baja
      var g = -.8; X(f, .9, V - .9, g - .3, g - .02, 0, S1 - .3, red); stucco(f, 2.4, V - 2.4, 1.6, S1 - .3, g + .005); stucco(f, 1, V - 1, 0, 1.6, g + .005, lin('#dfcfcc'));
      [0, 1].forEach(function (s) {
        function m(a) { return s ? V - a : a; } function o(a, b) { a = m(a); b = m(b); return a < b ? [a, b] : [b, a]; } var t, P = [[m(.8), g + .3], [m(4.9), g + .3]]; if (s) P.reverse();
        if (!s || fi) { chain(f, P, Y0, []); t = o(.8, 4.9); X(f, t[0], t[1], g, g + .2, 0, Y0 - .28, redD); X(f, t[0], t[0] + .12, g, g + .3, Y0 - .27, Y0 + .98, wh); X(f, t[1] - .12, t[1], g, g + .3, Y0 - .27, Y0 + .98, wh); Q(f, t[0] + .5, t[1] - .5, .82, 1.13, g + .22, [STR[0], STR[1], 260, STR[3]]); } else { t = o(.8, 3.2); X(f, t[0], t[1], g, g + .2, Y0 + .8, Y0 + .95, wh); }
        t = o(2.7, 4.5); Q(f, t[0], t[1], Y0 + 1, Y0 + 2.3, g + .03, SHU);
        if (!fi) { // garaje, con jamba blanca y rampa
          t = o(5.5, 8.4); Q(f, t[0], t[1], 0, 2.05, g + .02, [420, 760, 10, 10], dk); Q(f, t[0] + .5, t[1] - .1, 0, 1.95, g + .035, GAR); X(f, t[0] - .02, t[0] + .5, g, g + .06, 0, 2.05, wh); X(f, t[0], t[1], g, g + .08, 2.02, 2.14, redD); Q(f, t[0] + 1.2, t[0] + 1.5, 2.5, 2.95, g + .03, [822, 420, 8, 8]); X(f, t[0], t[1], g, 2.4, .06, .1, lin('#8c4b48')); [t[0], t[1]].forEach(function (a) { X(f, a - .09, a + .09, g, 1.5, .05, .42, redD, wh); });
        } else { t = o(6.2, 7.5); Q(f, t[0], t[1], Y0 + 1, Y0 + 2.2, g + .03, SHU); }
      });
      [[9.9, 11.1, SHU], [20.4, 21.6, SHU], [24.2, 25.4, WIN], [26.6, 27.4, SHU]].forEach(function (w) { Q(f, w[0], w[1], Y0 + 1, Y0 + 2.15, g + .03, w[2]); X(f, w[0] - .06, w[1] + .06, g, g + .08, Y0 + .93, Y0 + 1, redD); });
      [[12.4, 13.7], [22.3, 23.5]].forEach(function (w) { Q(f, w[0], w[1], Y0 + .5, Y0 + 2.55, g + .03, [LAT[0], LAT[1], 168, 266]); });[[9.6, 14], [20.2, 26]].forEach(function (w) { Q(f, w[0], w[1], .82, 1.13, g + .03, [STR[0], STR[1], 360, STR[3]]); });
      // portal: pilar rojo, puerta dorada y escalera de mármol que sale a la acera
      Q(f, 14.9, 17.1, Y0, Y0 + 2.5, g + .035, DOR); X(f, 17.1, 18.8, g, .02, 0, S1 - .3, red); stucco(f, 17.1, 18.8, 0, S1 - .3, .03); for (i = 0; i < 8; i++) X(f, 14.9, 17.1, g, 1.75 - i * .3, i / 8 * Y0, (i + 1) / 8 * Y0, i % 2 ? mar : lin('#8b9096'), lin('#b9bcbf'));
      [14.95, 17.05].forEach(function (a) { for (i = 0; i < 9; i++) { var s = i / 8; B(f, a, s * Y0 * .98 + .84, 1.65 - s * 2.1, .06, .06, .32, brn); B(f, a, s * Y0 * .98 + .5, 1.65 - s * 2.1, .04, .04, .32, brn); if (i % 2 === 0) B(f, a, s * Y0 * .9, 1.65 - s * 2.1, .06, .9, .06, brn); } });
    });

    // --- acera de baldosa y jardineras
    function lid(f, a0, a1, d0, d1, y, c) { var P = [f.at(a0, d0), f.at(a1, d0), f.at(a1, d1), f.at(a0, d1)]; tri(F, [].concat.apply([], P), y, function () { return [0, 0]; }, c); }
    lid(PI, -4, U + 4, -1.2, .55, .075, pav); lid(LL, -.5, V, -1.2, 4, .07, pav); lid(ES, -.5, V, -1.2, 2.2, .07, pav); for (i = 0; i < 13; i++) lid(LL, i * 2.8, i * 2.8 + 1.2, 2.35, 4, .082, pave);
    function bed(f, a0, a1, d0, d1, big) { X(f, a0, a1, d0, d0 + .12, 0, .3, whd); X(f, a0, a1, d1 - .12, d1, 0, .3, whd); X(f, a0, a0 + .12, d0, d1, 0, .3, whd); X(f, a1 - .12, a1, d0, d1, 0, .3, whd); lid(f, a0, a1, d0, d1, .2, lin('#5b4636')); for (var s = a0 + .7; s < a1 - .4; s += 1.15) { var p = f.at(s, (d0 + d1) / 2 + (rr() - .5) * .3), g = .6 + rr() * .3; plant('bush', p[0], p[1], g, (big ? .85 : .6) * (.75 + rr() * .5), one); } }
    [[1.5, 6.4], [9, 14.6], [24, 28.4], [36.6, 42], [45, 50]].forEach(function (b) { bed(PI, b[0], b[1], -.68, .62, 1); });[[.2, 4.6], [9.8, 14], [20, 26.4], [31.5, 35.5]].forEach(function (b, n) { bed(LL, b[0], b[1], .3, 1.7, n % 2); });[[1, 13.6], [20, 34]].forEach(function (b) { bed(ES, b[0], b[1], .2, 1.6, 1); });
    // --- plaza reservada para personas con discapacidad, junto a la acera de Piles, con su señal
    (function () {
      function isa(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(-8, -40, 8, 0, 7); g.fill(); g.beginPath(); g.moveTo(-7, -26); g.lineTo(-4, 6); g.lineTo(20, 6); g.lineTo(30, 32); g.lineTo(39, 28); g.stroke(); g.beginPath(); g.moveTo(-5, -11); g.lineTo(17, -11); g.stroke(); g.lineWidth = 8; g.beginPath(); g.arc(-3, 14, 25, .5, 4.1); g.stroke(); g.restore(); }
      var t = tex(canvas(512, 256, function (g) { g.fillStyle = '#2b62a8'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#f4f4f0'; g.lineWidth = 14; g.strokeRect(9, 9, 494, 238); isa(g, 256, 130, 1.75); g.globalCompositeOperation = 'destination-out'; for (var n = 0; n < 260; n++) { g.fillStyle = 'rgba(0,0,0,' + rr() * .4 + ')'; g.fillRect(rr() * 512, rr() * 256, 2 + rr() * 14, 1 + rr() * 4); } })), t2 = tex(canvas(128, 192, function (g) { g.fillStyle = '#2257a5'; g.fillRect(0, 0, 128, 192); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(5, 5, 118, 182); g.fillStyle = '#fff'; g.font = '700 74px Arial,sans-serif'; g.textAlign = 'center'; g.fillText('P', 64, 74); isa(g, 62, 132, .92); }));
      function hoja(P, n, tx, tr) { var M = new Buf(); q4(M, P, n, one, [[0, 1024], [1024, 1024], [1024, 0], [0, 0]]); var e = new T.Mesh(M.geo(), new T.MeshLambertMaterial({ map: tx, vertexColors: true, transparent: tr, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); e.matrixAutoUpdate = false; e.receiveShadow = true; scene.add(e); }
      // se lee desde la calzada, mirando al edificio
      var c = [PI.at(16.6, 4.95), PI.at(11.4, 4.95), PI.at(11.4, 2.75), PI.at(16.6, 2.75)], y = .085; hoja(c.map(function (p) { return [p[0], y, p[1]]; }), [0, 1, 0], t, true);
      B(PI, 11.1, 0, 2.25, .07, 2.9, .07, al); X(PI, 10.78, 11.42, 2.29, 2.31, 2, 2.96, al); c = [PI.at(11.42, 2.33), PI.at(10.78, 2.33)]; hoja([[c[0][0], 2, c[0][1]], [c[1][0], 2, c[1][1]], [c[1][0], 2.96, c[1][1]], [c[0][0], 2.96, c[0][1]]], [PI.nx, 0, PI.nz], t2, false);
      W.reservada = PI.at(14, 3.85).concat(Math.atan2(PI.dx, PI.dz));
    })();

    // --- pista de tenis del jardín, entre el bloque y el edificio siguiente
    (function () {
      var g0 = lin('#56765b'), rj = lin('#8e5147'), ln = lin('#f1efe8'), po = lin('#7f8a88'), gw = lin('#7fa462'), u0 = -2.6, u1 = 12, v0 = 40.2, v1 = 77, m; function ln2(a, b, c, d) { lid(PI, a, b, -d, -c, .1, ln); }
      lid(PI, u0, u1, -v1, -v0, .08, g0); lid(PI, .1, 8.9, -72.4, -47.8, .09, rj); [.3, 8.6].forEach(function (a) { ln2(a, a + .07, 48.2, 72); }); [48.2, 53.7, 66.5, 71.93].forEach(function (b) { ln2(.3, 8.67, b, b + .07); }); ln2(4.45, 4.52, 53.7, 66.5);
      // red
      X(PI, -.5, -.42, -60.14, -60.06, 0, 1.1, dk); X(PI, 9.4, 9.48, -60.14, -60.06, 0, 1.1, dk); X(PI, -.45, 9.45, -60.12, -60.08, .92, 1, wh); for (m = 0; m < 5; m++) X(PI, -.45, 9.45, -60.11, -60.09, .12 + m * .17, .135 + m * .17, dk); for (m = 0; m < 34; m++) X(PI, -.4 + m * .29, -.385 + m * .29, -60.11, -60.09, .1, .92, dk);
      // tapia verde al fondo y vallado metálico hacia la calle
      X(PI, u1, u1 + .2, -v1, -v0, 0, 1.25, gw, wh); solid([W2(u1, v0), W2(u1 + .2, v0), W2(u1 + .2, v1), W2(u1, v1)], 1.3); var K = new Buf();
      function fence(a, b, c, d) { var l = Math.hypot(b - a, d - c), n = Math.max(1, Math.round(l / 3.1)), p = W2(a, c), q = W2(b, d), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l; for (var i = 0; i <= n; i++) F.box(lerp(p[0], q[0], i / n), 0, lerp(p[1], q[1], i / n), .07, 3, .07, dx, dz, po); [1.5, 2.96].forEach(function (y) { F.box((p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2, l, .05, .05, dx, dz, po); }); q4(K, [[p[0], .05, p[1]], [q[0], .05, q[1]], [q[0], 2.95, q[1]], [p[0], 2.95, p[1]]], [-dz, 0, dx], one, [[0, 0], [l * 1024 / .3, 0], [l * 1024 / .3, 2.9 * 1024 / .3], [0, 2.9 * 1024 / .3]]); solid([[p[0] - dz * .08, p[1] + dx * .08], [q[0] - dz * .08, q[1] + dx * .08], [q[0] + dz * .08, q[1] - dx * .08], [p[0] + dz * .08, p[1] - dx * .08]], 3); }
      fence(u0, u0, v0, 60.6); fence(u0, u0, 62, v1); fence(u0, u1, v0, v0); fence(u0, u1, v1, v1); X(PI, u0 - .04, u0 + .04, -62, -60.6, 2.25, 2.33, po); X(PI, u0 - 1.3, u0, -60.66, -60.58, .1, .16, po, po); X(PI, u0 - 1.3, u0, -60.66, -60.58, 2.14, 2.2, po); X(PI, u0 - 1.34, u0 - 1.28, -60.66, -60.58, .1, 2.2, po); X(PI, u0 - 1.3, u0, -60.66, -60.58, 1.1, 1.16, po);
      var kt = tex(canvas(64, 64, function (g) { g.clearRect(0, 0, 64, 64); g.strokeStyle = 'rgba(120,130,126,.75)'; g.lineWidth = 1.7; [0, 32].forEach(function (o) { g.beginPath(); g.moveTo(o - 32, 0); g.lineTo(o + 32, 64); g.moveTo(o + 32, 0); g.lineTo(o - 32, 64); g.stroke(); g.beginPath(); g.moveTo(o, 0); g.lineTo(o + 64, 64); g.moveTo(o + 64, 0); g.lineTo(o, 64); g.stroke(); }); })); kt.wrapS = kt.wrapT = T.RepeatWrapping; kt.anisotropy = 4;
      var e = new T.Mesh(K.geo(), new T.MeshLambertMaterial({ map: kt, vertexColors: true, side: T.DoubleSide, transparent: true, depthWrite: false })); e.matrixAutoUpdate = false; scene.add(e);
    })();

    W.sinHierba = function (x, z) { x -= A[0]; z -= A[1]; var a = x * pu[0] + z * pu[1], b = x * pv[0] + z * pv[1]; return a > -4 && a < U + 3 && b > -2 && b < 78 && (b < V + 4 || a < 12); };

    // --- choques
    function solid(c, h) { var s = 0; c.forEach(function (q, m) { var w = c[(m + 1) % c.length]; s += q[0] * w[1] - w[0] * q[1]; }); if (s < 0) c.reverse(); var xs = c.map(function (q) { return q[0]; }), zs = c.map(function (q) { return q[1]; }), o = { p: [].concat.apply([], c), x0: Math.min.apply(0, xs), x1: Math.max.apply(0, xs), z0: Math.min.apply(0, zs), z1: Math.max.apply(0, zs), h: h, i: -1 }; W.bgrid.put(o.x0 - 3, o.z0 - 3, o.x1 + 3, o.z1 + 3, o); }
    solid([W2(.5, .8), W2(U - .5, .8), W2(U - .5, V - .7), W2(.5, V - .7)], TOP);[LL, ES].forEach(function (f) { solid([f.at(14.9, -.6), f.at(17.1, -.6), f.at(17.1, 1.75), f.at(14.9, 1.75)], 1.2); solid([f.at(17.1, -.6), f.at(18.8, -.6), f.at(18.8, .02), f.at(17.1, .02)], 4); });

    // --- texturas
    var tx = tex(canvas(1024, 1024, function (g) {
      function R0(t, c) { g.fillStyle = c; g.fillRect(t[0], t[1], t[2], t[3]); } g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024); var x, y, n;
      // hormigón: juntas de encofrado y chorretones
      R0(CON, '#eeece7'); for (n = 0; n < 60; n++) { g.fillStyle = 'rgba(120,112,98,' + rr() * .07 + ')'; g.fillRect(rr() * 500, rr() * 30, 3 + rr() * 9, 30 + rr() * 90); } for (x = 0; x < 512; x += 34) { g.fillStyle = 'rgba(110,104,94,.2)'; g.fillRect(x, 0, 1.5, 100); } g.fillStyle = 'rgba(105,98,88,.35)'; g.fillRect(0, 100, 512, 2); g.fillStyle = 'rgba(150,140,122,.14)'; g.fillRect(0, 103, 512, 25);
      // estuco
      R0(STU, '#bb6d64'); for (n = 0; n < 700; n++) { g.fillStyle = rr() < .5 ? 'rgba(255,190,170,.035)' : 'rgba(60,10,10,.035)'; g.fillRect(512 + rr() * 250, rr() * 250, 2 + rr() * 6, 2 + rr() * 6); } var q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, 'rgba(40,5,5,.22)'); q.addColorStop(.16, 'rgba(40,5,5,0)'); q.addColorStop(.9, 'rgba(40,5,5,0)'); q.addColorStop(1, 'rgba(40,5,5,.12)'); g.fillStyle = q; g.fillRect(512, 0, 256, 256);
      // celosía: rejilla de piezas con aspa calada
      function lattice(t, nx, ny) { R0(t, '#e9e7e1'); var w = t[2] / nx, h = t[3] / ny; g.save(); g.beginPath(); g.rect(t[0], t[1], t[2], t[3]); g.clip(); for (var a = 0; a < nx; a++) for (var b = 0; b < ny; b++) { var cx = t[0] + (a + .5) * w, cy = t[1] + (b + .5) * h; g.save(); g.translate(cx, cy); g.fillStyle = '#6a625d'; for (var m = 0; m < 4; m++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -h * .06); g.lineTo(-w * .22, -h * .38); g.lineTo(w * .22, -h * .38); g.closePath(); g.fill(); } g.fillRect(-w * .1, -h * .1, w * .2, h * .2); g.strokeStyle = '#c9c5bc'; g.lineWidth = 1; g.strokeRect(-w / 2, -h / 2, w, h); g.restore(); } g.restore(); }
      lattice(LAT, 17, 12); lattice(STR, 20, 2);
      // persianas y ventanas
      function shut(t, h) { R0(t, '#dcd7cc'); g.fillStyle = '#6d2a27'; g.fillRect(t[0], t[1], t[2], 5); g.fillStyle = '#f3f1ea'; g.fillRect(t[0] + 5, t[1] + 5, 150, 150); if (h < 1) { g.fillStyle = '#39434a'; g.fillRect(t[0] + 9, t[1] + 9, 142, 142); g.fillStyle = 'rgba(190,210,220,.22)'; g.beginPath(); g.moveTo(t[0] + 20, t[1] + 150); g.lineTo(t[0] + 70, t[1] + 60); g.lineTo(t[0] + 110, t[1] + 60); g.lineTo(t[0] + 60, t[1] + 150); g.fill(); g.fillStyle = '#e8e6df'; g.fillRect(t[0] + 77, t[1] + 9, 6, 142); } var H = 146 * h; if (h > .05) { g.fillStyle = '#e9e5da'; g.fillRect(t[0] + 7, t[1] + 7, 146, H); for (var y = 0; y < H; y += 7) { g.fillStyle = 'rgba(120,110,92,.34)'; g.fillRect(t[0] + 7, t[1] + 7 + y, 146, 1.6); } } g.fillStyle = 'rgba(30,20,20,.28)'; g.fillRect(t[0], t[1], t[2], 12); }
      shut(SHU, 1); shut(SHH, .5); shut(WIN, 0);
      // puerta del portal
      R0(DOR, '#8a6a42');[0, 1, 2].forEach(function (m) { var X0 = 776 + [0, 78, 172][m], w = [70, 86, 70][m]; g.fillStyle = '#2f2a26'; g.fillRect(X0, 8, w, 52); g.fillStyle = '#33383a'; g.fillRect(X0, 68, w, 180); g.fillStyle = 'rgba(200,215,220,.25)'; g.fillRect(X0 + 8, 76, w * .35, 160); }); g.fillStyle = '#b48f5b'; g.fillRect(768, 60, 256, 7); g.fillRect(848, 150, 92, 9); g.fillRect(848, 8, 5, 248); g.fillRect(940, 8, 5, 248);
      // garaje
      R0(GAR, '#6e1f22'); for (x = 0; x < 256; x += 12) { g.fillStyle = 'rgba(20,0,0,.35)'; g.fillRect(x, 512, 4, 192); g.fillStyle = 'rgba(255,170,160,.1)'; g.fillRect(x + 6, 512, 3, 192); } g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 512, 256, 22);
      // reja de tijera
      R0(GRI, '#2c2623'); g.strokeStyle = '#a08a63'; g.lineWidth = 3; for (x = 0; x < 160; x += 20) { g.beginPath(); g.moveTo(256 + x + 10, 592); g.lineTo(256 + x + 10, 800); g.stroke(); } g.lineWidth = 2; for (y = 592; y < 790; y += 40) for (x = 0; x < 160; x += 20) { g.beginPath(); g.moveTo(256 + x, y); g.lineTo(276 + x, y + 38); g.moveTo(276 + x, y); g.lineTo(256 + x, y + 38); g.stroke(); } g.strokeStyle = '#d9d4c8'; g.lineWidth = 8; g.strokeRect(260, 596, 152, 200);
      [[AWN, '#7a4a34'], [AWB, '#a9835c']].forEach(function (a) { R0(a[0], '#efe9dc'); g.fillStyle = a[1]; for (x = 0; x < 256; x += 16) g.fillRect(a[0][0] + x, a[0][1], 8, 40); g.fillStyle = 'rgba(40,30,20,.25)'; g.fillRect(a[0][0], a[0][1], 256, 6); });
      R0([420, 760, 10, 10], '#ffffff');
      // rótulos: calle y números
      R0(SIG, '#f4f4f0'); g.fillStyle = '#2b5a94'; g.fillRect(620, 592, 200, 40); g.fillStyle = '#fff'; g.font = '700 22px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Carrer Piles', 720, 613); g.fillStyle = '#333'; g.font = '700 26px Arial,sans-serif'; g.fillText('3', 669, 652); g.fillText('5', 769, 652);
      q = g.createLinearGradient(0, 592, 0, 752); q.addColorStop(0, '#ffe2a6'); q.addColorStop(1, '#e9ab5c'); R0(LIT, '#000'); g.fillStyle = q; g.fillRect(832, 592, 160, 160); g.fillStyle = 'rgba(120,70,30,.5)'; g.fillRect(908, 592, 7, 160); g.fillRect(842, 592, 16, 160);
      R0(ACU, '#e4e2dc'); g.fillStyle = '#8d908f'; g.beginPath(); g.arc(882, 466, 40, 0, 7); g.fill(); g.strokeStyle = '#d5d5d0'; g.lineWidth = 2; for (n = 8; n < 40; n += 7) { g.beginPath(); g.arc(882, 466, n, 0, 7); g.stroke(); }
    })); tx.anisotropy = 8;
    var e = new T.Mesh(C.geo(), new T.MeshLambertMaterial({ map: tx, vertexColors: true, side: T.DoubleSide })); e.matrixAutoUpdate = false; e.receiveShadow = true; scene.add(e); W.rojo = e;
    e = new T.Mesh(L.geo(), new T.MeshBasicMaterial({ map: tx, transparent: true, side: T.DoubleSide })); e.matrixAutoUpdate = false; e.visible = false; scene.add(e); W.rojoN = e;
  })();
