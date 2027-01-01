'use strict';
// Pantalla grande opcional: muestra la partida a todos. No controla nada.
let e = null, sala = (new URLSearchParams(location.search).get('sala') || '').toUpperCase();
const mandarPantalla = (a, d) => mandar(`/jugar/${a}`, { sala, p: pantalla, ...d }).catch(err => aviso(err.message));
const botonSonido = () => e.fuente !== 'muestras' ? '' : `<button class="boton suave" data-a="sonido" aria-pressed="${suenaAqui}">${suenaAqui ? 'Sonido: encendido' : 'Que suene aquí'}</button>`;

const botonGrande = () => document.fullscreenEnabled && !document.fullscreenElement ? '<button class="boton suave" data-a="grande">Pantalla completa</button>' : '';
document.addEventListener('fullscreenchange', () => { if (e) pintar(e); });

function pedirCodigo(nota = '') {
  for (const s of ['sala', 'mesa']) $('#' + s).hidden = true;
  $('#pedir').hidden = false;
  $('#nota').textContent = nota;
  $('#codigo').focus();
}

function pintarSala() {
  pinta('rocola', rocola());
  pinta('union', `<div class="union">${qr(enlace(e.sala))}<div><p>Escanea con tu celular, o entra a</p><p class="url">${esc(location.host)}</p><p>y escribe el código</p>${teclas(e.sala)}</div></div><div class="fila">${botonGrande()}${botonSonido()}</div>`);
  pinta('gente', `<h2>Ya están</h2><ul class="gente">${e.jugadores.map(j => `<li class="${j.conectado ? '' : 'ausente'}">${cara(j)}${esc(j.nombre)}</li>`).join('')}</ul>`);
}

// ---------- mesa ----------
const caraDe = (n, clase) => { const j = e.jugadores.find(x => x.n === n); return j ? cara(j, clase) : ''; };
const monoDe = n => { const j = e.jugadores.find(x => x.n === n); return j ? mono(j) : ''; };
const tristeDe = (n, robo) => { const j = e.jugadores.find(x => x.n === n); return j ? monoTriste(j, robo) : ''; };
const nombre = n => esc((e.jugadores.find(j => j.n === n) || { nombre: 'Alguien' }).nombre);

