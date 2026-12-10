// Ignivision — atlas de focos de calor. Estado, paneles y escenarios.
import { crearGlobo, SATELITES, COLOR_INST } from './globo.js';
import { linea, barras, franjaTemporada, lineasPeru } from './graficos.js';
import { L, IDIOMA, cambiarIdioma } from './textos.js';

const $ = (s) => document.querySelector(s);
const cargar = (n) => fetch(`datos/${n}`).then((r) => { if (!r.ok) throw new Error(`${n}: ${r.status}`); return r.json(); });
const [resumen, paises, celdas, peru, geo, geoDep] = await Promise.all(
  ['resumen.json', 'paises.json', 'celdas.json', 'peru.json', 'mundo.geo.json', 'peru-departamentos.geo.json'].map(cargar));

// ---------- formato ----------
const { fmt, dec } = L;
const MESES = L.meses;
const partes = (iso) => iso.split('-').map(Number);
const fechaCorta = (iso) => { const [, m, d] = partes(iso); return L.dia(d, m - 1); };
const diaNum = (iso) => String(partes(iso)[2]);
const [ANIO_S, MES_S, D1] = partes(resumen.dias[0]), D2 = partes(resumen.dias.at(-1))[2];
const SEMANA = L.rango(D1, D2, MES_S - 1, ANIO_S);
const SEMANA_CORTA = L.rango(D1, D2, MES_S - 1);
const nombre = (iso) => (IDIOMA === 'en' ? paises[iso]?.en : paises[iso]?.n) || geoNombre[iso] || iso;
const razon = (p) => (p && p.m7 > 0 ? p.v7 / p.m7 : null);
const RAZON_MUNDO = resumen.v7 / resumen.m7;
$('#subtitulo').textContent = L.subtitulo(SEMANA);
const geoNombre = Object.fromEntries(geo.features.map((f) => [f.properties.a, IDIOMA === 'en' ? f.properties.en : f.properties.n]));

// textos fijos del HTML
document.documentElement.lang = IDIOMA;
document.title = L.titulo;
document.querySelector('meta[name=description]').content = L.descripcion;
for (const el of document.querySelectorAll('[data-t]')) el.textContent = L[el.dataset.t];
for (const el of document.querySelectorAll('[data-t-aria]')) el.setAttribute('aria-label', L[el.dataset.tAria]);
$('#buscar').placeholder = L.buscar;
$('#idioma').textContent = L.otroIdioma;
$('#idioma').lang = IDIOMA === 'es' ? 'en' : 'es';
$('#idioma').setAttribute('aria-label', L.otroIdiomaNombre);
$('#idioma').addEventListener('click', () => cambiarIdioma(IDIOMA === 'es' ? 'en' : 'es'));

// ---------- globo ----------
const globo = crearGlobo($('#lienzo'), { geo, celdas, departamentos: geoDep });
const indice = Object.fromEntries(globo.paises.map((p) => [p.iso, p]));
for (const p of globo.paises) {
  // centro aproximado: promedio de vértices del anillo más grande
  let mejor = null, area = -1;
  for (const poli of (p.geom.type === 'Polygon' ? [p.geom.coordinates] : p.geom.coordinates)) {
    const a = poli[0]; const xs = a.map((c) => c[0]), ys = a.map((c) => c[1]);
    const s = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
    if (s > area) { area = s; mejor = a; }
  }
  p.centro = [mejor.reduce((t, c) => t + c[1], 0) / mejor.length, mejor.reduce((t, c) => t + c[0], 0) / mejor.length];
  p.tam = Math.sqrt(area);
}

// ---------- estado ----------
const estado = { sensor: 'modis', escena: 'semana', sel: null, mes: 131, jugando: false, sats: Object.fromEntries(SATELITES.map((s) => [s.id, true])) };
const modisOn = () => estado.sats.terra || estado.sats.aqua;
const viirsOn = () => estado.sats.snpp || estado.sats.noaa20 || estado.sats.noaa21;
function sensorEfectivo() {
  if (estado.sensor === 'modis') return modisOn() ? 'modis' : viirsOn() ? 'viirs' : null;
  return viirsOn() ? 'viirs' : modisOn() ? 'modis' : null;
}
const valor = (p, s = sensorEfectivo()) => (!p ? 0 : s === 'modis' ? p.m7 : s === 'viirs' ? p.v7 : 0);

