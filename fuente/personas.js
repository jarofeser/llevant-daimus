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
