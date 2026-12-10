// Saca los datos que ya trae la plataforma Ignivision (HTML con window.X = {...})
// y los deja en datos/*.json para el globo. No inventa cifras: solo reordena y suma.
// Uso: node herramientas/preparar_datos.mjs [ruta del HTML de la plataforma]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, '..');
const origen = process.argv[2] ||
  path.resolve(raiz, '../video/referencias/plataforma/jarfyn_fire_plataforma_v3_index.html');
const html = fs.readFileSync(origen, 'utf8');

function literal(nombre) {
  const marca = `window.${nombre}=`;
  const i = html.indexOf(marca);
  if (i < 0) throw new Error(`No está window.${nombre} en ${origen}`);
  const j = i + marca.length;
  let prof = 0, enTexto = false, k = j;
  for (; k < html.length; k++) {
    const c = html[k];
    if (enTexto) { if (c === '\\') { k++; continue; } if (c === '"') enTexto = false; continue; }
    if (c === '"') enTexto = true;
    else if (c === '{' || c === '[') prof++;
    else if (c === '}' || c === ']') { prof--; if (prof === 0) break; }
  }
  return JSON.parse(html.slice(j, k + 1).replace(/\bNaN\b/g, 'null'));
}

const MUNDO = literal('MUNDO');
const M = literal('MUNDO_DATOS');
const NAWI = literal('NAWI');
const DEP = literal('GEO_DEPARTAMENTOS');

const r1 = (x) => Math.round(x * 10) / 10;

// ---------- países ----------
const paises = {};
for (const [iso, p] of Object.entries(M.paises)) {
  paises[iso] = {
    n: p.n,
    m7: p.p.d7.n, v7: p.v7, m24: p.p.h24.n, v24: p.v24,
    frp7: p.p.d7.frp, alto7: p.p.d7.alto,
    anio: p.p.anio.n,
    dia: p.dia, ven: p.ven,
    mes: p.mes.flat(),
    reg7: (p.reg?.d7 || []).slice(0, 5),
  };
}
const mundoMes = Array(M.anios.length * 12).fill(0);
for (const p of Object.values(paises)) p.mes.forEach((v, i) => { mundoMes[i] += v || 0; });

const resumen = {
  corte: M.corte, dias: M.dias, anios: M.anios, anioCompleto: M.anio_completo,
  ventAnios: M.vent_anios, altoFrp: M.alto_frp, fuente: M.fuente,
  m7: Object.values(paises).reduce((a, p) => a + p.m7, 0),
  v7: Object.values(paises).reduce((a, p) => a + p.v7, 0),
  mundoMes,
};

// ---------- celdas de 1° de la semana (MODIS): [lat, lon, focos, focos de alta potencia, iso] ----------
const celdas = M.celdas;

// ---------- Perú armonizado ----------
const deps = Object.entries(NAWI.deps).map(([cod, d]) => ({ cod, ...d }));
const nMeses = NAWI.yms.length;
const suma = (campo) => Array.from({ length: nMeses }, (_, i) =>
  deps.reduce((a, d) => a + (d[campo]?.[i] ?? 0), 0));
const serie = { yms: NAWI.yms, aqua: suma('aq'), terra: suma('te'), viirs: suma('vr'), ignivision: suma('h').map(r1) };

// validación nacional: suma de los 25 departamentos por año
const porAnio = new Map();
for (const d of deps) for (const [anio, obs, est, , fase] of d.val || []) {
  const a = porAnio.get(anio) || { anio, obs: 0, est: 0, fase };
  a.obs += obs; a.est += est; porAnio.set(anio, a);
}
const validacion = [...porAnio.values()].sort((a, b) => a.anio - b.anio)
  .map((a) => ({ ...a, est: Math.round(a.est), err: r1((a.est - a.obs) / a.obs * 100) }));