// ---------- colores ----------
const mezcla = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const ESCALA_FUEGO = [hex('#2a2230'), hex('#7a3518'), hex('#d9631f'), hex('#fcc95a')];
const ESCALA_SALTO = [hex('#1f3350'), hex('#5b3658'), hex('#a8443c'), hex('#e8794f')];
const tramo = (esc, t) => { t = Math.max(0, Math.min(1, t)) * (esc.length - 1); const i = Math.min(esc.length - 2, Math.floor(t)); return mezcla(esc[i], esc[i + 1], t - i); };

function pintarPaises() {
  const e = estado.escena;
  if (e === 'historia') {
    const piso = Math.log1p(30), tope = Math.log1p(150000);
    globo.pintar((p) => { const v = paises[p.iso]?.mes[estado.mes]; return v ? [...tramo(ESCALA_FUEGO, (Math.log1p(v) - piso) / (tope - piso)), 0.92] : null; });
  } else if (sensorEfectivo() === 'viirs' && !modisOn()) {
    globo.pintar((p) => { const d = paises[p.iso]; if (!d || d.m7 < 30) return null; return [...tramo(ESCALA_SALTO, (razon(d) - 1) / 12), 0.85]; });
  } else if (e === 'peru') {
    globo.pintar(() => null);
  } else globo.pintar(() => null);
}

function actualizarFocos() {
  const s = sensorEfectivo();
  if (estado.escena === 'historia') { globo.opacidadFocos(0); return; }
  globo.opacidadFocos(s === 'viirs' ? 0.65 : 1);
  globo.tamanos(([, , n, , iso]) => {
    if (s === 'modis') return n;
    if (s === 'viirs') return n * (razon(paises[iso]) ?? RAZON_MUNDO);
    return 0;
  });
}

// ---------- héroe ----------
function heroe() {
  const s = sensorEfectivo(), aviso = $('#aviso');
  aviso.hidden = true; aviso.className = 'aviso';
  document.querySelectorAll('.sensor button').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.sensor === estado.sensor));
    b.disabled = b.dataset.sensor === 'modis' ? !modisOn() : !viirsOn();
  });
  if (estado.escena === 'historia') {
    const v = resumen.mundoMes[estado.mes];
    $('#cifra').textContent = fmt(v);
    $('#unidad').textContent = L.unidadMes(mesTexto(estado.mes));
    const mismoMes = resumen.mundoMes.filter((_, i) => i % 12 === estado.mes % 12);
    const prom = mismoMes.reduce((a, b) => a + b, 0) / mismoMes.length;
    const d = (v / prom - 1) * 100;
    $('#cambio').innerHTML = Math.abs(d) < 1 ? L.igualMes(MESES[estado.mes % 12]) : L.frenteMes(L.pct(d, 0), MESES[estado.mes % 12], d > 0);
    return;
  }
  if (!s) {
    $('#cifra').textContent = '0';
    $('#unidad').textContent = L.detectados;
    $('#cambio').innerHTML = L.sinSatelites;
    return;
  }
  const total = s === 'modis' ? resumen.m7 : resumen.v7;
  $('#cifra').textContent = fmt(total);
  $('#unidad').textContent = L.unidad7(s === 'modis' ? 'MODIS' : 'VIIRS');
  if (s === 'modis') {
    $('#cambio').innerHTML = L.vecesMas(dec(RAZON_MUNDO));
  } else if (modisOn()) {
    $('#cambio').innerHTML = L.masQueModis(fmt((RAZON_MUNDO - 1) * 100));
  } else {
    $('#cambio').innerHTML = L.salto(dec(RAZON_MUNDO));
    aviso.hidden = false;
    aviso.innerHTML = L.avisoSinModis(dec(RAZON_MUNDO));
  }
}

