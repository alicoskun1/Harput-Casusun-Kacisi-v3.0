/* =====================================================================
   KARAKTER.JS — Marcus, Artuklu askerleri, Hayalet ve at
   Marcus ile askerlerin ağı modeller.js içinde (v4 modelinin ayakta duran,
   kemikli hâli). Burada iskelete bağlanır ve hesapla canlandırılır.
   ===================================================================== */
const Karakter = (() => {
  let M = null; const geo = {};
  // ---- Sıkıştırılmış ağları aç ----
  async function yukle() {
    const bin = Uint8Array.from(atob(MODELLER.veri), (c) => c.charCodeAt(0)); delete MODELLER.veri;
    const ham = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); M = MODELLER;
    const T = { int32: Int32Array, int16: Int16Array, int8: Int8Array, uint8: Uint8Array };
    const oku = (ad, k, fark, bol) => { const [o, l, t] = M.akis[ad], s = new T[t](ham, o, l), n = l / k, c = new Float32Array(l); for (let a = 0; a < k; a++) { let v = 0; for (let i = 0; i < n; i++) { v = fark ? (((v + s[a * n + i]) << 16) >> 16) : s[a * n + i]; c[i * k + a] = v / bol; } } return c; };
    for (const p of ['m_', 'a_', 'b_', 'h_']) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(oku(p + 'pos', 3, true, M.olcek), 3)); g.setAttribute('normal', new THREE.BufferAttribute(oku(p + 'nor', 3, false, 127), 3));
      const r = oku(p + 'col', 3, false, 255); for (let i = 0; i < r.length; i++) r[i] *= r[i]; g.setAttribute('color', new THREE.BufferAttribute(r, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(oku(p + 'mat', 1, false, 1), 1));
      if (p !== 'h_') { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(oku(p + 'si', 4, false, 1), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(oku(p + 'sw', 4, false, 255), 4)); }
      const [o, l] = M.akis[p + 'idx'], s = new Int32Array(ham, o, l), I = new Uint32Array(l); let v = 0; for (let i = 0; i < l; i++) I[i] = v += s[i]; g.setIndex(new THREE.BufferAttribute(I, 1)); geo[p] = g;
    }
  }
  // ---- Ten, kumaş, pullu zırh, demir, saç: tek malzeme, köşe türüne göre ----
  function govdeMalzemesi(renk = 0xffffff, koyu = 1) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, side: THREE.DoubleSide, envMap: Malzeme.K.demir.envMap, envMapIntensity: 0.55 }), uR = { value: new THREE.Color(renk) }; m.ortak = false;
    m.onBeforeCompile = (s) => {
      s.uniforms.uRenk = uR;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aMat; flat varying float vMat; varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position; vMat = aMat;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        flat varying float vMat; varying vec3 vRest; uniform vec3 uRenk; float gYuk = 0.0, gBag = 0.0;
        float kh(vec3 p){ return fract(sin(dot(p, vec3(17.17,51.71,93.53)))*17371.193); }
        float kn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z); }
        float pul(vec3 r, out float bag){ float u = abs(r.x) > 0.27 ? (r.z*1.4 + r.y*0.6) : atan(r.x, r.z)*0.17; float v = abs(r.x) > 0.27 ? (abs(r.x)*0.75 - r.y*0.65) : r.y;
          float s = v/0.040, k = floor(s), fy = fract(s), fx = fract(u/0.024 + 0.5*mod(k,2.0)); float a = smoothstep(0.0,0.13,fx)*smoothstep(1.0,0.87,fx)*smoothstep(0.0,0.10,fy)*smoothstep(1.0,0.96,fy);
          bag = smoothstep(0.075,0.04,length(vec2((fx-0.5)*0.6,(fy-0.78)))); return a*(0.55+0.45*(1.0-fy)) + a*0.25*(1.0-pow(abs(fx-0.5)*2.0,2.0)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float ptl = kn(vRest*46.0)*0.6 + kn(vRest*130.0)*0.4;
        if (vMat < 0.5) { diffuseColor.rgb *= 0.86 + 0.24*ptl; }
        else if (vMat < 1.5 || vMat > 5.5) { float dok = sin((vRest.x+vRest.z)*1500.0)*sin(vRest.y*1500.0); gYuk = ptl*0.0011; diffuseColor.rgb *= ${koyu.toFixed(2)} * (0.80 + 0.34*ptl) * (1.0 + 0.07*dok*smoothstep(3.0,0.8,length(vViewPosition))); if (vMat > 5.5 && vMat < 6.5) diffuseColor.rgb *= uRenk; }
        else if (vMat < 2.5) { float h = pul(vRest, gBag); gYuk = h*0.0042; diffuseColor.rgb = mix(diffuseColor.rgb*(0.30+0.85*h), vec3(0.12,0.05,0.03), gBag*0.85) * (0.75+0.4*ptl); }
        else if (vMat < 3.5) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17,0.075,0.035), 0.45*smoothstep(0.45,0.75,ptl)); gYuk = ptl*0.0009; }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        if (vMat < 0.5) roughnessFactor = 0.52 + 0.2*ptl; else if (vMat < 1.5 || (vMat > 5.5 && vMat < 6.5)) roughnessFactor = 0.95; else if (vMat < 2.5) roughnessFactor = mix(0.40 + 0.25*ptl, 0.95, gBag); else if (vMat < 3.5) roughnessFactor = 0.5 + 0.3*ptl; else if (vMat < 4.5) roughnessFactor = 0.62; else if (vMat < 5.5) roughnessFactor = 0.08; else roughnessFactor = 0.6;`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (vMat > 1.5 && vMat < 2.5) metalnessFactor = 0.78*(1.0-gBag); else if (vMat > 2.5 && vMat < 3.5) metalnessFactor = 0.65;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); float yk = smoothstep(9.0, 2.5, length(vViewPosition)); vec3 gr = sign(det)*(clamp(dFdx(gYuk),-0.004,0.004)*r1 + clamp(dFdy(gYuk),-0.004,0.004)*r2)*yk; normal = normalize(abs(det)*normal - gr); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (vMat < 0.5) { float kn2 = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0); totalEmissiveRadiance += diffuseColor.rgb*vec3(0.10,0.035,0.02)*kn2; }`);
    }; m.customProgramCacheKey = () => 'govde' + koyu; return m;
  }

  // ---- İskelet: eklem yerleri modelden gelir; sıfır duruş = kollar aşağıda ----
  const EK = () => M.eklem, _a = new THREE.Vector3(), _b = new THREE.Vector3();
  function iskelet(pre, mal) {
    const e = EK(), B = {}, y = (ad, ata, p) => { const o = new THREE.Bone(); o.position.set(...p); if (ata) B[ata].add(o); B[ad] = o; return o; }, f = (a, b) => [e[a][0] - e[b][0], e[a][1] - e[b][1], e[a][2] - e[b][2]], u = (a, b) => _a.set(...e[a]).distanceTo(_b.set(...e[b]));
    const kok = new THREE.Group(), kalca = y('kalca', null, e.kalca); kok.add(kalca); y('govde', 'kalca', [0, 0, 0]); y('gogus', 'govde', f('gogus', 'govde')); y('bas', 'gogus', f('bas', 'gogus'));
    for (const s of 'LR') { y('kol' + s, 'gogus', f('kol' + s, 'gogus')); y('on' + s, 'kol' + s, [0, -u('on' + s, 'kol' + s), 0]); y('el' + s, 'on' + s, [0, -u('el' + s, 'on' + s), 0]); y('bacak' + s, 'kalca', f('bacak' + s, 'kalca')); y('diz' + s, 'bacak' + s, [0, -u('diz' + s, 'bacak' + s), 0]); y('ayak' + s, 'diz' + s, [0, -u('ayak' + s, 'diz' + s), 0]); }
    // bağlama duruşu: her kemik modeldeki yönüne döndürülür
    const q = {}, as = new THREE.Vector3(0, -1, 0), yon = (a, b) => new THREE.Vector3(...e[b]).sub(new THREE.Vector3(...e[a])).normalize(); for (const k of M.kemik) q[k] = new THREE.Quaternion();
    for (const s of 'LR') { q['kol' + s].setFromUnitVectors(as, yon('kol' + s, 'on' + s)); q['on' + s].setFromUnitVectors(yon('kol' + s, 'on' + s), yon('on' + s, 'el' + s)).multiply(q['kol' + s]); q['el' + s].copy(q['on' + s]); q['bacak' + s].setFromUnitVectors(as, yon('bacak' + s, 'diz' + s)); q['diz' + s].setFromUnitVectors(as, yon('diz' + s, 'ayak' + s)); }
    const ters = M.kemik.map((k) => new THREE.Matrix4().compose(new THREE.Vector3(...e[k]), q[k], new THREE.Vector3(1, 1, 1)).invert());
    const me = new THREE.SkinnedMesh(geo[pre], mal); me.bind(new THREE.Skeleton(M.kemik.map((k) => B[k]), ters), new THREE.Matrix4()); me.castShadow = me.receiveShadow = true; me.frustumCulled = false; kok.add(me);
    return Object.assign({ kok, ag: me, L1: u('diz' + 'L', 'bacakL'), L2: u('ayakL', 'dizL'), topuk: e.ayakL[1] }, B);
  }
  function giydir(i, tarif) { for (const k in tarif) { const a = new Yigin(), b = new Yigin(); tarif[k](a, b); for (const [y, m] of [[a, Malzeme.K.duz], [b, Malzeme.K.demir]]) if (y.t) { const me = new THREE.Mesh(y.bitir(), m); me.castShadow = me.receiveShadow = true; i[k].add(me); } } }

  // ---- MARCUS: yırtık keten gömlek, ip kuşak, çıplak ayak, kopuk kelepçeler ----
  const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
  function marcus() {
    const i = iskelet('m_', govdeMalzemesi(0xffffff, 0.72)); i.tip = 'marcus';
    i.zincir = ['L', 'R'].map((s, n) => { // kelepçeden sarkan kopuk halkalar
      const g = new THREE.Group(), y = new Yigin(); for (let k = 0; k < (n ? 6 : 4); k++) y.P(S.halka(0.019, 0.0058), { p: [0, -0.012 - k * 0.029, 0], r: [0, k % 2 ? 1.57 : 0, 0], s: [0.8, 1.15, 1], c: 0x8a8178 }); const m = new THREE.Mesh(y.bitir(), Malzeme.K.demir); m.castShadow = true; g.add(m); g.position.set(n ? -0.045 : 0.045, 0.035, 0); i['el' + s].add(g); return { g, a: 0, v: 0 };
    }); return i;
  }
  function zincirSalla(i, hiz, dt) { for (const z of i.zincir) { const h = Math.sin((i.faz || 0) * 1 + (z === i.zincir[0] ? 0 : 3.1)) * Math.min(1, hiz / 4) * 0.55; z.v += ((h - z.a) * 42 - z.v * 5) * dt; z.a += z.v * dt; z.g.parent.getWorldQuaternion(_q1).invert(); i.kok.getWorldQuaternion(_q2); z.g.quaternion.copy(_q1).multiply(_q2).multiply(new THREE.Quaternion().setFromAxisAngle(_a.set(1, 0, 0), z.a)); } }

  // ---- ARTUKLU ASKERİ: kaftan + pullu zırh + konik miğfer ----
  function asker(o = {}) {
    const i = iskelet('a_', govdeMalzemesi(o.renk || 0x7a2a22)); i.tip = 'asker'; i.uzak = new THREE.SkinnedMesh(geo.b_, i.ag.material); i.uzak.bind(i.ag.skeleton, i.ag.bindMatrix); i.uzak.castShadow = i.uzak.receiveShadow = true; i.uzak.frustumCulled = false; i.uzak.visible = false; i.kok.add(i.uzak); i.mizrak = true; const mg = o.migfer || (o.komutan ? 0xb99a5e : 0xa9a7a4);
    giydir(i, {
      bas: (a, m) => {
        m.P(S.torna([[0.101, 0.105], [0.106, 0.112], [0.105, 0.135], [0.098, 0.162], [0.083, 0.196], [0.060, 0.226], [0.036, 0.252], [0.017, 0.278], [0.007, 0.318], [0, 0.33]], 28), { p: [0, 0.012, 0.033], s: [0.90, 1, 1.09], c: mg }); m.P(S.halka(0.106, 0.0075), { p: [0, 0.124, 0.033], r: [Math.PI / 2, 0, 0], s: [0.90, 1.09, 1], c: 0xc9a24a });
        for (let n = 0; n < 8; n++) { const q = n / 8 * 6.283; m.P(S.kutu, { p: [Math.sin(q) * 0.079 * 0.9, 0.190, 0.033 + Math.cos(q) * 0.082 * 1.09], s: [0.007, 0.125, 0.005], r: [Math.cos(q) * -0.55, 0, Math.sin(q) * 0.55], c: 0xb08c48 }); }
        m.P(S.kutu, { p: [0, 0.103, 0.148], s: [0.016, 0.062, 0.007], r: [-0.08, 0, 0], c: 0xc9a24a });
        // zırh ense örtüsü (önü açık)
        const g = new THREE.CylinderGeometry(0.100, 0.150, 0.21, 26, 7, true, 0.72, Math.PI * 2 - 1.44); m.P(g, { p: [0, 0.022, 0.018], s: [0.92, 1, 1.03], c: 0x77756f }); for (let r = 0; r < 9; r++) { const R = 0.101 + r * 0.0062; m.P(new THREE.TorusGeometry(R, 0.0042, 5, 30, Math.PI * 2 - 1.44), { p: [0, 0.12 - r * 0.0255, 0.018], r: [Math.PI / 2, 0, -Math.PI / 2 + 0.72 + Math.PI], s: [0.92, 1.03, 1], c: r % 2 ? 0x8f8d86 : 0x5d5b56 }); }
        if (o.komutan) for (let n = 0; n < 7; n++) a.P(S.kapsul(0.011, 0.16), { p: [Math.sin(n) * 0.012, 0.31 - n * 0.018, -0.01 - n * 0.018], r: [-0.55 - n * 0.16, 0, Math.sin(n * 2) * 0.12], c: 0x8f1f18 });
      },
      gogus: (a, m) => { if (o.kalkan === false) return; const zz = -0.185, yy = 0.055; m.P(S.torna([[0, 0.075], [0.07, 0.066], [0.17, 0.040], [0.25, 0.006], [0.262, 0], [0.25, -0.006], [0, 0.055]], 30), { p: [0, yy, zz], r: [-Math.PI / 2, 0, 0], c: o.renk || 0x7a2a22 }); m.P(S.halka(0.256, 0.011), { p: [0, yy, zz], c: 0xb08c48 }); m.P(S.kure, { p: [0, yy, zz - 0.075], s: [0.055, 0.055, 0.032], c: 0xc9a24a }); for (let n = 0; n < 12; n++) m.P(S.kure, { p: [Math.cos(n * 0.5236) * 0.205, yy + Math.sin(n * 0.5236) * 0.205, zz - 0.026], s: 0.0115, c: 0xc9a24a }); for (let n = 0; n < 6; n++) m.P(S.kutu, { p: [Math.cos(n * 1.047) * 0.12, yy + Math.sin(n * 1.047) * 0.12, zz - 0.057], s: [0.125, 0.012, 0.006], r: [0, 0, n * 1.047], c: 0xb08c48 }); },
      kalca: (a, m) => { a.P(S.kutu, { p: [0.25, -0.27, -0.05], s: [0.028, 0.62, 0.052], r: [0.32, 0, 0.06], c: 0x3a2418 }); m.P(S.kutu, { p: [0.235, 0.045, 0.055], s: [0.024, 0.022, 0.15], r: [0.32, 0, 0], c: 0xc9a24a }); m.P(S.silindir, { p: [0.232, 0.11, 0.077], s: [0.013, 0.12, 0.013], r: [0.32, 0, 0], c: 0x2a1a12 }); m.P(S.kure, { p: [0.228, 0.175, 0.098], s: 0.021, c: 0xc9a24a }); m.P(S.kutu, { p: [0.263, -0.545, -0.143], s: [0.032, 0.07, 0.056], r: [0.32, 0, 0.06], c: 0xb08c48 }); },
      elR: (a, m) => { a.P(S.silindir, { p: [0, -0.075, 0.12], s: [0.0135, 2.15, 0.0135], r: [Math.PI / 2, 0, 0], c: 0x5b3b22 }); m.P(S.koni, { p: [0, -0.075, 1.32], s: [0.030, 0.27, 0.0085], r: [Math.PI / 2, 0, 0], c: 0xc4c4c8 }); m.P(S.kesik(0.017, 0.021, 0.12), { p: [0, -0.075, 1.17], r: [Math.PI / 2, 0, 0], c: 0x9a9894 }); a.P(S.koni, { p: [0, -0.075, 1.07], s: [0.032, 0.11, 0.032], r: [-Math.PI / 2, 0, 0], c: 0x8f1f18 }); },
    }); return i;
  }

  // ---- HAYALET: v4'teki yüzü görünmeyen kukuletalı figür ----
  function hayalet() {
    const U = { g: { value: 0 }, t: Malzeme.U.zaman }, v = `attribute float aMat; varying vec3 vN, vV, vC; varying vec3 vR; uniform float t;
      void main(){ vec3 p = position; float a = 1.0 - smoothstep(0.0,1.25,p.y); a *= smoothstep(0.0,0.35,p.y)*0.8+0.2; p.x += a*a*(0.05*sin(t*1.3+p.y*3.0+p.z*4.0)+0.02*sin(t*2.7+p.x*9.0)); p.z += a*a*0.055*sin(t*1.1+p.x*5.0+p.y*2.0); vR = p; vC = vec3(color.x, color.y, position.y); vec4 m = modelViewMatrix*vec4(p,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix*m; }`,
      f = `uniform float g, t; varying vec3 vN, vV, vC, vR; float h3(vec3 p){return fract(sin(dot(p,vec3(17.17,51.71,93.53)))*17371.193);} float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){ vec3 N = normalize(vN); float d = dot(N, vV); if (d < 0.0) N = -N; d = abs(d); float rim = pow(1.0-d,2.2), ust = 0.5+0.5*N.y, yan = max(0.0, dot(N, normalize(vec3(0.6,0.5,0.4))));
        float mist = ns(vR*5.0+vec3(0.,-t*.45,t*.12))*.65+ns(vR*13.0+vec3(0.,-t*.8,0.))*.35; vec3 c = vec3(.40,.50,.60)*vC.x*(.20+.30*ust+.55*yan)+vec3(.62,.80,.98)*rim*.95; c *= .85+.35*mist; float a = (.78+.22*rim)*mix(.25,1.,smoothstep(.0,.45,vC.z+.25*(mist-.5)));
        c = mix(c, vec3(.004,.006,.010), vC.y); a = mix(a, 1.0, vC.y); gl_FragColor = vec4(c, a*g); }`;
    const kok = new THREE.Group(), on = new THREE.Mesh(geo.h_, new THREE.ShaderMaterial({ uniforms: U, vertexShader: v, fragmentShader: 'void main(){ gl_FragColor=vec4(0.); }', colorWrite: false, side: THREE.DoubleSide, vertexColors: true })), m = new THREE.Mesh(geo.h_, new THREE.ShaderMaterial({ uniforms: U, vertexShader: v, fragmentShader: f, transparent: true, depthFunc: THREE.LessEqualDepth, side: THREE.DoubleSide, vertexColors: true }));
    on.renderOrder = 6; m.renderOrder = 7; on.material.transparent = true; on.frustumCulled = m.frustumCulled = false; kok.add(on, m); const isik = new THREE.PointLight(0x9fcfff, 0, 7, 1.6); isik.position.set(0, 1.3, 0.5); return { kok, mat: m.material, tip: 'hayalet' };
  }

  // ---- Hareket: d = {hiz, egil(0-1), hava, kay(0-1), poz} ----
  function oynat(i, d, dt) {
    if (i.tip === 'hayalet') return false;
    const z = Malzeme.U.zaman.value; i.faz = (i.faz || 0) + dt * (2.7 + Math.min(d.hiz, 4.2) * 1.72 + Math.max(0, d.hiz - 4.2) * 0.9) * (d.hiz > 0.15 ? 1 : 0); i.g = i.g || {};
    const s = Math.sin(i.faz), c = Math.cos(i.faz), h = Math.min(1, d.hiz / 4.2), kos = Math.max(0, Math.min(1, (d.hiz - 2.3) / 3)), e = d.egil || 0, kay = d.kay || 0, y = Math.min(1, d.hiz / 1.5); i.hv = yum(i.hv || 0, d.hava ? 1 : 0, Math.min(1, dt * (d.hava ? 14 : 10))); i.vy = yum(i.vy || 0, d.hava ? d.vy || 0 : 0, Math.min(1, dt * 12)); const hv = i.hv, yuk = hv * sik(i.vy / 4.5, 0, 1), dus = hv * sik(-i.vy / 4.5, 0, 1), tepe = Math.max(0, hv - yuk - dus), ins = Math.sin(Math.min(1, d.inis || 0) * Math.PI) * 0.85 * (d.inis > 0 ? 1 : 0) * (1 - e * 0.6);
    const kosu = sik((d.hiz - 3.7) / 0.95, 0, 1), A = (0.34 * y + h * 0.20 + kos * 0.18 + kosu * 0.24) * (1 - hv * 0.8) * (1 - e * 0.18), nf = Math.sin(z * 1.6 + (i.nf = i.nf || Math.random() * 9)) * 0.018, sal = (a) => Math.pow(Math.max(0, a), 1.4);
    const G = {
      kalcaRx: -kay * 1.05, kalcaRz: s * 0.035 * y * (1 - kos), kalcaRy: -s * 0.10 * y, kalcaX: 0, govdeRx: 0.02 + kos * 0.09 + kosu * 0.15 + e * (0.40 + Math.abs(c) * 0.04 * y) + yuk * 0.02 + tepe * 0.16 + dus * 0.10 + ins * 0.30 + kay * 0.25, govdeRy: s * 0.13 * y, gogusRx: 0.03 + kos * 0.07 + kosu * 0.08 + e * 0.30 + nf - yuk * 0.08 + tepe * 0.08 + ins * 0.14 + kay * 0.12, gogusRy: s * 0.10 * y, basRx: -e * 0.55 - ins * 0.2 - kos * 0.12 - kosu * 0.12 - nf * 0.5 - kay * 0.1, basRy: 0,
      bacakLx: -s * A - 0.10 * y * kos - e * 1.02 - yuk * 0.55 - tepe * 0.95 - dus * 0.45 - ins * 0.62 - kay * 0.35, bacakRx: s * A - 0.10 * y * kos - e * 1.02 + yuk * 0.38 - tepe * 0.30 - dus * 0.22 - ins * 0.62 - kay * 0.75, dizLx: 0.07 + sal(c) * (0.72 * y + kos * 0.75) + sal(-c) * 0.10 * y * 1 + kosu * sal(c) * 0.45 + e * 1.62 + yuk * 0.70 + tepe * 1.25 + dus * 0.42 + ins * 1.05 + kay * 0.25, dizRx: 0.07 + sal(-c) * (0.72 * y + kos * 0.75) + sal(c) * 0.10 * y * 1 + kosu * sal(-c) * 0.45 + e * 1.62 + yuk * 0.35 + tepe * 0.95 + dus * 0.35 + ins * 1.05 + kay * 1.3,
      kolLx: s * A * 0.95 + 0.04 - e * 0.35 - yuk * 0.75 - tepe * 0.45 + dus * 0.10 + ins * 0.25 + kay * 0.9, kolRx: -s * A * 0.95 + 0.04 - e * 0.35 - yuk * 0.55 - tepe * 0.25 + dus * 0.15 + ins * 0.25 + kay * 0.4, kolLz: 0.13 + kos * 0.06 + e * 0.14 + yuk * 0.18 + tepe * 0.42 + dus * 0.62 + ins * 0.22 + kay * 0.3, kolRz: -0.13 - kos * 0.06 - e * 0.14 - yuk * 0.18 - tepe * 0.42 - dus * 0.62 - ins * 0.22 - kay * 0.3, onLx: -0.20 - kos * 0.75 - kosu * 0.45 - hv * 0.25 - e * 0.65 - Math.max(0, -s) * 0.25 * y, onRx: -0.20 - kos * 0.75 - kosu * 0.45 - hv * 0.25 - e * 0.65 - Math.max(0, s) * 0.25 * y, elLx: 0, elRx: 0,
    };
    if (i.mizrak && !['yakala', 'sus'].includes(d.poz)) { G.kolRx = -0.18 - s * 0.10 * y; G.onRx = -1.05; G.kolRz = -0.22; G.elRx = 0.15; }
    if (d.kilic) { // kılıç sağ elde: dirsek bükük, kol az sallanır; eğilince ağız yere değmesin diye yataylaşır
      G.kolRx = 0.12 - s * A * 0.28 - e * 0.15; G.kolRz = -0.24 - hv * 0.2; G.onRx = -0.72 - kosu * 0.15 - e * 0.25; const u = d.poz === 'uzan' ? 0.2 : 0.84 - e * 0.5 + s * 0.05 * y; i.kac = yum(i.kac === undefined ? u : i.kac, u, Math.min(1, dt * 9)); const a = Math.PI / 2 + i.kac; d.kilic.rotation.set(a, 0, 0); d.kilic.position.set(0, -0.08 + Math.cos(a) * 0.12, 0.012 + Math.sin(a) * 0.12); } // kabzanın ortası avuçta
    if (d.poz === 'sapla') { G.kolRx = -1.72; G.kolRz = 0.02; G.onRx = -0.06; G.kolLx = 0.25; G.govdeRx += 0.12; G.govdeRy = 0.25; }
    if (d.poz === 'zincir') { G.kolLx = G.kolRx = -1.15; G.kolLz = 0.75; G.kolRz = -0.75; G.onLx = G.onRx = -1.45; G.basRx = 0.42; G.gogusRx = 0.10 + nf; G.dizLx = G.dizRx = 0.35; G.bacakLx = G.bacakRx = -0.2; }
    if (d.poz === 'tekzincir') { const k = d.cek || 0; G.kolLx = -0.35 - k * 0.7; G.onLx = -0.7 - k * 0.6; G.kolRx = -1.2 + k * 0.35; G.kolRz = -0.72; G.onRx = -1.45 + k * 0.3; G.govdeRx = 0.06 + k * 0.22; G.govdeRy = k * 0.35; G.basRx = 0.12; G.basRy = -0.35 + k * 0.3; G.dizLx = 0.2 + k * 0.4; G.bacakLx = -0.12 - k * 0.3; }
    if (d.poz === 'uzan') { G.kolRx = -1.25; G.onRx = -0.3; G.govdeRx += 0.1; }
    if (d.poz === 'yakala') { G.kolRx = -0.9; G.onRx = -0.65; G.kolLx = -1.1; G.onLx = -0.5; G.govdeRx = 0.14; }
    if (d.poz === 'teslim') { G.kolLx = G.kolRx = -1.05; G.onLx = G.onRx = -1.65; G.kolLz = 0.75; G.kolRz = -0.75; G.basRx = 0.1; }
    if (d.poz === 'otur') { G.bacakLx = G.bacakRx = -1.12; G.dizLx = G.dizRx = 1.2; G.kolLx = G.kolRx = -0.62; G.onLx = G.onRx = -0.85; G.govdeRx = 0.26 + Math.sin(z * 11) * 0.03; G.gogusRx = 0.16; }
    if (d.tok) { const q = d.tok; G.govdeRx += 0.42 * q; G.gogusRx += 0.18 * q; G.basRx -= 0.25 * q; G.kolLx -= 1.0 * q; G.kolRx -= 0.8 * q; G.kolLz += 0.4 * q; G.kolRz -= 0.4 * q; G.kalcaRz += Math.sin(i.faz * 2) * 0.06 * q; }
    if (d.sendele > 0) { const q = Math.sin(Math.min(1, d.sendele) * 3.14159); G.govdeRx -= 0.22 * q; G.kalcaRz += 0.14 * q * (i.nf > 4.5 ? 1 : -1); G.bacakLx -= 0.35 * q; G.dizLx += 0.5 * q; G.bacakRx += 0.25 * q; G.kolLx -= 0.9 * q; G.kolLz += 0.8 * q; G.basRx += 0.25 * q; }
    const yat = d.dus || 0; if (yat > 0) { const u = d.ucuyor ? 1 : 0, n = i.nf * 0.1, L = (a, b) => yum(a, b, yat); for (const [q, v] of Object.entries({ kolLx: u ? -1.3 : 0.05 + Math.sin(z * 1.3 + i.nf) * 0.04, kolRx: u ? -1.1 : -0.12, kolLz: 1.15 + n * 0.3, kolRz: -0.75 - n * 0.4, onLx: u ? -0.7 : -0.35, onRx: u ? -0.6 : -0.75, elRx: 0, bacakLx: u ? -0.7 : -0.62 - n * 0.2, dizLx: u ? 0.5 : 1.15 + n * 0.3, bacakRx: u ? -0.35 : -0.10, dizRx: u ? 0.4 : 0.16, govdeRx: u ? 0.35 : 0.10, govdeRy: 0.06, gogusRx: 0.06 + nf, gogusRy: 0, basRx: u ? 0.4 : 0.16, basRy: 0.35 * (n - 0.4), kalcaRz: 0, kalcaRy: 0 })) G[q] = L(G[q], v); }
    if (d.bakis) G.basRy = d.bakis; const k = Math.min(1, dt * (d.sert || (hv > 0.05 || ins > 0.02 ? 11 : 12))); for (const q in G) i.g[q] = i.g[q] === undefined ? G[q] : i.g[q] + (G[q] - i.g[q]) * k; const g = i.g;
    i.kalca.rotation.set(yum(g.kalcaRx, -1.50, yat), g.kalcaRy, g.kalcaRz); i.govde.rotation.set(g.govdeRx, g.govdeRy, -g.kalcaRz); i.gogus.rotation.set(g.gogusRx, g.gogusRy, 0); i.bas.rotation.set(g.basRx, g.basRy - (g.govdeRy + g.gogusRy) * 0.8, 0);
    const ac = d.poz === 'otur' ? 0.42 : 0.045; for (const [q, n] of [['L', 1], ['R', -1]]) { i['bacak' + q].rotation.set(g['bacak' + q + 'x'], 0, n * ac); i['diz' + q].rotation.set(g['diz' + q + 'x'], 0, -n * ac * 0.6); i['ayak' + q].rotation.x = sik(-(g['bacak' + q + 'x'] + g['diz' + q + 'x'] + g.kalcaRx) * 0.92, -0.75, 0.6); i['kol' + q].rotation.set(g['kol' + q + 'x'], 0, g['kol' + q + 'z']); i['on' + q].rotation.x = g['on' + q + 'x']; i['el' + q].rotation.x = g['el' + q + 'x']; }
    // ayaklar yere bassın: kalça yüksekliği bacak açılarından hesaplanır
    const boy = (q) => { const a = g['bacak' + q + 'x'] + g.kalcaRx, b = a + g['diz' + q + 'x']; return i.L1 * Math.cos(a) + i.L2 * Math.cos(b); }, yer = Math.max(boy('L'), boy('R')) + i.topuk + 0.018; const hy = kay > 0.02 ? yum(yer, 0.27, kay) : yum(yer, i.L1 + i.L2 + i.topuk - 0.05, hv); i.kY = i.kY === undefined ? hy : yum(i.kY, hy, Math.min(1, dt * 18)); i.kalca.position.y = d.poz === 'otur' ? 0.98 : yum(i.kY, i.mizrak ? 0.295 : 0.17, yat) + Math.sin(yat * 3.14159) * 0.05;
    if (i.zincir) zincirSalla(i, d.hiz, Math.min(dt, 0.033)); const as = Math.sign(s); if (as !== i.as && d.hiz > 0.4 && !d.hava && !kay) { i.as = as; return true; } i.as = as; return false;
  }

  // ---- AT (bitiş sahnesi) ----
  function at() {
    const kok = new THREE.Group(), R = 0x2a1a12, g = (p, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; }, ekle = (p, f) => { const y = new Yigin(); f(y); const m = new THREE.Mesh(y.bitir(), Malzeme.K.duz); m.castShadow = true; p.add(m); }, k = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 18), kr = new THREE.SphereGeometry(1, 26, 18);
    const b = g(kok, 0, 1.28, 0); ekle(b, (y) => { y.P(kr, { p: [0, 0.03, -0.55], s: [0.30, 0.35, 0.40], c: R }); y.P(k(0.30, 0.62), { p: [0, 0, 0.02], r: [Math.PI / 2, 0, 0], s: [0.95, 1, 1.06], c: R }); y.P(kr, { p: [0, 0.02, 0.52], s: [0.27, 0.36, 0.36], c: R }); y.P(kr, { p: [0, 0.18, 0.62], s: [0.17, 0.27, 0.27], c: R }); y.P(S.kutu, { p: [0, 0.325, 0], s: [0.40, 0.04, 0.5], c: 0x5b231c }); y.P(kr, { p: [0, 0.34, -0.22], s: [0.2, 0.09, 0.07], c: 0x3a2014 }); });
    const by = g(b, 0, 0.16, 0.7); ekle(by, (y) => { y.P(new THREE.CylinderGeometry(0.105, 0.20, 0.86, 18), { p: [0, 0.33, 0.17], r: [0.52, 0, 0], s: [0.72, 1, 1.25], c: R }); for (let n = 0; n < 9; n++) y.P(S.kapsul(0.03, 0.13), { p: [Math.sin(n * 2) * 0.03, 0.05 + n * 0.082, -0.10 + n * 0.046], r: [-0.5, 0, 0.2 * Math.sin(n)], c: 0x0d0806 }); });
    const ba = g(by, 0, 0.68, 0.4); ekle(ba, (y) => { y.P(kr, { p: [0, 0.0, 0.05], s: [0.105, 0.14, 0.16], c: R }); y.P(new THREE.CylinderGeometry(0.062, 0.105, 0.42, 16), { p: [0, -0.11, 0.24], r: [1.98, 0, 0], s: [0.9, 1, 1.1], c: R }); y.P(kr, { p: [0, -0.19, 0.43], s: [0.062, 0.07, 0.07], c: 0x1a100b }); for (const s of [-1, 1]) y.P(S.koni, { p: [s * 0.055, 0.16, -0.01], s: [0.03, 0.13, 0.022], r: [0, 0, -s * 0.15], c: R }); });
    const ky = g(b, 0, 0.2, -0.9); ekle(ky, (y) => { for (let n = 0; n < 5; n++) y.P(S.kapsul(0.035, 0.62), { p: [(n - 2) * 0.022, -0.3, -0.2 - Math.abs(n - 2) * 0.02], r: [0.6, 0, (n - 2) * 0.05], c: 0x0d0806 }); });
    const bc = []; for (const [x, zz] of [[0.15, 0.58], [-0.15, 0.58], [0.15, -0.62], [-0.15, -0.62]]) { const u = g(b, x, -0.1, zz), a = g(u, 0, -0.55, 0); ekle(u, (y) => { y.P(new THREE.CylinderGeometry(0.125, 0.062, 0.62, 16), { p: [0, -0.25, 0], s: [0.8, 1, 1.15], c: R }); y.P(kr, { p: [0, -0.55, 0], s: 0.066, c: R }); }); ekle(a, (y) => { y.P(new THREE.CylinderGeometry(0.052, 0.036, 0.52, 14), { p: [0, -0.27, 0], c: R }); y.P(kr, { p: [0, -0.51, 0], s: 0.046, c: R }); y.P(new THREE.CylinderGeometry(0.045, 0.07, 0.1, 14), { p: [0, -0.59, 0.015], c: 0x0d0806 }); }); bc.push([u, a]); }
    let f = 0; return { kok, sirt: b, oynat: (dt, hiz) => { f += dt * hiz; b.position.y = 1.28 + Math.sin(f) * 0.09; b.rotation.x = Math.sin(f + 0.8) * 0.07; by.rotation.x = Math.sin(f + 2.2) * 0.13; ky.rotation.x = -0.5 + Math.sin(f) * 0.25; [0, 0.55, 2.9, 3.4].forEach((q, n) => { const s = Math.sin(f + q), c = Math.cos(f + q); bc[n][0].rotation.x = -s * 0.75; bc[n][1].rotation.x = Math.max(0, c) * 1.25 * (n < 2 ? 1 : 0.9); }); } };
  }
  return { yukle, marcus, asker, hayalet, oynat, at };
})();
