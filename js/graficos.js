// Gráficos pequeños en SVG, sin librerías.
import { L } from './textos.js';
const fmtK = (n) => L.mil(n);
export const usarTextos = () => L; // compatibilidad: los textos ya salen de textos.js

export function linea(vals, { marca = null, etiquetas = [], alto = 74, color = '#f39325' } = {}) {
  const W = 288, H = alto, pad = 14, max = Math.max(...vals), n = vals.length;
  const x = (i) => (i / (n - 1)) * W, y = (v) => H - pad - (v / max) * (H - pad - 4);
  const d = vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const imax = vals.indexOf(max);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${L.ariaSerie(fmtK(max))}">
    <path d="${d}L${W},${H - pad}L0,${H - pad}Z" fill="${color}" opacity=".10"/>
    <path d="${d}" fill="none" stroke="${color}" stroke-width="1.3" stroke-linejoin="round"/>
    <line x1="0" x2="${W}" y1="${H - pad}" y2="${H - pad}" stroke="rgba(150,195,235,.18)"/>
    ${etiquetas.map(([i, t]) => `<text x="${x(i)}" y="${H - 2}">${t}</text>`).join('')}
    <text x="${Math.min(x(imax) + 4, W - 46)}" y="${y(max) + 4}">${fmtK(max)}</text>
    ${marca !== null ? `<line x1="${x(marca)}" x2="${x(marca)}" y1="2" y2="${H - pad}" stroke="#eef5fb" stroke-width="1"/><circle cx="${x(marca)}" cy="${y(vals[marca])}" r="3" fill="#eef5fb"/>` : ''}
  </svg>`;
}

export function barras(vals, etiquetas, color, resaltarDesde = null) {
  const W = 288, H = 58, n = vals.length, gap = 3, bw = (W - gap * (n - 1)) / n, max = Math.max(...vals, 1);
  return `<div class="grafico"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${vals.join(', ')}">
    ${vals.map((v, i) => {
      const h = Math.max(1, (v / max) * (H - 16)), c = resaltarDesde !== null && i >= resaltarDesde ? '#f39325' : color;
      return `<rect x="${i * (bw + gap)}" y="${H - 14 - h}" width="${bw}" height="${h}" rx="1.5" fill="${c}"><title>${etiquetas[i]}: ${v}</title></rect>
        <text x="${i * (bw + gap) + bw / 2}" y="${H - 2}" text-anchor="middle">${etiquetas[i]}</text>`;
    }).join('')}</svg></div>`;
}

export function franjaTemporada(mes, anios) {
  const W = 288, filas = anios.length, cel = 20, x0 = 30, ch = 9, H = filas * ch + 16;
  const cw = (W - x0) / 12, max = Math.max(...mes, 1);
  const INI = L.iniciales;
  let s = '';
  anios.forEach((a, f) => {
    if (f % 2 === 0) s += `<text x="0" y="${f * ch + ch - 1}">${a}</text>`;
    for (let m = 0; m < 12; m++) {
      const v = mes[f * 12 + m] || 0, t = Math.log1p(v) / Math.log1p(max);
      s += `<rect x="${x0 + m * cw}" y="${f * ch}" width="${cw - 1.5}" height="${ch - 1.5}" rx="1.5" fill="rgb(${Math.round(30 + t * 222)},${Math.round(38 + t * 163)},${Math.round(58 - t * 22)})" opacity="${0.25 + t * 0.75}"><title>${L.meses[m]} ${a}: ${v}</title></rect>`;
    }
  });
  INI.forEach((l, m) => { s += `<text x="${x0 + m * cw + cw / 2}" y="${H - 2}" text-anchor="middle">${l}</text>`; });
  void cel;
  return `<div class="grafico"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${L.ariaTemporada}">${s}</svg></div>`;
}

// Perú: totales anuales de MODIS Aqua, VIIRS crudo y la serie de Ignivision.
export function lineasPeru(serie, desde = 2003, hasta = 2025) {
  const anios = []; for (let a = desde; a <= hasta; a++) anios.push(a);
  const suma = (arr) => anios.map((a) => arr.reduce((t, v, i) => t + (Math.floor(serie.yms[i] / 100) === a ? v || 0 : 0), 0));
  const S = [
    { n: L.viirsCrudo, c: '#d95926', v: suma(serie.viirs).map((v, i) => (anios[i] < 2012 ? null : v)) },
    { n: 'Ignivision', c: '#fcc95a', v: suma(serie.ignivision), w: 2.6 },
    { n: L.modisAqua, c: '#3987e5', v: suma(serie.aqua), w: 1.2 },
  ];
  // escala logarítmica: así se ve a la vez el salto de VIIRS y que Ignivision sigue a Aqua
  const W = 288, H = 120, pad = 14, max = 150000, min = 4000;
  const x = (i) => (i / (anios.length - 1)) * W;
  const y = (v) => H - pad - (Math.log(v / min) / Math.log(max / min)) * (H - pad - 6);
  const guias = [5000, 10000, 50000, 100000];
  const path = (v) => v.map((p, i) => (p === null ? '' : `${i && v[i - 1] !== null ? 'L' : 'M'}${x(i).toFixed(1)},${y(p).toFixed(1)}`)).join('');
  const i12 = anios.indexOf(2012);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${L.ariaPeru}">
    <line x1="${x(i12)}" x2="${x(i12)}" y1="4" y2="${H - pad}" stroke="rgba(150,195,235,.3)" stroke-dasharray="2 3"/>
    <text x="${x(i12) + 4}" y="12">${L.llegaViirs}</text>
    ${guias.map((g) => `<line x1="0" x2="${W}" y1="${y(g)}" y2="${y(g)}" stroke="rgba(150,195,235,.09)"/><text x="${W}" y="${y(g) - 2}" text-anchor="end">${fmtK(g)}</text>`).join('')}
    ${S.map((s) => `<path d="${path(s.v)}" fill="none" stroke="${s.c}" stroke-width="${s.w || 1.4}" stroke-linejoin="round"/>`).join('')}
    ${[2003, 2010, 2018, 2025].map((a) => `<text x="${x(anios.indexOf(a))}" y="${H - 2}" text-anchor="${a === 2025 ? 'end' : a === 2003 ? 'start' : 'middle'}">${a}</text>`).join('')}
  </svg><div class="leyenda">${S.map((s) => `<span><i style="background:${s.c}"></i>${s.n}</span>`).join('')}</div>`;
}