// ---------- lista ----------
function lista() {
  const s = sensorEfectivo(), e = estado.escena;
  let filas, titulo, fmtV, tope;
  if (e === 'historia') {
    titulo = L.listaMes(mesTexto(estado.mes));
    filas = Object.entries(paises).map(([iso, p]) => [iso, p.mes[estado.mes] || 0]);
    fmtV = fmt;
  } else if (s === 'viirs' && !modisOn()) {
    titulo = L.listaSalto;
    filas = Object.entries(paises).filter(([, p]) => p.m7 >= 100).map(([iso, p]) => [iso, razon(p)]);
    fmtV = (v) => `×${dec(v)}`;
  } else {
    titulo = L.listaFocos(s === 'viirs' ? 'VIIRS' : 'MODIS');
    filas = Object.entries(paises).map(([iso, p]) => [iso, valor(p, s)]);
    fmtV = fmt;
  }
  filas = filas.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 9);
  tope = filas[0]?.[1] || 1;
  $('#tituloLista').innerHTML = titulo;
  $('#lista').innerHTML = filas.map(([iso, v]) => `<li><button type="button" data-iso="${iso}">
      <span class="iso">${iso}</span><span class="nom">${nombre(iso)}</span><span class="val">${fmtV(v)}</span>
      <span class="barra"><i style="width:${(v / tope) * 100}%"></i></span></button></li>`).join('') || `<li class="nota">${L.sinDatos}</li>`;
}

// ---------- serie mundial ----------
const mesTexto = (i) => `${MESES[i % 12]} ${resumen.anios[0] + Math.floor(i / 12)}`;
function serie() {
  if (estado.escena === 'peru') {
    $('#tituloSerie').innerHTML = L.seriePeru;
    $('#serie').innerHTML = lineasPeru(peru.serie);
    return;
  }
  $('#tituloSerie').innerHTML = L.serieMundo(resumen.anios[0], resumen.anios.at(-1));
  $('#serie').innerHTML = linea(resumen.mundoMes, {
    marca: estado.escena === 'historia' ? estado.mes : null,
    etiquetas: resumen.anios.map((a, i) => (i % 2 === 0 ? [i * 12, String(a)] : null)).filter(Boolean),
  });
}

// ---------- detalle de país ----------
function detalle() {
  const box = $('#detalle');
  const iso = estado.sel;
  if (estado.escena === 'peru' && !iso) { box.hidden = false; $('#bloqueLista').hidden = true; box.innerHTML = detallePeru(); return; }
  if (!iso) { box.hidden = true; $('#bloqueLista').hidden = false; return; }
  const p = paises[iso];
  box.hidden = false; $('#bloqueLista').hidden = true;
  if (!p) { box.innerHTML = cabecera(nombre(iso), L.sinFirms); return; }
  const r = razon(p), tope = Math.max(p.m7, p.v7, 1);
  const prom = p.ven.reduce((a, b) => a + b, 0) / p.ven.length;
  const difSem = prom > 0 ? (p.m7 / prom - 1) * 100 : null;
  box.innerHTML = `${cabecera(nombre(iso), p.reg7.length && IDIOMA === 'es' ? L.masFocosEn(p.reg7.slice(0, 3).map((x) => x[0]).join(', ')) : L.semanaDel(SEMANA))}
    <div class="comparar">
      <div class="fila"><span>MODIS</span><span class="pista"><i style="width:${p.m7 / tope * 100}%;background:${COLOR_INST.MODIS}"></i></span><span class="v">${fmt(p.m7)}</span></div>
      <div class="fila"><span>VIIRS</span><span class="pista"><i style="width:${p.v7 / tope * 100}%;background:${COLOR_INST.VIIRS}"></i></span><span class="v">${fmt(p.v7)}</span></div>
    </div>
    <p class="dato-grande">${r ? L.veRazon(dec(r), nombre(iso)) : L.sinModisSemana}${r && p.m7 < 30 ? L.razonInestable : ''}</p>
    <div class="sub">${L.porDia}</div>
    ${barras(p.dia, resumen.dias.map(diaNum), '#f39325')}
    <div class="sub">${L.frenteAnios(SEMANA_CORTA, resumen.ventAnios[0], resumen.ventAnios.at(-1))}</div>
    ${barras([...p.ven, p.m7], [...resumen.ventAnios.map((a) => `’${String(a).slice(2)}`), '’26'], '#5f7390', p.ven.length)}
    <p class="dato-grande">${difSem === null ? '' : L.frentePromedio(L.pct(difSem, 0))}</p>
    <div class="sub">${L.temporada}</div>
    ${franjaTemporada(p.mes, resumen.anios)}
    ${p.reg7.length && IDIOMA === 'es' ? `<div class="sub">${L.regiones}</div><div class="chips">${p.reg7.map(([n, v]) => `<span>${n} · ${fmt(v)}</span>`).join('')}</div>` : ''}
    ${iso === 'PER' ? `<button class="boton" type="button" data-escena="peru">${L.verPeru}</button>` : ''}`;
}
const cabecera = (t, sub) => `<div class="detalle-cab"><div><h3>${t}</h3><p>${sub}</p></div><button class="cerrar" type="button" data-cerrar aria-label="${L.cerrar}">×</button></div>`;

