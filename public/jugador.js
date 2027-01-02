'use strict';
const guarda = {
  leer: k => { try { return localStorage.getItem(k); } catch { return null; } },
  poner: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
};
const consulta = new URLSearchParams(location.search);
const salaEnlace = (consulta.get('sala') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
let [sala, id] = (guarda.leer('rolo') || '').split(':');
if (salaEnlace && salaEnlace !== sala) { sala = salaEnlace; id = null; }

let e = null;            // último estado
let lugar = null;        // hueco elegido en mi línea
let robo = null;         // hueco elegido para robar
let claveRonda = '';
const abiertos = {};     // qué secciones plegables dejó abiertas

const accion = async (a, d = {}) => {
  try { return await mandar(`/jugar/${a}`, { sala, id, p: pantalla, ...d }); }
  catch (err) { if (err.codigo === 410) olvidar(err.message); else aviso(err.message); return null; }
};

function olvidar(nota) {
  guarda.poner('rolo', null);
  location.replace(nota ? `/?aviso=${encodeURIComponent(nota)}` : '/');
}

// ---------- entrar ----------
function entrada() {
  for (const r of ['cabeza', 'campos', 'medio', 'abajo', 'control', 'pie']) pinta(r, '');
  const nombre = '<label for="nombre"><strong>¿Cómo te llamas?</strong></label><input type="text" id="nombre" maxlength="16" autocomplete="off" placeholder="Tu nombre o el de tu equipo" required>';
  pinta('arriba', `<div class="entrada">
    ${rocola()}
    <h1>Rolómetro</h1>
    <p>Suenan unos segundos de una rola. Tú la acomodas por año en tu línea del tiempo.</p>
    ${salaEnlace ? `<form data-como="entrar">${nombre}<button class="boton">Entrar a la partida ${salaEnlace}</button></form>`
    : `<form data-como="crear">${nombre}<button class="boton">Crear partida</button></form>
       <form data-como="codigo"><label for="codigo"><strong>¿Ya hay una partida?</strong></label><div class="fila"><input type="text" id="codigo" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="Código" required style="min-width:0;text-transform:uppercase"><button class="boton suave" style="min-height:48px">Entrar</button></div></form>`}</div>`);
}

document.addEventListener('submit', async ev => {
  ev.preventDefault();
  const como = ev.target.dataset.como, boton = ev.target.querySelector('.boton');
  if (como === 'codigo') { location.href = `/?sala=${encodeURIComponent($('#codigo').value.trim().toUpperCase())}`; return; }
  const permiso = como === 'crear' ? permitirSonido() : null;   // tiene que pedirse dentro del toque
  boton.disabled = true;
  try {
    const r = await mandar(`/jugar/${como}`, { sala, nombre: $('#nombre').value });
    ({ sala, id } = r);
    guarda.poner('rolo', `${sala}:${id}`);
    if (permiso) { suenaAqui = await permiso; guarda.poner('rolo-suena', suenaAqui ? '1' : null); }
    history.replaceState(null, '', `/?sala=${sala}`);
    escuchar();
  } catch (err) { boton.disabled = false; aviso(err.message); }
});

// ---------- piezas ----------
const carta = (c, nueva) => `<li class="carta${nueva ? ' nueva' : ''}" ${decada(c)}><span class="anio">${c.anio}</span><span class="txt">${esc(c.titulo)}<small>${esc(c.artista)}</small></span></li>`;

/** Línea vertical. `hueco(i)` devuelve el HTML que va antes de la carta i (o nada). */
function linea(cartas, hueco = () => '', nueva = -1) {
  let h = '';
  cartas.forEach((c, i) => { h += hueco(i) + carta(c, i === nueva); });
  return `<ol class="linea">${h}${hueco(cartas.length)}</ol>`;
}
const textoHueco = (cartas, i) => i === 0 ? `Antes de ${cartas[0].anio}` : i === cartas.length ? `Después de ${cartas[i - 1].anio}` : `Entre ${cartas[i - 1].anio} y ${cartas[i].anio}`;

const miLinea = yo => plegable('linea', `Ver mi línea (${plural(yo.linea.length, 'carta', 'cartas')})`, linea(yo.linea));

function dichoJugada(x, nombre) {
  const extra = x.ficha ? ', y se llevó una ficha por título y artista' : '';
  if (x.robo) return `<span class="${x.bien ? 'si' : 'no'}">${esc(nombre)} ${x.bien ? 'se robó la carta' : 'quiso robar y falló'}</span>`;
  return `<span class="${x.bien ? 'si' : 'no'}">${esc(nombre)} ${x.bien ? 'le atinó' : x.lugar === null ? 'no la acomodó' : 'falló'}${extra}${dichoRacha(x)}</span>`;
}

// ---------- anfitrión ----------
const GENEROS = { clasico: 'Rock en inglés', ingles: 'Pop en inglés', hiphop: 'Hip hop y R&amp;B', disco: 'Disco y electrónica', country: 'Country', rock: 'Rock en español', pop: 'Pop en español', baladas: 'Baladas', boleros: 'Boleros', regional: 'Regional', tropical: 'Cumbia y salsa', urbano: 'Reggaetón y rap' };
const seg = (campo, actual, pares) => `<div class="seg">${pares.map(([v, t]) => `<button data-campo="${campo}" data-valor="${v}" class="${String(actual) === String(v) ? 'on' : ''}" aria-pressed="${String(actual) === String(v)}">${t}</button>`).join('')}</div>`;
const plegable = (k, titulo, h, abierto = false) => `<details data-det="${k}" ${abiertos[k] ?? abierto ? 'open' : ''}><summary>${titulo}</summary>${h}</details>`;

const interruptor = () => e.fuente !== 'muestras' ? '' : `<button class="interruptor" role="switch" aria-checked="${suenaAqui}" data-a="sonido"><span>Que suene aquí<small>${suenaAqui ? 'Este celular es la bocina. Súbele el volumen.' : e.bocinas ? 'Ya suena en otro celular.' : 'Falta que un celular sea la bocina.'}</small></span><i></i></button>`;

function invitar() {
  return `<div class="panel"><h2>Invita a todos</h2>${teclas(e.sala)}<p style="margin:10px 0">Manda el enlace por WhatsApp o que escaneen el código.</p>
    <div class="fila"><button class="boton suave" data-a="compartir">${navigator.share ? 'Compartir enlace' : 'Copiar enlace'}</button></div>${qr(enlace(e.sala))}</div>`;
}

function panelBocina() {
  const s = e.spotify;
  const otras = (lista || []).filter(d => d.id !== navegador);
  return `<div style="display:grid;gap:10px;margin-top:12px"><label for="bocina"><strong>Spotify suena en</strong></label><select id="bocina">
    ${s.dispositivo ? '' : '<option value="">Elige dónde</option>'}
    ${otras.map(d => `<option value="${esc(d.id)}" ${s.dispositivo === d.id ? 'selected' : ''}>${esc(d.nombre)}</option>`).join('')}
    ${navegador ? `<option value="${esc(navegador)}" ${s.dispositivo === navegador ? 'selected' : ''}>Este navegador${esIOS ? ' (en iPhone suele fallar)' : ''}</option>` : ''}
    ${s.dispositivo && s.dispositivo !== navegador && !otras.some(d => d.id === s.dispositivo) ? `<option value="${esc(s.dispositivo)}" selected>Bocina elegida</option>` : ''}</select>
    <p class="nota">Abre Spotify en el aparato que va a sonar, pon cualquier canción y toca Buscar bocinas. Lo mejor es otro celular, tableta o bocina con tu cuenta.</p>
    ${avisoSpotify ? `<p class="falla">${esc(avisoSpotify)}</p>` : ''}
    <div class="fila"><button class="boton suave" data-a="dispositivos">Buscar bocinas</button><a class="boton suave" href="spotify:">Abrir Spotify</a></div></div>`;
}

function panelMusica() {
  const s = e.spotify, a = e.ajustes;
  const fuentes = `<div class="seg"><button data-fuente="muestras" class="${e.fuente === 'muestras' ? 'on' : ''}">Muestras gratis</button><button data-fuente="spotify" class="${e.fuente === 'spotify' ? 'on' : ''}">Spotify Premium</button></div>`;
  let h;
  if (e.fuente === 'muestras') h = `<p class="nota" style="margin:10px 0">Pedacitos de 30 segundos de Deezer o iTunes, sin cuenta.</p>${interruptor()}<div class="fila" style="margin-top:10px"><button class="boton suave" data-a="probar">Probar sonido</button></div>`;
  else if (!s.conectado) h = `<p style="margin-top:10px">Se registra una app en tu cuenta Premium. Son unos minutos.</p>
    <ol><li>Entra a <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noopener">developer.spotify.com/dashboard</a> y crea una app. El nombre no importa.</li>
    <li>En <strong>Redirect URI</strong> pega <code>${esc(location.origin)}/callback</code></li><li>Marca <strong>Web API</strong> y <strong>Web Playback SDK</strong>, y guarda.</li><li>Copia el <strong>Client ID</strong> y pégalo aquí.</li></ol>
    <div class="fila"><input type="text" id="cliente" placeholder="Client ID" aria-label="Client ID" value="${esc(guarda.leer('rolo-cliente') || '')}" autocomplete="off" spellcheck="false"><button class="boton" data-a="conectar">Conectar</button></div>`;
  else {
    h = panelBocina() + `<div class="fila" style="margin-top:10px"><button class="boton suave" data-a="probar">Probar sonido</button><button class="boton suave" data-a="desconectar">Desconectar</button></div>`;
  }
  return `<div class="panel"><h2>Música</h2>${fuentes}${h}</div>`;
}

/** Qué canciones salen: se puede cambiar antes de empezar y a media partida. */
function opcionesMusica() {
  const a = e.ajustes;
  return `<span>Mezcla</span>${seg('mezcla', a.mezcla, [['surtida', 'De todo'], ['ingles', 'Más en inglés'], ['espanol', 'Más en español']])}
    <span>Minijuegos</span>${seg('mini', a.mini, [[3, 'Cada 3 rolas'], [5, 'Cada 5'], [8, 'Cada 8'], [0, 'Nunca']])}
    <span>Géneros</span><div class="seg">${Object.entries(GENEROS).map(([k, t]) => `<button data-genero="${k}" class="${a.categorias.includes(k) ? 'on' : ''}" aria-pressed="${a.categorias.includes(k)}">${t}</button>`).join('')}</div>
    <span>Canciones a partir de</span>${seg('desde', a.desde, [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020].map(d => [d, d]))}`;
}

/** Los pasos de baile: el elegido es el que hace tu cara cuando ganas algo. */
const pasos = yo => `<div class="pasos">${LISTA_BAILES.map(k => `<button data-baile="${k}" class="${baileDe(yo) === k ? 'on' : ''}" aria-pressed="${baileDe(yo) === k}">${BAILES[k]}</button>`).join('')}</div>`;
const festejo = yo => `<div class="festejo"><span>Elige tu paso de baile</span>${pasos(yo)}${mono(yo)}</div>`;

function panelReglas() {
  const a = e.ajustes;
  return `<div class="panel"><h2>Reglas</h2><div class="opciones">
    <span>Juegan</span>${seg('modo', a.modo, [['turnos', 'Por turnos, con robos'], ['todos', 'Todos a la vez']])}
    <span>Suena</span>${seg('segundos', a.segundos, [[10, '10 s'], [15, '15 s'], [20, '20 s']])}
    <span>Gana con</span>${seg('meta', a.meta, [[5, '5 cartas'], [7, '7'], [10, '10']])}
    <span>Tiempo para pensar</span>${seg('pensar', a.pensar, [[20, '20 s'], [40, '40 s'], [60, '60 s'], [0, 'Sin límite']])}
    ${e.fuente === 'spotify' ? `<span>Empieza desde</span>${seg('parte', a.parte, [['sorpresa', 'Una parte sorpresa'], ['inicio', 'El principio']])}` : ''}
    ${opcionesMusica()}
    </div><p class="nota" style="margin-top:12px">${e.mazo} canciones en el mazo</p></div>`;
}

function panelControl(activo) {
  const b = (x, t) => `<button class="boton suave" data-a="${x}">${t}</button>`;
  const botones = [
    e.fase === 'listo' && activo && activo.n !== e.yo && b('poner', `Poner la rola por ${esc(activo.nombre)}`),
    e.fase === 'listo' && e.fuente === 'spotify' && !e.error && b('muestras', 'Cambiar a muestras gratis'),
    e.fase === 'listo' && b('minijuego', 'Minijuego ahora'),
    e.fase === 'mini' && !e.mini.fin && b('saltar', 'Saltar el minijuego'),
    e.fase === 'adivina' && b('repetir', 'Repetir gratis') + b('otra', 'Cambiar de rola gratis'),
    activo && ['listo', 'cargando', 'adivina', 'robo'].includes(e.fase) && b('saltar', `Saltar a ${esc(activo.nombre)}`),
    b('compartir', 'Invitar a alguien'), b('terminar', 'Terminar partida'),
  ].filter(Boolean).join('');
  return plegable('control', 'Controles de la partida', `<div class="fila">${botones}</div>${e.fuente === 'spotify' && e.fase !== 'final' ? `<p style="margin:14px 0 6px"><strong>La siguiente rola empieza desde</strong></p>${seg('parte', e.ajustes.parte, [['sorpresa', 'Una parte sorpresa'], ['inicio', 'El principio']])}` : ''}${e.fase === 'listo' && e.fuente === 'spotify' && !e.error ? panelBocina() : ''}
    ${e.fase === 'final' ? '' : `<p style="margin:14px 0 6px"><strong>Qué canciones salen</strong></p><div class="opciones">${opcionesMusica()}</div><p class="nota" style="margin:8px 0 14px">${e.mazo} canciones en el mazo. La que sigue ya está lista: el cambio se nota en la otra.</p>`}
    <ul class="ajustar">${e.jugadores.map(j => `<li class="${j.conectado ? '' : 'ausente'}">${cara(j)}<b>${esc(j.nombre)}</b><span>${plural(j.fichas, 'ficha', 'fichas')}</span><button data-ficha="-1" data-n="${j.n}" aria-label="Quitar ficha a ${esc(j.nombre)}">−</button><button data-ficha="1" data-n="${j.n}" aria-label="Dar ficha a ${esc(j.nombre)}">+</button>${j.n === e.yo ? '' : `<button data-quitar="${j.n}" aria-label="Sacar a ${esc(j.nombre)}">✕</button>`}</li>`).join('')}</ul>`);
}

// ---------- Spotify en el navegador de quien tiene el control ----------
// El iPad se anuncia como Mac; se distingue porque tiene pantalla táctil.
const esIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let lista = null, reproductor = null, navegador = null, avisoSpotify = '', sdkPedido = false;
function prepararSpotify() {
  if (sdkPedido) return;
  sdkPedido = true;
  window.onSpotifyWebPlaybackSDKReady = () => {
    const p = new Spotify.Player({ name: 'Rolómetro', volume: 0.9, getOAuthToken: async cb => { const r = await accion('token'); if (r) cb(r.token); } });
    p.addListener('ready', ({ device_id }) => {
      const antes = guarda.leer('rolo-navegador');
      navegador = device_id;
      guarda.poner('rolo-navegador', device_id);
      avisoSpotify = '';
      if (e.spotify && ((!e.spotify.dispositivo && !esIOS) || (antes && e.spotify.dispositivo === antes))) accion('dispositivo', { cual: device_id });
      else pintar(e);
    });
    p.addListener('not_ready', () => { navegador = null; pintar(e); });
    const mal = t => () => { avisoSpotify = t; pintar(e); };
    p.addListener('initialization_error', mal('Este navegador no puede tocar Spotify. Usa la app de Spotify como bocina.'));
    p.addListener('authentication_error', mal('Spotify no aceptó la sesión. Desconecta y vuelve a conectar.'));
    p.addListener('account_error', mal('Esa cuenta no es Premium. Spotify solo deja tocar canciones con Premium.'));
    p.addListener('autoplay_failed', mal('El navegador bloqueó Spotify. Toca "¿No suena?" o elige otra bocina.'));
    reproductor = p;
    // En iPhone el reproductor solo sirve si se conecta dentro de un toque.
    if (esIOS) document.addEventListener('click', () => p.connect(), { once: true }); else p.connect();
  };
  const s = document.createElement('script');
  s.src = 'https://sdk.scdn.co/spotify-player.js';
  s.onerror = () => { avisoSpotify = 'No se pudo cargar el reproductor de Spotify. Usa la app de Spotify como bocina.'; pintar(e); };
  document.head.append(s);
}
document.addEventListener('click', () => reproductor?.activateElement?.());

// ---------- pintar ----------
function pintar(nuevo) {
  e = nuevo;
  const yo = e.jugadores.find(j => j.n === e.yo);
  if (!yo) return olvidar('Ya no estás en la partida.');
  recordarCara(yo);
  atenderMini();
  atenderDuelo();
  const mando = e.anfitrion === e.yo, jefe = e.jugadores.find(j => j.n === e.anfitrion);
  if (mando && e.fuente === 'spotify' && e.spotify?.conectado) prepararSpotify();
  const clave = `${e.ronda}|${e.fase === 'adivina' ? 'a' : e.fase === 'robo' ? 'r' : 'x'}`;
  if (clave !== claveRonda) {
    if (e.fase === 'adivina') lugar = yo.lugar;
    robo = null;
    claveRonda = clave;
  }
  const activo = e.jugadores.find(j => j.n === e.activo);
  const meToca = activo ? activo === yo : true;
  const nombre = n => e.jugadores.find(j => j.n === n)?.nombre || 'Alguien';
  const caraDe = (n, clase) => { const j = e.jugadores.find(x => x.n === n); return j ? cara(j, clase) : ''; };
  const monoDe = n => { const j = e.jugadores.find(x => x.n === n); return j ? mono(j) : ''; };
  const comprable = yo.fichas >= e.costoCarta && yo.linea.length < e.ajustes.meta - 1;
  // Entre rola y rola: asalto (por fichas, le quitas una carta a quien elijas) y duelo (el premio de una racha).
  const victimas = e.jugadores.filter(j => j !== yo && j.linea.length >= 2), rivales = victimas.filter(j => j.conectado);
  const entre = ['listo', 'revelar'].includes(e.fase) && yo.linea.length < e.ajustes.meta - 1;
  const asaltable = entre && yo.fichas >= e.costoAsalto && victimas.length > 0, retable = entre && yo.reto && rivales.length > 0;
  if ((eligiendo === 'asalto' && !asaltable) || (eligiendo === 'reto' && !retable)) eligiendo = '';
  const lista = (quienes, dicho) => `<div class="panel elige-asalto"><p>${dicho}</p>${quienes.map(j => `<button class="boton suave" data-victima="${j.n}">${cara(j)}${esc(j.nombre)} · ${plural(j.linea.length, 'carta', 'cartas')}</button>`).join('')}<button class="boton suave" data-a="noelijo">Mejor no</button></div>`;
  const asaltar = eligiendo === 'asalto' ? lista(victimas, '<strong>¿A quién asaltas?</strong> Le quitas una carta al azar.')
    : asaltable ? `<button class="boton suave" data-a="asalto">Asaltar a alguien: ${e.costoAsalto} fichas</button>` : '';
  const retar = eligiendo === 'reto' ? lista(rivales, '<strong>¿A quién retas?</strong> Beer pong de 20 segundos. Si ganas, le quitas una carta; si pierdes, esa persona gana una ficha.')
    : retable ? '<button class="boton reto" data-a="reto">🔥 Retar a alguien a un beer pong</button>' : '';
  const comprar = `<div class="tienda">${retar}${comprable ? `<button class="boton suave" data-a="comprar">Cambiar ${e.costoCarta} fichas por una carta</button>` : ''}${asaltar}</div>`;

  let arriba = '', campos = '', medio = '', abajo = '', control = '', pie = '';
  const cabeza = `<div class="cabeza" style="--c:${yo.color}"><div><button class="micara" data-a="cara" aria-label="Cambiar mi cara">${cara(yo)}</button><strong>${esc(yo.nombre)}</strong>${e.fase === 'sala' ? '' : `${fichas(yo.fichas, e.fichasMax)}${llama(yo)}<span>${yo.linea.length} de ${e.ajustes.meta}</span>`}</div></div>`;

  if (e.fase === 'sala') {
    const gente = `<ul class="gente">${e.jugadores.map(j => `<li class="${j.conectado ? '' : 'ausente'}">${cara(j)}${esc(j.nombre)}${mando && j !== yo ? `<button class="quitar" data-quitar="${j.n}" aria-label="Quitar a ${esc(j.nombre)}">✕</button>` : ''}</li>`).join('')}</ul>`;
    const retrato = `<div class="panel"><div class="retrato">${mono(yo)}<div><h2>${yo.foto ? '¡Qué guapura!' : 'Ponte cara'}</h2><p class="nota">${yo.foto ? 'Así te van a ver todos.' : 'Tómate una selfie y se vuelve caricatura.'}</p><button class="boton suave" data-a="cara">${yo.foto ? 'Cambiar mi cara' : 'Hacer mi caricatura'}</button></div></div><p style="margin:16px 0 4px"><strong>Tu baile cuando ganes</strong></p>${pasos(yo)}</div>`;
    if (mando) {
      arriba = invitar();
      medio = `${retrato}<div class="panel"><h2>${plural(e.jugadores.length, 'jugador', 'jugadores')}</h2>${gente}</div>`;
      abajo = panelMusica();
      control = panelReglas();
      const falta = e.fuente === 'muestras' ? !e.bocinas && 'Falta activar el sonido' : !e.spotify.conectado ? 'Falta conectar Spotify' : !e.spotify.dispositivo && 'Falta elegir dónde suena';
      pie = `<div><button class="boton" data-a="empezar" ${falta ? 'disabled' : ''}>${falta || 'Empezar'}</button></div>`;
    } else {
      arriba = `<h1>Ya estás dentro</h1><p style="margin-top:10px">Espera a que ${esc(jefe.nombre)} empiece la partida.</p>`;
      medio = `${retrato}<div style="height:16px"></div>${gente}`;
      abajo = interruptor();
      control = `<div class="fila"><button class="boton suave" data-a="compartir">Invitar a alguien más</button><button class="boton suave" data-a="salir">Salir</button></div>`;
    }

  } else if (e.fase === 'listo' || e.fase === 'cargando') {
    const falla = e.error ? `<p class="falla">${esc(e.error)}</p>${mando && e.fuente === 'spotify' ? `<div class="panel" style="margin-top:10px">${panelBocina()}<div class="fila" style="margin-top:10px"><button class="boton suave" data-a="muestras">Seguir con muestras gratis</button></div></div>` : ''}`
      : e.fase === 'cargando' && mando && e.fuente === 'spotify' && navegador && e.spotify.dispositivo === navegador ? '<button class="boton suave" data-a="destrabar">¿No suena? Toca aquí</button>' : '';
    const invita = (t, p) => `<div class="reloj">${dial()}<div><h1>${t}</h1><p>${p}</p></div></div>${falla && `<div style="margin-top:14px">${falla}</div>`}`;
    if (meToca) {
      arriba = invita(activo ? 'Te toca' : '¿Todos listos?', activo ? `Cuando haya silencio, pon la rola. Suena ${e.ajustes.segundos} segundos.` : `Cualquiera puede poner la rola. Suena ${e.ajustes.segundos} segundos y cada quien la acomoda en su línea.`);
      pie = `<div><button class="boton" data-a="poner" ${e.fase === 'cargando' ? 'disabled' : ''}>${e.fase === 'cargando' ? 'Buscando la rola…' : 'Poner la rola'}</button></div>`;
    } else arriba = invita(`Le toca a ${esc(activo.nombre)}`, 'Oye bien: si falla, le puedes robar la carta.');
    medio = linea(yo.linea);
    abajo = comprar;

  } else if (e.fase === 'adivina') {
    const reloj = t => `<div class="reloj">${dial()}<div><h1>${t}</h1><span data-limite></span></div></div>`;
    if (meToca && !yo.confirmado) {
      arriba = reloj('¿De qué año es?');
      campos = `<div class="campos"><input type="text" id="titulo" data-borrador="titulo" maxlength="120" autocomplete="off" placeholder="Título (opcional)" aria-label="Título">
        <input type="text" id="artista" data-borrador="artista" maxlength="120" autocomplete="off" placeholder="Artista (opcional)" aria-label="Artista">
        <p class="nota">Si le atinas a los dos, ganas una ficha.</p></div>`;
      medio = linea(yo.linea, i => `<li><button class="hueco${lugar === i ? ' puesto' : ''}" data-lugar="${i}" aria-pressed="${lugar === i}">${lugar === i ? 'Va aquí: ' : ''}${textoHueco(yo.linea, i).toLowerCase()}</button></li>`);
      abajo = `<div data-al-callar style="display:grid;gap:10px">${e.repetida ? '' : `<button class="boton suave" data-a="repetir">Oírla otra vez (solo una)</button>`}${activo && yo.fichas ? `<button class="boton suave" data-a="cambiar">Cambiar de rola por 1 ficha</button>` : ''}</div>`;
      pie = `<div><button class="boton" data-a="confirmar" ${lugar === null ? 'disabled' : ''}>${lugar === null ? 'Elige dónde va' : 'Confirmar'}</button></div>`;
    } else if (!activo) {
      const faltan = e.jugadores.filter(j => j.conectado && !j.confirmado);
      arriba = reloj(yo.lugar === null ? 'Entras en la siguiente rola' : 'Listo, ya quedó');
      medio = `<p>${faltan.length ? `Falta ${esc(faltan.map(j => j.nombre).join(', '))}` : 'Ya están todos'}</p>${linea(yo.linea, i => yo.lugar === i ? `<li><button class="hueco puesto" disabled>Tu rola</button></li>` : '')}`;
    } else {
      arriba = reloj(`${esc(activo.nombre)} está pensando`);
      medio = linea(activo.linea, i => activo.lugar === i ? '<li><button class="hueco puesto" disabled>¿Aquí?</button></li>' : '');
      abajo = miLinea(yo);
    }

  } else if (e.fase === 'robo') {
    const puedo = !meToca && !yo.paso;
    const apostaron = i => e.robos.filter(r => r.lugar === i).map(r => esc(nombre(r.n))).join(', ');
    arriba = `<h1>${meToca ? '¿Te la van a robar?' : puedo ? `¿Falló ${esc(activo.nombre)}?` : 'Falta poco'}</h1>
      <p style="margin-top:10px">${puedo ? 'Si crees que va en otro lado, elige dónde. Todos pueden retar, y cada quien que le atine se lleva la carta.' : meToca ? 'Los demás deciden si te retan.' : 'Falta que los demás decidan si retan.'} <strong data-limite></strong></p>`;
    medio = linea(activo.linea, i => {
      if (i === activo.lugar) return `<li><button class="hueco puesto" disabled>${esc(activo.nombre)} dice que aquí</button></li>`;
      const van = apostaron(i);
      if (!puedo) return van ? `<li><button class="hueco robado" disabled>Aquí: ${van}</button></li>` : '';
      return `<li><button class="hueco${robo === i ? ' apuesta' : ''}" data-robo="${i}" aria-pressed="${robo === i}">${robo === i ? 'Apuesto aquí: ' + textoHueco(activo.linea, i).toLowerCase() : textoHueco(activo.linea, i)}${van ? ` (ya: ${van})` : ''}</button></li>`;
    });
    if (puedo) pie = `<div><button class="boton suave" data-a="paso">Paso</button><button class="boton" data-a="robar" ${robo === null ? 'disabled' : ''}>${yo.fichas ? 'Robar por 1 ficha' : 'Robar gratis'}</button></div>`;

  } else if (e.fase === 'revelar') {
    const r = e.resultado, mia = r.jugadas.find(x => x.n === yo.n), gane = r.ganoCarta.find(x => x.n === yo.n);
    const titulo = gane ? (mia.robo ? '¡Se la robaste!' : '¡Le atinaste!') : mia ? 'No era ahí' : r.ganoCarta.length ? `Carta para ${esc(juntar(r.ganoCarta.map(g => nombre(g.n))))}` : 'Nadie se la llevó';
    const rachaMia = mia && !mia.robo && mia.racha >= 2 ? `<p class="racha">🔥 Racha de ${mia.racha}${mia.fichaRacha ? ' · ¡ficha y derecho a un duelo!' : mia.racha % 3 === 2 ? ' · una más y te cae una ficha' : ''}</p>` : '';
    const otros = r.ganoCarta.map(g => monoDe(g.n)).join('') + (mia ? monoTriste(yo, mia.robo) : '');
    arriba = `<h1>${titulo}</h1>${rachaMia}${gane ? festejo(yo) : otros ? `<div class="bailan">${otros}</div>` : ''}`;
    medio = `<div class="carta-grande${r.portada ? ' con-foto' : ''}" ${decada(r)}><div class="cuadro">${dibujo(r)}${r.portada ? `<img src="${esc(r.portada)}" alt="" onerror="this.remove()">` : ''}</div><div class="pie-carta"><span class="anio">${r.anio}</span><b>${esc(r.titulo)}</b>${esc(r.artista)}</div></div>
      <ul class="jugadas">${r.jugadas.map(x => `<li>${caraDe(x.n)}${dichoJugada(x, nombre(x.n))}</li>`).join('')}</ul>`;
    abajo = `${linea(yo.linea, undefined, gane ? gane.pos : -1)}<div style="margin-top:12px">${comprar}</div>`;
    if (meToca || mando || !activo.conectado) pie = `<div><button class="boton" data-a="siguiente">${e.jugadores.some(j => j.linea.length >= e.ajustes.meta) ? 'Ver quién ganó' : 'Siguiente'}</button></div>`;

  } else if (e.fase === 'mini') {
    const m = e.mini, [nombreMini, ayuda] = MINIS[m.cual], du = m.duelo, enDuelo = du && (du.de === yo.n || du.a === yo.n);
    if (m.fin) {
      const [titulo, detalle] = resultadoMini(), gane = m.ganadores.includes(yo.n);
      const mio = !gane ? titulo : du ? (du.de === yo.n ? '¡Ganaste el duelo!' : '¡Te defendiste!') : m.ganadores.length > 1 ? '¡Empataste!' : '¡Ganaste el minijuego!';
      const suya = du && du.carta ? `«${esc(du.carta.titulo)}» (${du.carta.anio})` : '';
      const dicho = du ? (!enDuelo || !m.ganadores.length ? detalle : gane ? (du.de === yo.n ? (suya ? `Le quitaste ${suya} a ${esc(nombre(du.a))}.` : detalle) : 'Conservas tus cartas y ganas una ficha.') : du.a === yo.n && suya ? `Te quitó ${suya}.` : detalle)
        : gane && m.ganadores.length === 1 ? (m.robado ? `Le quitaste una ficha a ${esc(nombre(m.robado))}.` : 'Te llevas una ficha.') : detalle;
      arriba = `<h1>${mio}</h1><p style="margin-top:8px">${dicho}</p>${gane ? festejo(yo) : enDuelo && m.ganadores.length ? `<div class="bailan">${monoTriste(yo)}</div>` : ''}`;
      if (meToca || mando || !activo.conectado || enDuelo) pie = '<div><button class="boton" data-a="siguiente">Seguir con la música</button></div>';
    } else arriba = du ? `<h1>Duelo: ${esc(nombre(du.de))} contra ${esc(nombre(du.a))}</h1><p style="margin-top:8px">Beer pong. ${premioMini(m)}</p>` : `<h1>Minijuego: ${nombreMini}</h1><p style="margin-top:8px">${ayuda} ${premioMini(m)}</p>`;
    // Quien no juega el duelo lo ve en vivo, aquí y en la tele.
    const lado = n => `<div><b>${esc(nombre(n))}</b><canvas data-duelo="${n}" width="360" height="520"></canvas></div>`;
    medio = du && !m.fin && !enDuelo ? `<div class="duelo-vivo">${lado(du.de)}${lado(du.a)}</div>` : tablaMini();

  } else if (e.fase === 'final') {
    const gano = e.ganadores.includes(yo.n);
    arriba = `<div class="ganador"><div class="bailan">${e.ganadores.map(monoDe).join('')}</div><h1>${gano ? '¡Ganaste!' : `${e.ganadores.length > 1 ? 'Ganaron' : 'Ganó'} ${esc(juntar(e.ganadores.map(nombre)))}`}</h1></div><p style="margin-top:16px">Así quedó tu línea del tiempo.${mando ? '' : ` La revancha la arma ${esc(jefe.nombre)}.`}</p>${gano ? `<div class="festejo"><span>Elige tu paso de baile</span>${pasos(yo)}</div>` : ''}`;
    prepararPremios();
    medio = `${listaPremios()}${urlPremios ? `<img class="premio-foto" src="${urlPremios}" alt="Imagen con el ganador y los premios">` : ''}<button class="boton suave" data-a="premios" style="width:100%;margin-bottom:16px">Compartir en WhatsApp o Instagram</button>${linea(yo.linea)}`;
    if (mando) pie = '<div><button class="boton suave" data-a="terminar">Cambiar reglas</button><button class="boton" data-a="empezar">Revancha</button></div>';
  }

  if (e.fase !== 'sala') {
    // Si este celular era la bocina y se recargó, hay que volver a tocar para que suene.
    const urgeSonido = e.fuente === 'muestras' && !e.bocinas;
    control = `<div class="reacciones">${Object.keys(REACCIONES).map(k => `<button data-reac="${k}" aria-label="Reaccionar: ${k}">${REACCIONES[k]}</button>`).join('')}</div>${urgeSonido ? '' : interruptor()}${mando ? panelControl(activo) : jefe.conectado ? '' : `<button class="boton suave" data-a="control">${esc(jefe.nombre)} se desconectó: tomar el control</button>`}`;
    if (urgeSonido) arriba = interruptor() + `<div style="height:16px"></div>${arriba}`;
  } else if (!mando && !jefe.conectado) control += `<button class="boton suave" style="margin-top:10px" data-a="control">${esc(jefe.nombre)} se desconectó: tomar el control</button>`;

  pinta('cabeza', cabeza); pinta('arriba', arriba);
  // La llave con la ronda limpia los campos en cada rola nueva.
  pinta('campos', campos && `${campos}<!--${e.ronda}-->`);
  pinta('medio', medio); pinta('abajo', abajo); pinta('control', control); pinta('pie', pie);
  for (const p of document.querySelectorAll('.pasos')) p.scrollLeft = dondePasos;   // que no se regrese al elegir
  verAsalto();
}

// ---------- toques ----------
let dondePasos = 0, eligiendo = '';
document.addEventListener('scroll', ev => { if (ev.target.classList && ev.target.classList.contains('pasos')) dondePasos = ev.target.scrollLeft; }, true);
const textos = () => ({ titulo: $('#titulo')?.value || '', artista: $('#artista')?.value || '' });
let relojBorrador;
document.addEventListener('input', ev => {
  if (!ev.target.dataset.borrador) return;
  clearTimeout(relojBorrador);
  relojBorrador = setTimeout(() => accion('borrador', textos()), 400);
});

document.addEventListener('click', async ev => {
  const b = ev.target.closest('button');
  if (!b || b.disabled) return;
  const { a, lugar: l, robo: r, campo, valor, genero, fuente, ficha, n, quitar, baile } = b.dataset;
  if (baile) { guarda.poner('rolo-baile', baile); return accion('baile', { cual: baile }); }
  if (b.dataset.reac) return accion('reaccion', { cual: b.dataset.reac });
  if (b.dataset.victima) { const que = eligiendo === 'reto' ? 'retar' : 'asaltar'; eligiendo = ''; return accion(que, { n: +b.dataset.victima }); }
  if (a === 'asalto' || a === 'reto' || a === 'noelijo') { eligiendo = a === 'noelijo' ? '' : a; return pintar(e); }
  if (a === 'premios') return compartirPremios();
  if (campo) return accion('ajustes', { [campo]: valor });
  if (genero) { const c = e.ajustes.categorias; return accion('ajustes', { categorias: c.includes(genero) ? c.filter(x => x !== genero) : [...c, genero] }); }
  if (fuente) return accion('fuente', { fuente });
  if (ficha) return accion('ficha', { n: +n, d: +ficha });
  if (quitar) { if (confirm(`¿Sacar a ${e.jugadores.find(j => j.n === +quitar)?.nombre} del juego?`)) accion('quitar', { n: +quitar }); return; }
  if (a === 'sonido') return cambiarSonido();
  if (a === 'cara') return abrirCara();
  if (a === 'compartir') return compartir();
  if (a === 'muestras') return pasarAMuestras();
  if (a === 'destrabar') { reproductor?.activateElement?.(); reproductor?.resume?.().catch(() => {}); return; }
  if (a === 'terminar' && e.fase !== 'final' && !confirm('¿Terminar la partida y volver a la sala?')) return;
  if (l !== undefined) { lugar = +l; pintar(e); return accion('borrador', { lugar }); }
  if (r !== undefined) { robo = +r; return pintar(e); }
  if (!a) return;
  clearTimeout(relojBorrador);
  b.disabled = true;
  if (a === 'salir') { await accion('salir'); return olvidar(); }
  const datos = { confirmar: () => ({ lugar, ...textos() }), robar: () => ({ lugar: robo }), conectar: () => ({ clientId: $('#cliente').value.trim() }) }[a];
  const ok = await accion(a, datos ? datos() : {});
  if (ok && a === 'conectar') { guarda.poner('rolo-cliente', $('#cliente').value.trim()); location.href = ok.url; return; }
  if (ok && a === 'desconectar') { reproductor?.disconnect(); return location.reload(); }
  if (ok && a === 'dispositivos') { lista = ok.lista; pintar(e); if (!lista.some(x => x.id !== navegador)) aviso('No vi ninguna bocina. Abre la app de Spotify, pon una canción y busca otra vez.'); }
  if (b.isConnected) b.disabled = false;
});

document.addEventListener('change', ev => { if (ev.target.id === 'bocina') accion('dispositivo', { cual: ev.target.value }); });
document.addEventListener('toggle', ev => { const k = ev.target.dataset?.det; if (k) abiertos[k] = ev.target.open; }, true);

async function cambiarSonido() {
  const si = !suenaAqui;
  if (si && !await permitirSonido()) return aviso('El celular no dejó activar el sonido. Inténtalo otra vez.');
  if (!si) callar();
  suenaAqui = si;
  guarda.poner('rolo-suena', si ? '1' : null);
  await accion('sonido', { si });
  pintar(e);
}

/** Spotify falló a media partida: este celular se vuelve la bocina y el juego sigue. */
async function pasarAMuestras() {
  const pudo = await permitirSonido();   // dentro del toque, o el celular no deja sonar
  if (pudo && !suenaAqui) { suenaAqui = true; guarda.poner('rolo-suena', '1'); await accion('sonido', { si: true }); }
  if (await accion('fuente', { fuente: 'muestras' })) aviso(pudo ? 'Listo, ahora suena en este celular.' : 'Listo. Falta encender "Que suene aquí".');
}

async function compartir() {
  const url = enlace(e.sala);
  if (navigator.share) { try { await navigator.share({ title: 'Rolómetro', text: `Entra a la partida ${e.sala}`, url }); } catch {} return; }
  try { await navigator.clipboard.writeText(url); aviso('Enlace copiado.'); } catch { aviso(url); }
}

function escuchar() {
  conectar(() => `/eventos?${new URLSearchParams({ sala, id, p: pantalla, suena: suenaAqui ? 1 : 0 })}`, pintar, {
    tocar: d => tocar(d, r => accion('sonando', r)),
    reaccion: volar,
    tiro: tiroVivo,
    callar: () => { callar(); reproductor?.pause().catch(() => {}); },
    // Se cortó: o falló la red, o la partida ya no existe (entonces `accion` regresa al inicio).
    cerrada: reabrir => mandar('/jugar/estoy', { sala, id }).then(reabrir, err => (err.codigo === 410 ? olvidar(err.message) : reabrir())),
  });
}

if (consulta.get('aviso')) { const t = consulta.get('aviso'); setTimeout(() => aviso(t), 300); history.replaceState(null, '', salaEnlace ? `/?sala=${salaEnlace}` : '/'); }
if (id) escuchar(); else entrada();

// El letrero del asalto se quita al tocarlo.
document.getElementById('asalto').addEventListener('click', ev => { ev.currentTarget.hidden = true; });
