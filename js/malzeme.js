/* =====================================================================
   MALZEME.JS — Dokular ve malzemeler
   Hiç resim dosyası yok: taş, ahşap, toprak hepsi burada hesaplanıyor.
   "Süt ışığı" da burada: taşların harç çizgileri parlıyor.
   ===================================================================== */
// Bozuk tek bir piksel (NaN) ışıma geçişinde büyüyüp ekranda koyu bir kareye dönüşüyordu: her malzemenin çıkışında temizlenir.
THREE.ShaderChunk.dithering_fragment += '\nif (any(isnan(gl_FragColor)) || any(isinf(gl_FragColor))) gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);\ngl_FragColor.rgb = min(max(gl_FragColor.rgb, vec3(0.0)), vec3(60.0));\n';

const Malzeme = (() => {
  // Tüm malzemelerin paylaştığı değerler (her karede core.js günceller)
  const U = {
    zaman: { value: 0 },
    sut: { value: 0 },                          // süt ışığının gücü 0..1
    sutYer: { value: new THREE.Vector3() },     // ışığın çıktığı yer
    zayif: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 0, 0)) }, // zayıf duvar bölgeleri: merkez + yarıçap
    sutR: { value: 0 },                         // dalganın yarıçapı
  };

  // ---- Tekrarlanabilir gürültü ----
  function rasgele(tohum) {
    let a = tohum >>> 0;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // ---- Gömülü dokuları (dokular.js) aç: a = renk, n = kabartma, o = gölge/parlaklık/harç ----
  const D = {};
  async function dokulariHazirla() {
    await Promise.all(Object.keys(DOKULAR).flatMap((ad) => ['a', 'n', 'o'].map(async (k) => {
      const i = new Image(); i.src = DOKULAR[ad][k]; await i.decode(); const t = new THREE.Texture(i); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (k === 'a') t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; (D[ad] = D[ad] || {})[k] = t;
    }))); for (const k in DOKULAR) delete DOKULAR[k];
  }

  // ---- Süt ışığı eklenmiş standart malzeme ----
  function sutluYap(m, guc) {
    m.onBeforeCompile = (s) => {
      s.uniforms.uSut = U.sut; s.uniforms.uSutYer = U.sutYer; s.uniforms.uSutR = U.sutR; s.uniforms.uZ = U.zaman; s.uniforms.uZayif = U.zayif;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDunya;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDunya = (modelMatrix * vec4(position,1.0)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>',
        '#include <common>\nvarying vec3 vDunya; uniform float uSut; uniform vec3 uSutYer; uniform float uSutR; uniform float uZ; uniform vec4 uZayif[3];\nfloat sh(vec3 p){return fract(sin(dot(p,vec3(17.17,51.71,93.53)))*17371.193);} float sn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(sh(i),sh(i+vec3(1,0,0)),f.x),mix(sh(i+vec3(0,1,0)),sh(i+vec3(1,1,0)),f.x),f.y),mix(mix(sh(i+vec3(0,0,1)),sh(i+vec3(1,0,1)),f.x),mix(sh(i+vec3(0,1,1)),sh(i+vec3(1,1,1)),f.x),f.y),f.z);}')
        .replace('#include <emissivemap_fragment>', `
          #ifdef USE_EMISSIVEMAP
            float hm = texture2D(emissiveMap, vEmissiveMapUv).b;
            if (uSut > 0.01) for (int zi = 0; zi < 3; zi++) if (uZayif[zi].w > 0.0) { // harcında süt olmayan bölge yumuşakça söner
              vec3 zq = vDunya - uZayif[zi].xyz; zq.y *= 0.9; float zd = length(zq) / uZayif[zi].w + (sn(vDunya*1.9)-0.5)*0.55 + (sn(vDunya*6.0)-0.5)*0.22; hm *= mix(0.03, 1.0, smoothstep(0.55, 1.15, zd)); }
            float us = distance(vDunya, uSutYer);
            float ic = smoothstep(uSutR, uSutR - 2.5, us);
            float cep = smoothstep(1.6, 0.0, abs(us - uSutR)) * step(uSutR, 26.0);
            float akis = 0.72 + 0.28 * sin(vDunya.y * 3.0 + vDunya.x * 1.3 + vDunya.z * 1.7 - uZ * 3.0);
            totalEmissiveRadiance = vec3(0.70, 0.86, 1.0) * uSut * ${guc.toFixed(2)} * (hm * ic * akis * exp(-us * 0.045) + cep * (0.05 + hm * 0.9));
          #endif`);
    };
    return m;
  }

  const K = {}; // hazır malzemeler
  async function hazirla() {
    await dokulariHazirla();
    const std = (d, o = {}, sut = 0) => {
      const m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.94, metalness: 0 }, d ? { map: d.a, normalMap: d.n, roughnessMap: d.o, aoMap: d.o, roughness: 1, aoMapIntensity: 1 } : {}, o));
      if (d) { const k = o.kabart || 1.25; m.normalScale = new THREE.Vector2(k, k); }
      if (sut) { m.emissive = new THREE.Color(1, 1, 1); m.emissiveMap = d.o; sutluYap(m, sut); }
      return m;
    };
    const lekeli = (m) => { // düz renkli eşyalara kir ve pürüz
      m.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vYer;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvYer = position;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
          varying vec3 vYer; float lh(vec3 p){return fract(sin(dot(p,vec3(17.17,51.71,93.53)))*17371.193);} float ln(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(lh(i),lh(i+vec3(1,0,0)),f.x),mix(lh(i+vec3(0,1,0)),lh(i+vec3(1,1,0)),f.x),f.y),mix(mix(lh(i+vec3(0,0,1)),lh(i+vec3(1,0,1)),f.x),mix(lh(i+vec3(0,1,1)),lh(i+vec3(1,1,1)),f.x),f.y),f.z);} float gL = 0.;`)
          .replace('#include <color_fragment>', '#include <color_fragment>\ngL = ln(vYer*9.)*.5+ln(vYer*31.)*.3+ln(vYer*90.)*.2; diffuseColor.rgb *= .62+.72*gL;')
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor*(.72+.56*gL),.08,1.);');
      }; m.customProgramCacheKey = () => 'lekeli'; return m;
    };
    K.tas = std(D.duvar, {}, 0.75);
    K.zayif = std(D.duvar, {});                    // harcında süt OLMAYAN duvar: parlamaz
    K.zemin = std(D.zemin, {}, 0.14);
    K.kaya = std(D.kaya);
    K.arazi = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, map: D.kaya.a });
    K.arazi.onBeforeCompile = (s) => {
      s.uniforms.tToprak = { value: D.toprak.a }; s.uniforms.tKN = { value: D.kaya.n }; s.uniforms.tTN = { value: D.toprak.n };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD, vDN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD = (modelMatrix*vec4(position,1.)).xyz; vDN = normalize(mat3(modelMatrix)*normal);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
          varying vec3 vD, vDN; uniform sampler2D tToprak, tKN, tTN; vec3 aAg;
          vec3 uc(sampler2D t, float k){ return texture2D(t, vD.zy*k).rgb*aAg.x + texture2D(t, vD.xz*k).rgb*aAg.y + texture2D(t, vD.xy*k).rgb*aAg.z; }
          vec3 ucN(float k, float g){ vec3 a = texture2D(tKN, vD.zy*k).xyz*2.-1., b = texture2D(tTN, vD.xz*k*1.3).xyz*2.-1., c = texture2D(tKN, vD.xy*k).xyz*2.-1.; return vec3(0., a.y, a.x)*g*aAg.x + vec3(b.x, 0., b.y)*g*aAg.y + vec3(c.x, c.y, 0.)*g*aAg.z; }
          float ah(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float an(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ah(i),ah(i+vec2(1,0)),f.x),mix(ah(i+vec2(0,1)),ah(i+vec2(1,1)),f.x),f.y);}`)
        .replace('#include <map_fragment>', `{ aAg = pow(abs(normalize(vDN)), vec3(4.)); aAg /= aAg.x+aAg.y+aAg.z; float uz = length(vViewPosition), ya = smoothstep(18., 70., uz);
          vec3 kaya = mix(uc(map, .16)*1.15, uc(map, .031)*1.2, ya*.75) * mix(vec3(1.), uc(map, .0072)*2.6, .55); vec3 top = mix(uc(tToprak, .22), uc(tToprak, .045), ya)*1.05 * (.72 + .56*an(vD.xz*.05)*.6 + .5*an(vD.xz*.4)*.4);
          float dik = smoothstep(.80, .60, normalize(vDN).y + (an(vD.xz*.09)-.5)*.22); vec3 c = mix(top, kaya, dik); float taba = sin(vD.y*.62 + an(vD.xz*.035)*7.)*.5+.5; c *= 1. - dik*.24*taba;
          diffuseColor.rgb *= c; }`)
        .replace('#include <normal_fragment_maps>', '{ float uz = length(vViewPosition); vec3 g = ucN(.16, 1.)*smoothstep(60., 8., uz) + ucN(.031, 1.1)*smoothstep(400., 60., uz)*.9 + ucN(.0072, 1.)*.7; normal = normalize((viewMatrix*vec4(normalize(normalize(vDN) + g*1.0), 0.)).xyz); }')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness;');
    }; K.arazi.customProgramCacheKey = () => 'arazi3';
    K.toprak = std(D.toprak);
    K.ahsap = std(D.ahsap);
    K.tas.color.setScalar(1.7); K.zayif.color.setScalar(1.7); K.zemin.color.setScalar(1.5); K.kaya.color.setScalar(1.6); K.arazi.color.setScalar(2.1); K.toprak.color.setScalar(2); K.ahsap.color.setScalar(1.5);
    K.duz = lekeli(std(null, { roughness: 0.88 }));
    K.kumas = lekeli(std(null, { roughness: 1, side: THREE.DoubleSide }));
    K.demir = lekeli(std(null, { roughness: 0.5, metalness: 0.85 }));
    K.altin = std(null, { roughness: 0.3, metalness: 0.9, emissive: new THREE.Color(0x2a1a04) });
    // ortam yansıması (metaller simsiyah olmasın)
    const env = new Uint8Array(64 * 32 * 4);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 64; x++) {
      const i = (y * 64 + x) * 4, t = y / 31, s = Math.pow(Math.max(0, Math.sin(x / 64 * 12.56)), 6);
      env[i] = 14 + 50 * t + 120 * s; env[i + 1] = 18 + 52 * t + 80 * s; env[i + 2] = 30 + 70 * t + 40 * s; env[i + 3] = 255;
    }
    const et = new THREE.DataTexture(env, 64, 32); et.mapping = THREE.EquirectangularReflectionMapping;
    et.colorSpace = THREE.SRGBColorSpace; et.magFilter = et.minFilter = THREE.LinearFilter; et.needsUpdate = true;
    K.demir.envMap = K.altin.envMap = et; K.demir.envMapIntensity = 0.7; K.altin.envMapIntensity = 0.9; K.zemin.envMap = et; K.zemin.envMapIntensity = 0.35;
  }

  // ---- Alev: tüm meşaleler tek çizimde ----
  function alevMalzemesi() {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: U.zaman },
      vertexShader: `attribute vec4 yer; attribute float faz; varying vec2 vU; varying float vF; 
        void main(){ vU=uv; vF=faz; vec4 c = viewMatrix * modelMatrix * vec4(yer.xyz,1.0);
        c.xy += vec2(position.x*0.62, position.y+0.28) * yer.w; gl_Position = projectionMatrix * c; }`,
      fragmentShader: `uniform float t; varying vec2 vU; varying float vF;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){ vec2 p=vU; float y=p.y; float z=t*2.2+vF*17.0;
          float k=(n(vec2(p.x*4.,y*3.-z))*.6+n(vec2(p.x*9.,y*7.-z*1.8))*.4-.5);
          float x=(p.x-.5)+k*.55*y; float g=.30*pow(1.-y,.75)*smoothstep(0.,.14,y)+.02;
          float a=smoothstep(g,g*.15,abs(x))*smoothstep(1.,.55,y+k*.6);
          vec3 c=mix(vec3(1.,.22,.03),vec3(1.,.62,.18),a); c=mix(c,vec3(1.,.93,.7),smoothstep(.55,1.,a)*smoothstep(.75,.1,y));
          gl_FragColor=vec4(c*a*1.9,a); 
        }`,
    });
  }

  // ---- Gökyüzü: yıldızlar, ay, ağaran şafak ----
  function gokMalzemesi() {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { safak: { value: 0 }, t: U.zaman, ay: { value: new THREE.Vector3(-0.55, 0.52, -0.65).normalize() } },
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: `uniform float safak,t; uniform vec3 ay; varying vec3 d;
        float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
        float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
        void main(){ vec3 v=normalize(d); float y=max(v.y,0.);
          vec3 gece=mix(vec3(.030,.048,.095),vec3(.006,.012,.034),pow(y,.55));
          float dog=pow(max(0.,v.x*.86-v.z*.2+.25),1.6);
          vec3 sa=mix(vec3(.95,.42,.17),vec3(.20,.22,.40),pow(y,.42)); sa=mix(vec3(.10,.13,.26),sa,clamp(dog,0.,1.));
          vec3 c=mix(gece,sa,safak*.92);
          vec3 q=floor(v*170.); float s=h(q); vec3 fq=fract(v*170.)-.5;
          float yil=step(.9965,s)*smoothstep(.45,.05,length(fq))*(.5+.5*sin(t*2.+s*900.));
          c+=yil*vec3(.8,.88,1.)*(1.-safak)*smoothstep(.02,.25,v.y)*1.3;
          float m=dot(v,ay); float disk=smoothstep(.99885,.99905,m); 
          float ben=n(v.xy*46.)*.5+n(v.xy*110.)*.25;
          c+=disk*vec3(1.05,1.08,1.1)*(1.05-ben*.7)*(1.-safak*.7)+vec3(.25,.33,.5)*(pow(max(m,0.),260.)*.55+pow(max(m,0.),18.)*.13)*(1.-safak*.8);
          float bl=n(v.xz/(v.y+.16)*1.5+t*.006)*.6+n(v.xz/(v.y+.16)*3.7-t*.01)*.4;
          float bu=smoothstep(.48,.85,bl)*smoothstep(.0,.2,v.y);
          c=mix(c,mix(vec3(.035,.045,.075),mix(vec3(.16,.15,.24),vec3(.95,.45,.28),clamp(dog,0.,1.)),safak)*(1.+pow(max(m,0.),10.)*1.5),bu*.6);
          gl_FragColor=vec4(c,1.);
        }`,
    });
  }
  // ---- Yumuşak parçacık (duman, toz) ----
  function parcacikMalzemesi() {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: `attribute float boy; attribute vec4 renk; varying vec4 vR; void main(){ vR=renk; vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=min(boy*620./max(.6,-m.z),420.); gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying vec4 vR; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.0,r); a*=a; if(a*vR.a<.004) discard; gl_FragColor=vec4(vR.rgb,a*vR.a); }`,
    });
  }
  // yuvarlak yumuşak leke (gölge alanı, ışık halesi)
  function lekeDoku() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(0.5, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
  }
  return { U, K, hazirla, rasgele, alevMalzemesi, gokMalzemesi, parcacikMalzemesi, lekeDoku };
})();
