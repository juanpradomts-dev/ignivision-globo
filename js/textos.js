// Textos de la interfaz en español e inglés. El idioma sale de ?lang=, luego de la última elección
// guardada y, si no hay ninguna, del idioma del navegador.
const pedido = new URLSearchParams(location.search).get('lang');
let guardado = null;
try { guardado = localStorage.getItem('ignivision-idioma'); } catch { /* modo privado */ }
export const IDIOMA = ['es', 'en'].includes(pedido) ? pedido
  : ['es', 'en'].includes(guardado) ? guardado
  : (navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en';

export function cambiarIdioma(nuevo) {
  const lang = nuevo === 'en' ? 'en' : 'es'; // solo dos valores fijos; la página no sale de su propia ruta
  try { localStorage.setItem('ignivision-idioma', lang); } catch { /* sin almacenamiento */ }
  location.search = `?lang=${lang}`;
}

const miles = (sep) => (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
const signo = (x) => (x > 0 ? '+' : x < 0 ? '−' : '');

const ES = {
  fmt: miles(' '),
  dec: (x, d = 1) => x.toFixed(d).replace('.', ','),
  pct: (x, d = 1) => `${signo(x)}${Math.abs(x).toFixed(d).replace('.', ',')} %`,
  meses: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
  iniciales: ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'],
  dia: (d, m) => `${d} ${ES.meses[m]}`,
  rango: (d1, d2, m, a) => `${d1}–${d2} ${ES.meses[m]}${a ? ` ${a}` : ''}`,
  mil: (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.', ',')} M` : n >= 1e3 ? `${Math.round(n / 1e3)} mil` : String(Math.round(n))),

  titulo: 'Ignivision — Atlas de focos de calor',
  descripcion: 'Globo 3D con los focos de calor de NASA FIRMS (MODIS y VIIRS). Apaga un satélite y mira qué pasa con la serie de 20 años.',
  lienzo: 'Globo terrestre con focos de calor. Arrastra para girar, rueda para acercar.',
  subtitulo: (sem) => `Focos de calor · NASA FIRMS · semana del ${sem}`,
  buscar: 'Buscar país', cargando: 'Cargando datos de NASA FIRMS…',
  satelites: 'Satélites', clicApagar: 'clic para apagar', escenarios: 'Escenarios', sensor: 'Sensor',
  alejar: 'Alejar', acercar: 'Acercar', reiniciar: 'Volver al inicio', metodo: 'Método y fuentes', cerrar: 'Cerrar',
  pausar: 'Pausar', reproducir: 'Reproducir', mes: 'Mes', otroIdioma: 'EN', otroIdiomaNombre: 'English',

  focos: 'focos',
  unidad7: (s) => `focos · 7 días · ${s}`,
  unidadMes: (m) => `focos MODIS · ${m}`,
  detectados: 'focos detectados',
  sinSatelites: 'Sin satélites encendidos no hay nada que contar.',
  vecesMas: (r) => `VIIRS ve <b>${r} veces más</b> esa misma semana`,
  masQueModis: (p) => `<span class="sube">+${p} %</span> frente a MODIS: más resolución, no más fuego`,
  salto: (r) => `<span class="sube">×${r} de un día para otro</span>`,
  avisoSinModis: (r) => `<b>Aqua y Terra apagados.</b> La serie de 20 años pasa a VIIRS y salta ×${r}. Parece que el mundo arde más; en realidad cambió el sensor. Ignivision corrige el salto con un factor por región y estación: en el Perú el error quedó dentro de ±7 % (2022–2024).`,
  igualMes: (m) => `igual que un ${m} promedio de 2015–2025`,
  frenteMes: (p, m, sube) => `<span class="${sube ? 'sube' : 'ok'}">${p}</span> frente al ${m} promedio de 2015–2025`,

  listaMes: (m) => `Dónde hubo más focos · ${m}`,
  listaSalto: 'Dónde más salta la serie <span class="nota">≥ 100 focos MODIS</span>',
  listaFocos: (s) => `Dónde hay más focos <span class="nota">${s}</span>`,
  sinDatos: 'Sin datos',

  seriePeru: 'Perú · focos por año <span class="nota">escala log · 2003–2025</span>',
  serieMundo: (a, b) => `MODIS mundial · focos por mes <span class="nota">${a}–${b}</span>`,
  llegaViirs: 'llega VIIRS', viirsCrudo: 'VIIRS crudo', modisAqua: 'MODIS Aqua',
  ariaSerie: (m) => `Serie mensual, máximo ${m}`,
  ariaPeru: 'Focos por año en el Perú: VIIRS crudo, MODIS Aqua e Ignivision',
  ariaTemporada: 'Focos MODIS por mes y año',

  sinFirms: 'Sin datos de FIRMS para este territorio',
  masFocosEn: (r) => `Más focos en ${r}`,
  semanaDel: (s) => `Semana del ${s}`,
  veRazon: (r, p) => `VIIRS ve <b>×${r}</b> lo que ve MODIS en ${p}`,
  sinModisSemana: 'MODIS no registró focos esta semana',
  razonInestable: ' <span class="nota">(pocos focos: razón poco estable)</span>',
  porDia: 'Focos MODIS por día',
  frenteAnios: (s, a, b) => `Esta semana frente al ${s} de ${a}–${b}`,
  frentePromedio: (p) => `<b>${p}</b> frente al promedio de esos días`,
  temporada: 'Temporada de fuego · MODIS por mes',
  regiones: 'Regiones con más focos esta semana',
  verPeru: 'Ver la serie armonizada del Perú',

  peruTitulo: 'Perú · una serie sin saltos',
  peruSub: '25 departamentos × 2 estaciones = 50 factores',
  peruTexto: (v, a, i) => `VIIRS crudo marca <b>${v}</b> focos en 2024; MODIS Aqua, <b>${a}</b>. Ignivision divide VIIRS entre el factor de cada departamento y estación y estima <b>${i}</b>.`,
  pruebaCiegas: 'Prueba a ciegas · calibrado con 2012–2021',
  cols: ['Año', 'Aqua', 'Ignivision', 'Error'],
  degrada: 'Desde 2025 Aqua se degrada',
  degradaNota: 'Aqua empieza a ver menos de lo que hay: la diferencia ya no es error de Ignivision, es la razón para dejar de depender de MODIS.',
  hastaOctubre: ' 2026 llega hasta octubre.',
  tierra: 'Control en tierra',
  tierraTexto: (n, m, a) => `De <b>${n}</b> incendios registrados en el terreno, MODIS vio <b>${m}</b>; sumando VIIRS, <b>${a}</b>.`,

  paisesConFocos: 'países con focos', celdasConFocos: 'celdas de 1° con focos',
  focosModis: 'focos MODIS', focosViirs: 'focos VIIRS', apagado: 'apagado', datos: 'datos',

  escenas: {
    semana: ['Esta semana', null],
    sinmodis: ['¿Y si MODIS se apaga?', 'Aqua y Terra'],
    peru: ['Perú: 24 años sin saltos', '2003–2026'],
    historia: ['Temporadas 2015–2025', '132 meses'],
    amazonia: ['Amazonía', 'esta semana'],
  },

  tipMes: (v, m) => `${v} focos MODIS · ${m}`,
  tipSalto: (r) => `la serie salta ×${r}`,
  tipFocos: (v, s) => `${v} focos ${s}`,
  tipFocos7: (v, s) => `${v} focos ${s} · 7 días`,
  sinDatosMin: 'sin datos',

  metodoHtml: ({ d1, d2, anio, frp, validacion, fuente, corte, corteP }) => `
  <h3>Cómo leer este globo</h3>
  <p>Cada punto es una celda de 1° con focos de calor detectados por MODIS entre el ${d1} y el ${d2} de ${anio}. El tamaño crece con el número de focos; el tono más claro marca focos de alta potencia (FRP ≥ ${frp} MW).</p>
  <h4>MODIS y VIIRS</h4>
  <p>MODIS (Aqua y Terra, píxel de 1 km) tiene la serie más larga, desde 2000. VIIRS (Suomi NPP, NOAA-20 y NOAA-21, píxel de 375 m) ve incendios más pequeños, así que cuenta muchos más focos. Los conteos VIIRS de esta página son de NOAA-20.</p>
  <h4>Lo que es dato y lo que es estimación</h4>
  <ul>
    <li><b>Dato:</b> los totales por país y por día de MODIS y VIIRS, las celdas MODIS y la serie mensual 2015–2025.</li>
    <li><b>Comparación con otros años:</b> los mismos 7 días del calendario en cada año de 2015 a 2025, tal como los trae la plataforma.</li>
    <li><b>Estimación:</b> con VIIRS, el tamaño de cada celda es el de MODIS multiplicado por la razón VIIRS/MODIS de su país esa semana. FIRMS no da aquí las celdas VIIRS.</li>
    <li><b>Ilustrativo:</b> las órbitas tienen la inclinación y el ancho de barrido reales (MODIS 2 330 km, VIIRS 3 040 km), pero no la posición en tiempo real y van aceleradas.</li>
  </ul>
  <h4>La armonización de Ignivision</h4>
  <p>Para el Perú, VIIRS se divide entre un factor por departamento y estación (seca y lluvias), calibrado con febrero 2012–diciembre 2021 frente a MODIS Aqua. En la prueba a ciegas 2022–2024 el total nacional quedó a ${validacion} de Aqua. Para el resto del mundo la receta es la misma, pero la calibración por región todavía no está hecha: por eso aquí solo se muestra el salto.</p>
  <h4>Fuentes</h4>
  <p>${fuente}. Corte del ${corte}. Perú: ${corteP}. Datos de la plataforma Ignivision del equipo JARFYN FIRE (NASA Space Apps 2026). Nombres de países en inglés: tabla ISO 3166.</p>`,
};

const EN = {
  fmt: miles(','),
  dec: (x, d = 1) => x.toFixed(d),
  pct: (x, d = 1) => `${signo(x)}${Math.abs(x).toFixed(d)}%`,
  meses: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  iniciales: ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'],
  dia: (d, m) => `${EN.meses[m]} ${d}`,
  rango: (d1, d2, m, a) => `${EN.meses[m]} ${d1}–${d2}${a ? `, ${a}` : ''}`,
  mil: (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(Math.round(n))),

  titulo: 'Ignivision — Fire Hotspot Atlas',
  descripcion: '3D globe of NASA FIRMS fire hotspots (MODIS and VIIRS). Switch off a satellite and see what happens to the 20-year record.',
  lienzo: 'Globe with fire hotspots. Drag to rotate, scroll to zoom.',
  subtitulo: (sem) => `Fire hotspots · NASA FIRMS · week of ${sem}`,
  buscar: 'Search country', cargando: 'Loading NASA FIRMS data…',
  satelites: 'Satellites', clicApagar: 'click to switch off', escenarios: 'Scenarios', sensor: 'Sensor',
  alejar: 'Zoom out', acercar: 'Zoom in', reiniciar: 'Back to start', metodo: 'Method & sources', cerrar: 'Close',
  pausar: 'Pause', reproducir: 'Play', mes: 'Month', otroIdioma: 'ES', otroIdiomaNombre: 'Español',

  focos: 'hotspots',
  unidad7: (s) => `hotspots · 7 days · ${s}`,
  unidadMes: (m) => `MODIS hotspots · ${m}`,
  detectados: 'hotspots detected',
  sinSatelites: 'With every satellite off, there is nothing left to count.',
  vecesMas: (r) => `VIIRS sees <b>${r} times more</b> in the same week`,
  masQueModis: (p) => `<span class="sube">+${p}%</span> vs MODIS: sharper eyes, not more fire`,
  salto: (r) => `<span class="sube">×${r} overnight</span>`,
  avisoSinModis: (r) => `<b>Aqua and Terra are off.</b> The 20-year record switches to VIIRS and jumps ×${r}. It looks like the world is burning more; in fact the sensor changed. Ignivision removes the jump with a factor per region and season: in Peru the error stayed within ±7% (2022–2024).`,
  igualMes: (m) => `same as an average ${m} in 2015–2025`,
  frenteMes: (p, m, sube) => `<span class="${sube ? 'sube' : 'ok'}">${p}</span> vs an average ${m} in 2015–2025`,

  listaMes: (m) => `Most hotspots · ${m}`,
  listaSalto: 'Where the record jumps most <span class="nota">≥ 100 MODIS hotspots</span>',
  listaFocos: (s) => `Most hotspots <span class="nota">${s}</span>`,
  sinDatos: 'No data',

  seriePeru: 'Peru · hotspots per year <span class="nota">log scale · 2003–2025</span>',
  serieMundo: (a, b) => `Global MODIS · per month <span class="nota">${a}–${b}</span>`,
  llegaViirs: 'VIIRS arrives', viirsCrudo: 'Raw VIIRS', modisAqua: 'MODIS Aqua',
  ariaSerie: (m) => `Monthly series, peak ${m}`,
  ariaPeru: 'Hotspots per year in Peru: raw VIIRS, MODIS Aqua and Ignivision',
  ariaTemporada: 'MODIS hotspots by month and year',

  sinFirms: 'No FIRMS data for this territory',
  masFocosEn: (r) => `Most hotspots in ${r}`,
  semanaDel: (s) => `Week of ${s}`,
  veRazon: (r, p) => `VIIRS sees <b>×${r}</b> what MODIS sees in ${p}`,
  sinModisSemana: 'MODIS recorded no hotspots this week',
  razonInestable: ' <span class="nota">(few hotspots: unstable ratio)</span>',
  porDia: 'MODIS hotspots per day',
  frenteAnios: (s, a, b) => `This week vs ${s} in ${a}–${b}`,
  frentePromedio: (p) => `<b>${p}</b> vs the average for those days`,
  temporada: 'Fire season · MODIS per month',
  regiones: 'Regions with most hotspots this week',
  verPeru: 'See Peru’s harmonized record',

  peruTitulo: 'Peru · a record without jumps',
  peruSub: '25 departments × 2 seasons = 50 factors',
  peruTexto: (v, a, i) => `Raw VIIRS counts <b>${v}</b> hotspots in 2024; MODIS Aqua, <b>${a}</b>. Ignivision divides VIIRS by each department’s seasonal factor and estimates <b>${i}</b>.`,
  pruebaCiegas: 'Blind test · calibrated on 2012–2021',
  cols: ['Year', 'Aqua', 'Ignivision', 'Error'],
  degrada: 'From 2025, Aqua degrades',
  degradaNota: 'Aqua starts to miss fires that are there: the gap is no longer Ignivision’s error, it is the reason to stop depending on MODIS.',
  hastaOctubre: ' 2026 runs through October.',
  tierra: 'Ground check',
  tierraTexto: (n, m, a) => `Of <b>${n}</b> fires recorded on the ground, MODIS saw <b>${m}</b>; adding VIIRS, <b>${a}</b>.`,

  paisesConFocos: 'countries with hotspots', celdasConFocos: '1° cells with hotspots',
  focosModis: 'MODIS hotspots', focosViirs: 'VIIRS hotspots', apagado: 'off', datos: 'data',

  escenas: {
    semana: ['This week', null],
    sinmodis: ['What if MODIS goes dark?', 'Aqua & Terra'],
    peru: ['Peru: 24 years, no jumps', '2003–2026'],
    historia: ['Fire seasons 2015–2025', '132 months'],
    amazonia: ['Amazon', 'this week'],
  },

  tipMes: (v, m) => `${v} MODIS hotspots · ${m}`,
  tipSalto: (r) => `record jumps ×${r}`,
  tipFocos: (v, s) => `${v} ${s} hotspots`,
  tipFocos7: (v, s) => `${v} ${s} hotspots · 7 days`,
  sinDatosMin: 'no data',

  metodoHtml: ({ d1, d2, anio, frp, validacion, fuente, corte, corteP }) => `
  <h3>How to read this globe</h3>
  <p>Each dot is a 1° cell with fire hotspots detected by MODIS between ${d1} and ${d2}, ${anio}. Dots grow with the number of hotspots; the lighter tone marks high-power hotspots (FRP ≥ ${frp} MW).</p>
  <h4>MODIS and VIIRS</h4>
  <p>MODIS (Aqua and Terra, 1 km pixel) has the longest record, since 2000. VIIRS (Suomi NPP, NOAA-20 and NOAA-21, 375 m pixel) sees smaller fires, so it counts many more hotspots. VIIRS counts on this page come from NOAA-20.</p>
  <h4>What is data and what is an estimate</h4>
  <ul>
    <li><b>Data:</b> MODIS and VIIRS totals per country and per day, the MODIS cells and the 2015–2025 monthly series.</li>
    <li><b>Comparison with other years:</b> the same 7 calendar days in each year from 2015 to 2025, as provided by the platform.</li>
    <li><b>Estimate:</b> in VIIRS mode, each cell’s size is the MODIS cell times its country’s VIIRS/MODIS ratio for that week. FIRMS does not provide the VIIRS cells here.</li>
    <li><b>Illustrative:</b> orbits use the real inclination and swath width (MODIS 2,330 km, VIIRS 3,040 km), but not the live position, and they are sped up.</li>
  </ul>
  <h4>How Ignivision harmonizes</h4>
  <p>For Peru, VIIRS is divided by a factor per department and season (dry and wet), calibrated on February 2012–December 2021 against MODIS Aqua. In the 2022–2024 blind test the national total landed at ${validacion} of Aqua. The same recipe applies to the rest of the world, but the regional calibration is not done yet, so outside Peru this globe only shows the jump.</p>
  <h4>Sources</h4>
  <p>${fuente}. Data cut-off ${corte}. Peru: ${corteP}. Data from the Ignivision platform by team JARFYN FIRE (NASA Space Apps 2026). English country names: ISO 3166 table.</p>`,
};

export const L = IDIOMA === 'en' ? EN : ES;