function detallePeru() {
  const v = peru.validacion;
  const fila = (x) => `<tr><td>${x.anio}</td><td>${fmt(x.obs)}</td><td>${fmt(x.est)}</td><td>${L.pct(x.err)}</td></tr>`;
  let n = 0, m = 0, a = 0;
  for (const d of peru.departamentos) { const t = d.tierra; if (!t?.n) continue; n += t.n; m += t.n * (t.ambos + t.soloM) / 100; a += t.n * (t.ambos + t.soloM + t.soloV) / 100; }
  return `${cabecera(L.peruTitulo, L.peruSub)}
    <p class="dato-grande" style="margin-top:10px">${L.peruTexto(fmt(sumaAnio(peru.serie.viirs, 2024)), fmt(sumaAnio(peru.serie.aqua, 2024)), fmt(sumaAnio(peru.serie.ignivision, 2024)))}</p>
    <div class="sub">${L.pruebaCiegas}</div>
    <table class="val"><tr>${L.cols.map((c) => `<th>${c}</th>`).join('')}</tr>
      ${v.filter((x) => x.fase === 'validación').map(fila).join('')}</table>
    <div class="sub">${L.degrada}</div>
    <table class="val">${v.filter((x) => x.fase === 'MODIS degradado').map(fila).join('')}</table>
    <p class="nota" style="margin:6px 0 0">${L.degradaNota}${peru.corte.includes('parcial') ? L.hastaOctubre : ''}</p>
    <div class="sub">${L.tierra}</div>
    <p class="dato-grande">${L.tierraTexto(fmt(n), L.pct(m / n * 100).replace(/^\+/, ''), L.pct(a / n * 100).replace(/^\+/, ''))}</p>`;
}
const sumaAnio = (arr, anio) => arr.reduce((t, x, i) => t + (Math.floor(peru.serie.yms[i] / 100) === anio ? x : 0), 0);

// ---------- contadores ----------
function contadores() {
  const conFocos = Object.values(paises).filter((p) => valor(p) > 0).length;
  const celdasVivas = sensorEfectivo() ? celdas.length : 0;
  $('#contadores').innerHTML = [
    [fmt(conFocos), L.paisesConFocos],
    [fmt(celdasVivas), L.celdasConFocos],
    [modisOn() ? fmt(resumen.m7) : L.apagado, L.focosModis, !modisOn()],
    [viirsOn() ? fmt(resumen.v7) : L.apagado, L.focosViirs, !viirsOn()],
  ].map(([b, s, rojo]) => `<div><b class="${rojo ? 'rojo' : ''}">${b}</b><span>${s}</span></div>`).join('');
}

// ---------- satélites ----------
function chipsSats() {
  $('#sats').innerHTML = SATELITES.map((s) => `<button type="button" class="sat" data-sat="${s.id}" aria-pressed="${estado.sats[s.id]}">
    <span class="pt" style="background:${COLOR_INST[s.inst]}"></span><span><b>${s.nombre}</b><small>${s.inst}${s.id === 'noaa20' ? ` · ${L.datos}` : ''}</small></span></button>`).join('');
  for (const s of SATELITES) globo.satelite(s.id, estado.sats[s.id]);
}

// ---------- escenarios ----------
const ESCENAS = Object.entries(L.escenas).map(([id, [t, s]]) => ({ id, t, s: s ?? SEMANA_CORTA }));
$('#escenarios').innerHTML = ESCENAS.map((e) => `<li><button type="button" data-escena="${e.id}"><span>${e.t}</span><small>${e.s}</small></button></li>`).join('');

