// Motor del globo: Tierra con países pintados por shader, focos como puntos,
// satélites en órbita polar con su franja de barrido y vuelo de cámara.
import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';

const RAD = Math.PI / 180;
const R_TIERRA_KM = 6371;
const TEX_W = 4096, TEX_H = 2048;

// Misma convención que SphereGeometry de Three (u = (lon + 180) / 360).
export function vec(lat, lon, r = 1) {
  const phi = (lon + 180) * RAD, theta = (90 - lat) * RAD;
  return new THREE.Vector3(-r * Math.cos(phi) * Math.sin(theta), r * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta));
}

// Satélites (órbitas heliosíncronas de 98,2°; la posición es ilustrativa, no en tiempo real).
export const SATELITES = [
  { id: 'terra', nombre: 'Terra', inst: 'MODIS', alt: 705, raan: -48, fase: 0.10, swath: 2330 },
  { id: 'aqua', nombre: 'Aqua', inst: 'MODIS', alt: 705, raan: 0, fase: 0.62, swath: 2330 },
  { id: 'snpp', nombre: 'Suomi NPP', inst: 'VIIRS', alt: 824, raan: 4, fase: 0.30, swath: 3040 },
  { id: 'noaa20', nombre: 'NOAA-20', inst: 'VIIRS', alt: 824, raan: 4, fase: 0.80, swath: 3040 },
  { id: 'noaa21', nombre: 'NOAA-21', inst: 'VIIRS', alt: 824, raan: 4, fase: 0.55, swath: 3040 },
];
export const COLOR_INST = { MODIS: '#3987e5', VIIRS: '#e56b55' };