const anioDe = (ym) => Math.floor(ym / 100);
const totalAnio = (arr, anio) => arr.reduce((s, v, i) => s + (anioDe(NAWI.yms[i]) === anio ? v || 0 : 0), 0);
const departamentos = deps.map((d) => ({
  cod: d.cod, n: d.n, reg: d.reg, area: d.area,
  fs: d.fs, fl: d.fl, errv: d.errv, tierra: d.tierra,
  aqua2024: totalAnio(d.aq, 2024), viirs2024: totalAnio(d.vr, 2024), ign2024: r1(totalAnio(d.h, 2024)),
}));

const peru = { corte: NAWI.corte, serie, validacion, departamentos };

// ---------- geometrías ----------
// La plataforma dibuja el Perú con sus departamentos y no lo trae en MUNDO: se arma uniendo los 25.
if (!MUNDO.features.some((f) => f.properties.a === 'PER')) {
  const polis = DEP.features.flatMap((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates));
  MUNDO.features.push({ type: 'Feature', properties: { a: 'PER', n: 'Perú', deps: true }, geometry: { type: 'MultiPolygon', coordinates: polis } });
}

// ---------- nombres en inglés ----------
// Base: tabla ISO 3166 (lukes/ISO-3166-Countries-with-Regional-Codes, slim-3). Se acortan los nombres
// oficiales largos y se añaden los códigos propios de Natural Earth que la tabla ISO no tiene.
const iso = {};
for (const l of fs.readFileSync(path.join(aqui, 'iso3166-slim3.csv'), 'utf8').trim().split('\n').slice(1)) {
  const m = l.match(/^"?(.*?)"?,([A-Z]{3}),\d{3}\s*$/); if (m) iso[m[2]] = m[1];
}
Object.assign(iso, {
  BOL: 'Bolivia', BRN: 'Brunei', COD: 'DR Congo', FLK: 'Falkland Islands', FSM: 'Micronesia', GBR: 'United Kingdom',
  IRN: 'Iran', KOR: 'South Korea', LAO: 'Laos', MDA: 'Moldova', NLD: 'Netherlands', PRK: 'North Korea', PSE: 'Palestine',
  RUS: 'Russia', SHN: 'Saint Helena', SYR: 'Syria', TWN: 'Taiwan', TZA: 'Tanzania', USA: 'United States',
  VEN: 'Venezuela', VNM: 'Vietnam', VGB: 'British Virgin Islands', VIR: 'US Virgin Islands', MAF: 'Saint Martin',
  SXM: 'Sint Maarten', HMD: 'Heard and McDonald Islands', UMI: 'US Minor Outlying Islands',
  ALD: 'Åland', CYN: 'Northern Cyprus', ESB: 'Dhekelia', KAB: 'Baikonur', KOS: 'Kosovo', PSX: 'Palestine',
  SAH: 'Western Sahara', SDS: 'South Sudan', SOL: 'Somaliland', WSB: 'Akrotiri',
});
const sinNombre = [];
const en = (cod, alt) => iso[cod] || (sinNombre.push(cod), alt);
for (const [cod, p] of Object.entries(paises)) p.en = en(cod, p.n);
for (const f of MUNDO.features) f.properties.en = en(f.properties.a, f.properties.n);
if (sinNombre.length) console.warn('Sin nombre en inglés:', [...new Set(sinNombre)].join(', '));

const salir = (nombre, obj) => {
  const ruta = path.join(raiz, 'datos', nombre);
  fs.writeFileSync(ruta, JSON.stringify(obj));
  console.log(nombre.padEnd(22), (fs.statSync(ruta).size / 1024).toFixed(0).padStart(5), 'KB');
};
salir('resumen.json', resumen);
salir('paises.json', paises);
salir('celdas.json', celdas);
salir('peru.json', peru);
salir('mundo.geo.json', MUNDO);
salir('peru-departamentos.geo.json', DEP);

console.log(`\nMODIS 7 d: ${resumen.m7.toLocaleString('es-PE')} · VIIRS 7 d: ${resumen.v7.toLocaleString('es-PE')} · razón ${(resumen.v7 / resumen.m7).toFixed(2)}`);
console.log('Validación Perú (prueba a ciegas):', validacion.filter((v) => v.fase !== 'calibración').map((v) => `${v.anio} ${v.err > 0 ? '+' : ''}${v.err} %`).join(' · '));