let reloj = null;
function irA(id) {
  estado.escena = id === 'amazonia' ? 'semana' : id;
  estado.sel = null;
  pararTiempo();
  globo.verDepartamentos(false);
  globo.seleccionar(null);
  if (id === 'semana') { Object.keys(estado.sats).forEach((k) => { estado.sats[k] = true; }); estado.sensor = 'modis'; globo.volar(-8, -62, 3.6); globo.girar(true); }
  if (id === 'sinmodis') { estado.sats.terra = estado.sats.aqua = false; estado.sats.snpp = estado.sats.noaa20 = estado.sats.noaa21 = true; estado.sensor = 'modis'; globo.volar(5, 20, 3.4); }
  if (id === 'peru') { Object.keys(estado.sats).forEach((k) => { estado.sats[k] = true; }); estado.sensor = 'modis'; globo.volar(-9.5, -75, 1.75); globo.verDepartamentos(true); globo.seleccionar(indice.PER?.i); }
  if (id === 'historia') { estado.mes = 0; $('#tiempo').hidden = false; globo.volar(5, 15, 3.6); jugar(); }
  if (id === 'amazonia') { Object.keys(estado.sats).forEach((k) => { estado.sats[k] = true; }); globo.volar(-6, -60, 2.1); }
  $('#tiempo').hidden = estado.escena !== 'historia';
  document.querySelectorAll('[data-escena]').forEach((b) => b.closest('#escenarios') && b.setAttribute('aria-current', String(b.dataset.escena === id)));
  todo();
}

function todo() { chipsSats(); heroe(); lista(); serie(); detalle(); contadores(); pintarPaises(); actualizarFocos(); }

// ---------- línea de tiempo ----------
function mesUI() { $('#mes').value = estado.mes; $('#mesTxt').textContent = mesTexto(estado.mes); }
function jugar() {
  estado.jugando = true; $('#play').textContent = '❚❚'; $('#play').setAttribute('aria-label', L.pausar);
  clearInterval(reloj);
  reloj = setInterval(() => { estado.mes = (estado.mes + 1) % 132; paso(); }, 420);
}
function pararTiempo() { estado.jugando = false; clearInterval(reloj); $('#play').textContent = '▶'; $('#play').setAttribute('aria-label', L.reproducir); }
function paso() { mesUI(); heroe(); lista(); serie(); pintarPaises(); }
$('#play').addEventListener('click', () => (estado.jugando ? pararTiempo() : jugar()));
$('#mes').addEventListener('input', (e) => { pararTiempo(); estado.mes = +e.target.value; paso(); });

// ---------- eventos ----------
function elegir(iso, volar = true) {
  estado.sel = iso;
  if (estado.escena === 'historia') pararTiempo();
  const p = indice[iso];
  globo.seleccionar(p?.i);
  if (p && volar) globo.volar(p.centro[0], p.centro[1], Math.max(1.7, Math.min(3.2, 1.55 + p.tam / 40)));
  detalle();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.iso) elegir(b.dataset.iso);
  else if (b.dataset.escena) irA(b.dataset.escena);
  else if (b.dataset.sensor) { estado.sensor = b.dataset.sensor; todo(); }
  else if (b.dataset.sat) {
    estado.sats[b.dataset.sat] = !estado.sats[b.dataset.sat];
    if (estado.escena === 'sinmodis' && modisOn()) estado.escena = 'semana';
    if (!modisOn() && estado.escena === 'semana') estado.escena = 'sinmodis';
    document.querySelectorAll('#escenarios [data-escena]').forEach((x) => x.setAttribute('aria-current', String(x.dataset.escena === estado.escena)));
    todo();
  } else if ('cerrar' in b.dataset) { estado.sel = null; globo.seleccionar(estado.escena === 'peru' ? indice.PER?.i : null); detalle(); }
});
$('#acercar').addEventListener('click', () => globo.acercar(0.8));
$('#alejar').addEventListener('click', () => globo.acercar(1.25));
$('#reiniciar').addEventListener('click', () => irA('semana'));