export function crearGlobo(canvas, { geo, celdas, departamentos }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x05080f, 1);
  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(38, 1, 0.01, 100);
  camara.position.copy(vec(-8, -62, 3.6));
  const controles = new OrbitControls(camara, canvas);
  Object.assign(controles, { enableDamping: true, dampingFactor: 0.07, enablePan: false, minDistance: 1.35, maxDistance: 7, rotateSpeed: 0.5, zoomSpeed: 0.7, autoRotate: true, autoRotateSpeed: 0.25 });
  controles.addEventListener('start', () => { controles.autoRotate = false; vuelo = null; });

  // ---------- estrellas ----------
  {
    const n = 1800, pos = new Float32Array(n * 3);
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = 30 + rnd() * 20;
      pos.set([r * Math.sqrt(1 - u * u) * Math.cos(a), r * u, r * Math.sqrt(1 - u * u) * Math.sin(a)], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    escena.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x8aa0b8, size: 0.06, sizeAttenuation: true, transparent: true, opacity: 0.55 })));
  }

  // ---------- países: textura de identificadores + textura de bordes ----------
  const paises = geo.features.map((f, i) => ({ i, iso: f.properties.a, nombre: f.properties.n, geom: f.geometry }));
  const anillos = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
  const px = (lon, lat, w, h) => [(lon + 180) / 360 * w, (90 - lat) / 180 * h];

  function trazar(ctx, g, w, h) {
    ctx.beginPath();
    for (const poli of anillos(g)) for (const anillo of poli) {
      anillo.forEach(([lon, lat], k) => { const [x, y] = px(lon, lat, w, h); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.closePath();
    }
  }

  const cId = Object.assign(document.createElement('canvas'), { width: TEX_W, height: TEX_H });
  const xId = cId.getContext('2d', { willReadFrequently: true });
  xId.imageSmoothingEnabled = false;
  for (const p of paises) { xId.fillStyle = `rgb(${p.i + 1},0,0)`; trazar(xId, p.geom, TEX_W, TEX_H); xId.fill('evenodd'); }
  const idPix = xId.getImageData(0, 0, TEX_W, TEX_H).data;

  const cBorde = Object.assign(document.createElement('canvas'), { width: TEX_W, height: TEX_H });
  const xB = cBorde.getContext('2d');
  xB.strokeStyle = 'rgba(255,255,255,0.10)'; xB.lineWidth = 1;
  for (let lat = -60; lat <= 60; lat += 30) { xB.beginPath(); const y = px(0, lat, TEX_W, TEX_H)[1]; xB.moveTo(0, y); xB.lineTo(TEX_W, y); xB.stroke(); }
  for (let lon = -180; lon < 180; lon += 30) { xB.beginPath(); const x = px(lon, 0, TEX_W, TEX_H)[0]; xB.moveTo(x, 0); xB.lineTo(x, TEX_H); xB.stroke(); }
  xB.strokeStyle = 'rgba(190,215,240,0.55)'; xB.lineWidth = 1.6; xB.lineJoin = 'round';
  for (const p of paises) { trazar(xB, p.geom, TEX_W, TEX_H); xB.stroke(); }

  const texId = new THREE.CanvasTexture(cId);
  Object.assign(texId, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, generateMipmaps: false });
  const texBorde = new THREE.CanvasTexture(cBorde);
  texBorde.anisotropy = renderer.capabilities.getMaxAnisotropy();
  texBorde.colorSpace = THREE.SRGBColorSpace;

  const datos = new Uint8Array(256 * 4);
  const texDatos = new THREE.DataTexture(datos, 256, 1, THREE.RGBAFormat);
  texDatos.needsUpdate = true;

  const uniforms = {
    uId: { value: texId }, uBorde: { value: texBorde }, uDatos: { value: texDatos },
    uSel: { value: -1 }, uHover: { value: -1 },
    uTierra: { value: new THREE.Color('#1a2a40') }, uMar: { value: new THREE.Color('#081220') },
  };
  const matTierra = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D uId,uBorde,uDatos; uniform float uSel,uHover; uniform vec3 uTierra,uMar;
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){
        float id = floor(texture2D(uId, vUv).r*255.+.5) - 1.;
        vec3 c = uMar;
        if(id >= 0.){
          vec4 d = texture2D(uDatos, vec2((id+.5)/256., .5));
          c = mix(uTierra, d.rgb, d.a);
          if(abs(id-uHover)<.5) c += vec3(.05,.07,.09);
          if(abs(id-uSel)<.5) c = mix(c, vec3(.45,.6,.78), .10);
        }
        vec4 b = texture2D(uBorde, vUv);
        c = mix(c, b.rgb, b.a*.85);
        float luz = .55 + .45*max(dot(vN, vV), 0.);
        c *= luz;
        float borde = pow(1. - max(dot(vN, vV), 0.), 3.);
        c += vec3(.12,.24,.40)*borde*.6;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const tierra = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), matTierra);
  escena.add(tierra);

  // halo de atmósfera, discreto
  escena.add(new THREE.Mesh(new THREE.SphereGeometry(1.06, 64, 48), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vV; void main(){ float k = pow(max(0., .72 + dot(vN, vV)), 3.); gl_FragColor = vec4(.23,.45,.75, k*.55); }`,
  })));

  function pintar(fnColor) {
    // fnColor(pais) -> [r,g,b,a] en 0..1 o null (tierra neutra)
    datos.fill(0);
    for (const p of paises) {
      const c = fnColor(p);
      if (c) datos.set([c[0] * 255, c[1] * 255, c[2] * 255, (c[3] ?? 1) * 255], p.i * 4);
    }
    texDatos.needsUpdate = true;
  }

  // ---------- focos (celdas de 1°) ----------
  const nC = celdas.length;
  const posC = new Float32Array(nC * 3), tamA = new Float32Array(nC), tamB = new Float32Array(nC), calor = new Float32Array(nC);
  celdas.forEach(([lat, lon, n, alto], i) => {
    posC.set(vec(lat, lon, 1.004).toArray(), i * 3);
    calor[i] = n ? Math.min(1, alto / n * 3) : 0;
  });
  const gC = new THREE.BufferGeometry();
  gC.setAttribute('position', new THREE.BufferAttribute(posC, 3));
  gC.setAttribute('tamA', new THREE.BufferAttribute(tamA, 1));
  gC.setAttribute('tamB', new THREE.BufferAttribute(tamB, 1));
  gC.setAttribute('calor', new THREE.BufferAttribute(calor, 1));
  const uFocos = { uT: { value: 1 }, uEsc: { value: renderer.getPixelRatio() * 1300 }, uOpac: { value: 1 } };
  const matFocos = new THREE.ShaderMaterial({
    uniforms: uFocos, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float tamA, tamB, calor; uniform float uT, uEsc; varying float vC; varying float vVis;
      void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); float s = mix(tamA, tamB, uT);
        vec3 n = normalize((modelMatrix*vec4(position,1.)).xyz); vec3 aCam = normalize(cameraPosition - (modelMatrix*vec4(position,1.)).xyz);
        vVis = smoothstep(-.05, .2, dot(n, aCam)); vC = calor;
        gl_PointSize = s * uEsc / -mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uOpac; varying float vC; varying float vVis;
      void main(){ vec2 p = gl_PointCoord*2.-1.; float r = dot(p,p); if(r>1.) discard;
        float a = (1.-r); a = a*a;
        vec3 c = mix(vec3(.95,.48,.10), vec3(1.,.86,.45), vC*.8 + a*.35);
        gl_FragColor = vec4(c*a, a) * .9 * uOpac * vVis; }`,
  });
  const focos = new THREE.Points(gC, matFocos);
  focos.renderOrder = 2;
  escena.add(focos);

  let animFocos = null;
  function tamanos(fn, ms = 700) {
    // fn(celda) -> peso (focos). Tamaño ~ raíz para que el área sea proporcional.
    tamA.set(celdas.map((_, i) => { const t = uFocos.uT.value; return tamA[i] + (tamB[i] - tamA[i]) * t; }));
    celdas.forEach((c, i) => { const v = Math.max(0, fn(c)); tamB[i] = v > 0 ? Math.min(0.045, 0.0022 + Math.sqrt(v) * 0.0017) : 0; });
    gC.attributes.tamA.needsUpdate = gC.attributes.tamB.needsUpdate = true;
    uFocos.uT.value = 0; animFocos = { t0: performance.now(), ms };
  }

  // ---------- departamentos del Perú (líneas) ----------
  const lineasDep = new THREE.Group();
  {
    const pts = [];
    for (const f of departamentos.features) for (const poli of anillos(f.geometry)) for (const anillo of poli)
      for (let k = 0; k < anillo.length - 1; k++) pts.push(...vec(anillo[k][1], anillo[k][0], 1.0015).toArray(), ...vec(anillo[k + 1][1], anillo[k + 1][0], 1.0015).toArray());
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    lineasDep.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xc8dcf0, transparent: true, opacity: 0.45 })));
  }
  lineasDep.visible = false;
  escena.add(lineasDep);

  // ---------- satélites ----------
  const grupoOrb = new THREE.Group();
  escena.add(grupoOrb);
  const capaEt = document.getElementById('etiquetas');
  const PERIODO = 38; // segundos por vuelta (acelerado)
  const GIRO_TIERRA = (2 * Math.PI) / (PERIODO * 14.5); // ~14,5 órbitas por día
  const sats = SATELITES.map((s) => {
    const r = 1 + s.alt / R_TIERRA_KM;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s.raan * RAD, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 98.2 * RAD));
    const color = new THREE.Color(COLOR_INST[s.inst]);
    const pOrb = [];
    for (let k = 0; k <= 256; k++) { const a = (k / 256) * Math.PI * 2; pOrb.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r).applyQuaternion(q)); }
    const orbita = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pOrb), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.28 }));
    const orbitaOff = new THREE.Line(orbita.geometry, new THREE.LineDashedMaterial({ color: 0xee8888, dashSize: 0.03, gapSize: 0.03, transparent: true, opacity: 0.35 }));
    orbitaOff.computeLineDistances(); orbitaOff.visible = false;
    const punto = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 8), new THREE.MeshBasicMaterial({ color }));
    // franja de barrido: cinta sobre la superficie que deja el satélite
    const N = 70, ancho = (s.swath / 2) / R_TIERRA_KM;
    const gF = new THREE.BufferGeometry();
    gF.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3));
    gF.setAttribute('alfa', new THREE.BufferAttribute(new Float32Array(N * 2), 1));
    const idx = []; for (let k = 0; k < N - 1; k++) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    gF.setIndex(idx);
    const franja = new THREE.Mesh(gF, new THREE.ShaderMaterial({
      uniforms: { uC: { value: color } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute float alfa; varying float vA; void main(){ vA=alfa; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform vec3 uC; varying float vA; void main(){ gl_FragColor=vec4(uC, vA*.22); }`,
    }));
    franja.renderOrder = 1;
    const et = document.createElement('div'); et.className = 'et-sat'; et.innerHTML = `<b>${s.nombre}</b> · ${s.inst}`;
    capaEt.appendChild(et);
    grupoOrb.add(orbita, orbitaOff, punto);
    escena.add(franja);
    return { ...s, r, q, orbita, orbitaOff, punto, franja, N, ancho, et, on: true };
  });

  const posSat = (s, t) => {
    const a = ((t / PERIODO) + s.fase) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * s.r, 0, Math.sin(a) * s.r).applyQuaternion(s.q).applyAxisAngle(new THREE.Vector3(0, 1, 0), -GIRO_TIERRA * t);
  };
  function moverSats(t) {
    const w = innerWidth, h = innerHeight;
    for (const s of sats) {
      const p = posSat(s, t);
      s.punto.position.copy(p.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), GIRO_TIERRA * t));
      // la órbita se dibuja en el marco del grupo, que gira con la Tierra al revés
      const pos = s.franja.geometry.attributes.position.array, alf = s.franja.geometry.attributes.alfa.array;
      let prev = null;
      for (let k = 0; k < s.N; k++) {
        const pk = posSat(s, t - k * 0.32).normalize();
        const sig = posSat(s, t - (k + 1) * 0.32).normalize();
        const tang = prev ? prev.clone().sub(pk) : pk.clone().sub(sig);
        const lado = new THREE.Vector3().crossVectors(pk, tang).normalize().multiplyScalar(s.ancho);
        const a = pk.clone().add(lado).normalize().multiplyScalar(1.0028), b = pk.clone().sub(lado).normalize().multiplyScalar(1.0028);
        pos.set(a.toArray(), k * 6); pos.set(b.toArray(), k * 6 + 3);
        const al = s.on ? (1 - k / s.N) : 0; alf[k * 2] = alf[k * 2 + 1] = al;
        prev = pk;
      }
      s.franja.geometry.attributes.position.needsUpdate = s.franja.geometry.attributes.alfa.needsUpdate = true;
      s.franja.geometry.computeBoundingSphere();
      // etiqueta en pantalla, oculta si el satélite queda detrás de la Tierra
      const oculto = tapado(p, camara.position);
      const v = p.clone().project(camara);
      const fuera = v.z > 1 || oculto;
      s.et.style.display = fuera ? 'none' : '';
      if (!fuera) s.et.style.transform = `translate(${(v.x * 0.5 + 0.5) * w + 10}px, ${(-v.y * 0.5 + 0.5) * h}px) translateY(-50%)`;
      s.et.classList.toggle('off', !s.on);
      s.et.style.left = s.et.style.top = '0';
    }
    grupoOrb.rotation.y = -GIRO_TIERRA * t;
  }
  function tapado(p, c) {
    const d = p.clone().sub(c); const L = d.length(); d.normalize();
    const b = c.dot(d), cc = c.lengthSq() - 1, disc = b * b - cc;
    if (disc < 0) return false;
    const t1 = -b - Math.sqrt(disc);
    return t1 > 0 && t1 < L;
  }
  function satelite(id, on) {
    const s = sats.find((x) => x.id === id); if (!s) return;
    s.on = on; s.orbita.visible = on; s.orbitaOff.visible = !on;
    s.punto.material.color.set(on ? COLOR_INST[s.inst] : '#6b4a4a');
  }

  // ---------- interacción ----------
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  function paisEn(x, y) {
    ptr.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
    ray.setFromCamera(ptr, camara);
    const hit = ray.intersectObject(tierra)[0];
    if (!hit) return null;
    const ix = Math.min(TEX_W - 1, Math.floor(hit.uv.x * TEX_W)), iy = Math.min(TEX_H - 1, Math.floor((1 - hit.uv.y) * TEX_H));
    const id = idPix[(iy * TEX_W + ix) * 4] - 1;
    const lat = 90 - (1 - hit.uv.y) * 180, lon = hit.uv.x * 360 - 180;
    return { pais: id >= 0 ? paises[id] : null, lat, lon };
  }

  // ---------- cámara ----------
  let vuelo = null;
  function volar(lat, lon, dist = 2.4, ms = 1400) {
    controles.autoRotate = false;
    const desde = camara.position.clone(), hasta = vec(lat, lon, dist);
    vuelo = { desde, hasta, t0: performance.now(), ms, d0: desde.length(), d1: dist };
  }
  function acercar(f) {
    const d = THREE.MathUtils.clamp(camara.position.length() * f, controles.minDistance, controles.maxDistance);
    vuelo = { desde: camara.position.clone(), hasta: camara.position.clone().setLength(d), t0: performance.now(), ms: 400, d0: camara.position.length(), d1: d };
  }

  function redimensionar() {
    renderer.setSize(innerWidth, innerHeight, false);
    camara.aspect = innerWidth / innerHeight;
    camara.fov = camara.aspect < 1 ? Math.min(75, 38 / Math.pow(camara.aspect, 0.85)) : 38;
    camara.updateProjectionMatrix();
    // con el panel izquierdo abierto, el globo se corre un poco a la derecha
    const corrido = innerWidth > 760 ? Math.min(160, innerWidth * 0.09) : 0;
    camara.setViewOffset(innerWidth, innerHeight, -corrido, innerWidth > 760 ? 0 : innerHeight * 0.18, innerWidth, innerHeight);
  }
  addEventListener('resize', redimensionar);
  redimensionar();

  const reloj0 = performance.now();
  let ultimoCuadro = 0;
  function cuadro(ahora) {
    requestAnimationFrame(cuadro);
    const t = (ahora - reloj0) / 1000;
    if (vuelo) {
      let k = Math.min(1, (ahora - vuelo.t0) / vuelo.ms); k = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      const dir = vuelo.desde.clone().normalize().lerp(vuelo.hasta.clone().normalize(), k).normalize();
      camara.position.copy(dir.multiplyScalar(vuelo.d0 + (vuelo.d1 - vuelo.d0) * k));
      if (k >= 1) vuelo = null;
    }
    if (animFocos) { const k = Math.min(1, (ahora - animFocos.t0) / animFocos.ms); uFocos.uT.value = 1 - Math.pow(1 - k, 3); if (k >= 1) animFocos = null; }
    controles.update();
    moverSats(t);
    renderer.render(escena, camara);
    ultimoCuadro = ahora;
  }
  requestAnimationFrame(cuadro);

  return {
    paises, camara, canvas,
    pintar, tamanos, satelite, volar, acercar, paisEn,
    seleccionar: (i) => { uniforms.uSel.value = i ?? -1; },
    resaltar: (i) => { uniforms.uHover.value = i ?? -1; },
    verDepartamentos: (v) => { lineasDep.visible = v; },
    opacidadFocos: (v) => { uFocos.uOpac.value = v; },
    girar: (v) => { controles.autoRotate = v; },
    sats,
  };
}