function pintarMesa() {
  const activo = e.jugadores.find(j => j.n === e.activo), a = e.ajustes;
  pinta('tope', `<span class="marca">Rolómetro</span>${e.fase === 'final' ? '' : `<span class="nota">Rola ${e.ronda}</span>`}<div class="controles">${botonGrande()}${botonSonido()}<span class="nota">Partida ${e.sala}</span></div>`);

  let escena;
  const marco = h => `${dial()}<div class="dicho">${h}</div>`;
  const falla = e.error ? `<p class="falla">${esc(e.error)}</p>` : '';
  if (e.fase === 'listo' || e.fase === 'cargando') {
    escena = (activo && e.fase === 'listo' ? h => `${cara(activo, 'enorme')}<div class="dicho">${h}</div>` : marco)(`<h1>${activo ? `Le toca a ${esc(activo.nombre)}` : '¿Todos listos?'}</h1><p>${e.fase === 'cargando' ? 'Buscando la rola…' : activo ? 'Pon la rola desde tu celular cuando haya silencio.' : 'Cualquiera puede poner la rola desde su celular.'}</p>${falla}`);
  } else if (e.fase === 'adivina') {
    const van = e.jugadores.filter(j => j.confirmado).length;
    escena = marco(`<h1>¿De qué año es?</h1><p>${activo ? `${esc(activo.nombre)} la acomoda en su línea.` : `Ya confirmaron ${van} de ${e.jugadores.length}.`}</p><span data-limite></span>${falla}`);
  } else if (e.fase === 'robo') {
    escena = marco(`<h1>¿Alguien se la roba?</h1><p>Si crees que ${esc(activo.nombre)} falló, reta desde tu celular. Pueden retar todos.</p><span data-limite></span>`);
  } else if (e.fase === 'mini') {
    const m = e.mini, res = m.fin ? resultadoMini() : null;
    escena = `<div class="dicho">${m.fin ? `<div class="caras n${Math.min(5, m.ganadores.length)}">${m.ganadores.slice(0, 5).map(monoDe).join('')}</div><h1>${res[0]}</h1><p>${res[1]}</p>` : `<p>Minijuego · cada quien en su celular</p><h1>${MINIS[m.cual][0]}</h1><p>${MINIS[m.cual][1]}</p><p class="premio">${premioMini(m)}</p><span data-limite></span>`}</div>${tablaMini()}`;
  } else if (e.fase === 'revelar') {
    const r = e.resultado, g = r.ganoCarta;
    // Bailan los que ganaron la carta y, si queda lugar, sufren los que fallaron.
    const fila = g.slice(0, 4).map(x => monoDe(x.n)).concat(r.jugadas.filter(x => !x.bien).slice(0, Math.max(0, 4 - g.length)).map(x => tristeDe(x.n, x.robo)));
    const titulo = !g.length ? 'Nadie se la llevó' : activo ? (r.jugadas.some(x => x.n === g[0].n && x.bien && x.robo) ? `¡${juntar(g.map(x => nombre(x.n)))} ${g.length > 1 ? 'se la robaron' : 'se la robó'}!` : `¡${nombre(g[0].n)} le atinó!`) : g.length === 1 ? `Solo le atinó ${nombre(g[0].n)}` : `Le atinaron ${g.length}`;
    escena = `<div class="carta-grande${r.portada ? ' con-foto' : ''}" ${decada(r)}><div class="cuadro">${dibujo(r)}${r.portada ? `<img src="${esc(r.portada)}" alt="" onerror="this.remove()">` : ''}</div><div class="pie-carta"><span class="anio">${r.anio}</span><b>${esc(r.titulo)}</b>${esc(r.artista)}</div></div>
      <div class="dicho">${fila.length ? `<div class="caras festejan n${fila.length}">${fila.join('')}</div>` : ''}<h1>${titulo}</h1><ul class="jugadas">${r.jugadas.map(x => `<li class="${x.bien ? 'si' : 'no'}">${caraDe(x.n)}${nombre(x.n)}: ${x.robo ? (x.bien ? 'robo exitoso' : 'perdió la apuesta') : x.bien ? 'bien' : x.lugar === null ? 'no la acomodó' : 'falló'}${x.ficha ? ', +1 ficha por título y artista' : ''}${dichoRacha(x)}</li>`).join('')}</ul></div>`;
  } else {
    escena = `<div class="dicho ganador${e.premios && e.premios.length ? ' chico' : ''}"><div class="caras n${Math.min(5, e.ganadores.length)}">${e.ganadores.slice(0, 5).map(monoDe).join('')}</div><p>La partida es de</p><h1>${juntar(e.ganadores.map(nombre))}</h1></div>${listaPremios()}`;
  }
  pinta('escena', escena);

  const estado = j => !j.conectado ? 'sin conexión' : e.fase === 'adivina' && !activo ? (j.confirmado ? 'listo' : 'pensando') : e.fase === 'robo' && j !== activo ? (e.robos.some(r => r.n === j.n) ? 'apostó' : j.paso ? 'pasa' : 'decide') : '';
  pinta('marcador', `<ul class="marcador${e.jugadores.length > 6 ? ' muchos' : ''}">${e.jugadores.map(j => `<li class="${(e.fase === 'final' ? e.ganadores.includes(j.n) : j === activo) ? 'toca' : ''} ${j.conectado ? '' : 'ausente'}${j.racha >= 3 ? ' enllamas' : ''}" style="--c:${j.color}">${cara(j)}<div class="datos"><div class="arriba"><span class="nombre">${esc(j.nombre)}</span>${llama(j)}<span class="num">${j.linea.length}<small> de ${a.meta}</small></span></div>
    <div class="abajo">${fichas(j.fichas, e.fichasMax)}<span class="est">${estado(j)}</span></div></div></li>`).join('')}</ul>`);

  const quien = e.fase === 'final' ? e.jugadores.find(j => j.n === e.ganadores[0]) : activo;
  if (!quien) {
    return pinta('cinta', `<div class="fila">${qr(enlace(e.sala), 'chiquita')}<span class="nota">¿Llegó alguien más? Puede entrar a media partida con el código <strong>${e.sala}</strong>.</span></div>`);
  }
  const gano = e.fase === 'revelar' && e.resultado.ganoCarta.find(g => g.n === quien.n), nueva = gano ? gano.pos : -1;
  const marca = i => {
    if (!['adivina', 'robo'].includes(e.fase)) return '';
    const r = e.robos.filter(x => x.lugar === i).map(x => nombre(x.n)).join(', ');
    return (i === quien.lugar ? '<span class="marca-h">?</span>' : '') + (r ? `<span class="marca-h ladron">${r}</span>` : '');
  };
  pinta('cinta', `<h2>La línea de ${esc(quien.nombre)}</h2><div class="riel-h${quien.linea.length > 7 ? ' llena' : ''}">${quien.linea.map((c, i) => `${marca(i)}<div class="carta${i === nueva ? ' nueva' : ''}" ${decada(c)}><span class="anio">${c.anio}</span><span class="txt"><b>${esc(c.titulo)}</b><small>${esc(c.artista)}</small></span></div>`).join('')}${marca(quien.linea.length)}</div>`);
}

function pintar(nuevo) {
  e = nuevo;
  const enSala = e.fase === 'sala';
  $('#pedir').hidden = true;
  $('#sala').hidden = !enSala;
  $('#mesa').hidden = enSala;
  enSala ? pintarSala() : pintarMesa();
  verAsalto();
}

const entrar = () => { location.search = `?sala=${encodeURIComponent($('#codigo').value.replace(/[^a-z]/gi, '').slice(0, 4).toUpperCase())}`; };
document.addEventListener('submit', ev => { ev.preventDefault(); entrar(); });
// Con la cuarta letra entra solo: los teclados de tele son lentos.
$('#codigo').addEventListener('input', ev => { if (ev.target.value.replace(/[^a-z]/gi, '').length >= 4) entrar(); });
document.addEventListener('click', async ev => {
  const boton = ev.target.closest('button');
  if (boton && boton.dataset.a === 'grande') return document.documentElement.requestFullscreen().catch(() => aviso('Esta pantalla no dejó ponerse completa.'));
  if (!boton || boton.dataset.a !== 'sonido') return;
  const si = !suenaAqui;
  if (si && !await permitirSonido()) return aviso('Esta pantalla no dejó activar el sonido.');
  if (!si) callar();
  suenaAqui = si;
  await mandarPantalla('sonido', { si });
  pintar(e);
});

noDormir();
if (!sala) pedirCodigo();
else conectar(() => `/eventos?${new URLSearchParams({ sala, p: pantalla, suena: suenaAqui ? 1 : 0 })}`, pintar, {
  tocar: d => tocar(d, r => mandarPantalla('sonando', r)),
  reaccion: volar,
  callar,
  // 410 = la sala no existe. Si solo se cayó la red, se reintenta.
  cerrada: reabrir => mandar('/jugar/estoy', { sala }).then(reabrir, err => (/no existe/.test(err.message) ? pedirCodigo('Ese código no existe o la partida ya se cerró.') : reabrir())),
});