// pasar el cursor y hacer clic sobre el globo
const tip = $('#tip'); let abajo = null, pendiente = null;
const lienzo = $('#lienzo');
lienzo.addEventListener('pointerdown', (e) => { abajo = [e.clientX, e.clientY]; });
lienzo.addEventListener('pointerup', (e) => {
  if (!abajo || Math.hypot(e.clientX - abajo[0], e.clientY - abajo[1]) > 5) return;
  const h = globo.paisEn(e.clientX, e.clientY);
  if (h?.pais) elegir(h.pais.iso, false);
});
lienzo.addEventListener('pointermove', (e) => {
  if (pendiente) return;
  pendiente = requestAnimationFrame(() => {
    pendiente = null;
    const h = e.buttons ? null : globo.paisEn(e.clientX, e.clientY);
    globo.resaltar(h?.pais?.i);
    lienzo.style.cursor = h?.pais ? 'pointer' : 'grab';
    if (!h?.pais) { tip.hidden = true; return; }
    const p = paises[h.pais.iso], s = sensorEfectivo();
    let linea2 = L.sinDatosMin;
    if (p) {
      if (estado.escena === 'historia') linea2 = L.tipMes(fmt(p.mes[estado.mes] || 0), mesTexto(estado.mes));
      else if (s === 'viirs' && !modisOn()) linea2 = p.m7 >= 30 ? L.tipSalto(dec(razon(p))) : L.tipFocos(fmt(p.v7), 'VIIRS');
      else linea2 = L.tipFocos7(fmt(valor(p, s)), s === 'viirs' ? 'VIIRS' : 'MODIS');
    }
    tip.innerHTML = `<b>${nombre(h.pais.iso)}</b><br><span>${linea2}</span>`;
    tip.style.left = `${e.clientX}px`; tip.style.top = `${e.clientY}px`; tip.hidden = false;
  });
});
lienzo.addEventListener('pointerleave', () => { tip.hidden = true; globo.resaltar(null); });

// búsqueda
const buscar = $('#buscar'), sug = $('#sugerencias');
const sinTilde = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
let opciones = [], activo = 0;
function sugerir() {
  const q = sinTilde(buscar.value.trim());
  opciones = q ? globo.paises.filter((p) => sinTilde(nombre(p.iso)).includes(q) || sinTilde(paises[p.iso]?.n || '').includes(q) || sinTilde(paises[p.iso]?.en || '').includes(q) || p.iso.toLowerCase() === q).slice(0, 8) : [];
  activo = 0;
  sug.hidden = !opciones.length;
  sug.innerHTML = opciones.map((p, i) => `<li role="option" data-i="${i}" aria-selected="${i === activo}">${nombre(p.iso)}<small>${fmt(paises[p.iso]?.m7 || 0)} MODIS</small></li>`).join('');
}
function confirmar(i) { const p = opciones[i]; if (!p) return; buscar.value = ''; sug.hidden = true; buscar.blur(); elegir(p.iso); }
buscar.addEventListener('input', sugerir);
buscar.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); activo = (activo + (e.key === 'ArrowDown' ? 1 : -1) + opciones.length) % Math.max(1, opciones.length); sug.querySelectorAll('li').forEach((li, i) => li.setAttribute('aria-selected', String(i === activo))); }
  if (e.key === 'Enter') confirmar(activo);
  if (e.key === 'Escape') { buscar.value = ''; sug.hidden = true; buscar.blur(); }
});
sug.addEventListener('pointerdown', (e) => { const li = e.target.closest('li'); if (li) { e.preventDefault(); confirmar(+li.dataset.i); } });
addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement !== buscar) { e.preventDefault(); buscar.focus(); }
  if (e.key === 'Escape' && estado.sel && document.activeElement !== buscar) { estado.sel = null; globo.seleccionar(null); detalle(); }
});

// método
$('#abrirMetodo').addEventListener('click', () => { $('#metodo').showModal(); });
$('#metodoTxt').innerHTML = L.metodoHtml({
  d1: fechaCorta(resumen.dias[0]), d2: fechaCorta(resumen.dias.at(-1)), anio: ANIO_S, frp: resumen.altoFrp,
  validacion: peru.validacion.filter((x) => x.fase === 'validación').map((x) => L.pct(x.err)).join(', '),
  fuente: IDIOMA === 'en' ? resumen.fuente.replace('NRT y archivo anual por país', 'NRT and annual archive per country').replace('regiones', 'regions') : resumen.fuente,
  corte: resumen.corte,
  corteP: IDIOMA === 'en' ? peru.corte.replace(/focos hasta el (\d+)-oct-(\d{4}) \(oct-\d{4} parcial\)/, 'hotspots through Oct $1, $2 (October partial)') : peru.corte,
});

// ---------- arranque ----------
irA('semana');
$('#cargando').classList.add('fuera');
setTimeout(() => $('#cargando').remove(), 700);
