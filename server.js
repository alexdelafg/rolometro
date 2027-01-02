'use strict';
// Rolómetro: servidor. Solo necesita Node.js 18 o superior, sin dependencias.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { randomInt, timingSafeEqual } = require('crypto');
const { Juego } = require('./juego');
const { Spotify, Muestras } = require('./musica');

const PUERTO = Number(process.env.PORT) || 3115;
const PUBLICO = path.join(__dirname, 'public');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain; charset=utf-8' };
const MAX_SALAS = 200;
const REACCIONES = ['risa', 'fuego', 'aplauso', 'jitomate', 'llanto', 'corazon'];
const MAX_PANTALLAS = 40;
const HORAS_SIN_NADIE = 3;
const MAX_FOTO = 60000;   // bytes del dibujo de cada quien

function leerCanciones() {
  const buenas = [];
  fs.readFileSync(path.join(__dirname, 'canciones.txt'), 'utf8').split(/\r?\n/).forEach((r, i) => {
    if (!r.trim() || r.trim().startsWith('#')) return;
    const [anio, titulo, artista, categoria] = r.split('|').map(x => x.trim());
    if (!/^\d{4}$/.test(anio) || !titulo || !artista) { console.warn(`canciones.txt, renglón ${i + 1}: no lo entendí, lo salto.`); return; }
    buenas.push({ anio: +anio, titulo, artista, categoria: categoria || 'pop' });
  });
  return buenas;
}
const CANCIONES = leerCanciones();

// ---------- salas ----------
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';   // sin I ni O, que se confunden
const salas = new Map();
const mandar = (res, tipo, datos) => res.write(`event: ${tipo}\ndata: ${JSON.stringify(datos)}\n\n`);

class Sala {
  constructor(codigo) {
    this.codigo = codigo;
    this.pantallas = new Set();   // { res, jugador | null, p, suena }
    this.vacia = Date.now();
    this.fuente = 'muestras';
    this.spotify = new Spotify();
    this.muestras = new Muestras((tipo, datos) => {
      const bocinas = [...this.pantallas].filter(x => x.suena);
      for (const b of bocinas) mandar(b.res, tipo, datos);
      return bocinas.length;
    });
    this.spotify.alCallar = () => { for (const x of this.pantallas) if (this.esAnfitrion(x.jugador)) mandar(x.res, 'callar', {}); };
    const actual = () => (this.fuente === 'spotify' ? this.spotify : this.muestras);
    this.juego = new Juego(CANCIONES, {
      preparar: c => actual().preparar(c),
      tocar: (p, ms, parte) => actual().tocar(p, ms, parte),
      callar: () => actual().callar(),
    }, () => this.avisar());
  }

  esAnfitrion(j) { return !!j && j.n === this.juego.anfitrion; }

  avisar() {
    if (this.pendiente) return;
    this.pendiente = true;
    setImmediate(() => { this.pendiente = false; for (const p of this.pantallas) mandar(p.res, 'estado', this.vista(p)); });
  }

  vista(p) {
    const v = { ...this.juego.vista(p.jugador), sala: this.codigo, fuente: this.fuente, suenaAqui: p.suena, bocinas: [...this.pantallas].filter(x => x.suena).length };
    if (this.esAnfitrion(p.jugador)) v.spotify = { conectado: this.spotify.conectado, dispositivo: this.spotify.dispositivo };
    return v;
  }

  cerrar() {
    this.juego.sonido.callar();
    this.juego.reiniciar();
    for (const p of this.pantallas) p.res.end();
    salas.delete(this.codigo);
  }
}

function crearSala() {
  if (salas.size >= MAX_SALAS) throw new Error('Hay demasiadas partidas abiertas. Inténtalo más tarde.');
  let c;
  do { c = Array.from({ length: 4 }, () => LETRAS[randomInt(LETRAS.length)]).join(''); } while (salas.has(c));
  const s = new Sala(c);
  salas.set(c, s);
  return s;
}
const buscarSala = c => salas.get(String(c || '').trim().toUpperCase());

setInterval(() => { for (const s of salas.values()) for (const p of s.pantallas) p.res.write(': aquí sigo\n\n'); }, 15000).unref();
setInterval(() => { for (const s of salas.values()) if (!s.pantallas.size && Date.now() - s.vacia > HORAS_SIN_NADIE * 3600e3) s.cerrar(); }, 600e3).unref();

function abrirEventos(req, res, sala, jugador, q) {
  if (sala.pantallas.size >= MAX_PANTALLAS) { res.writeHead(503); return res.end(); }
  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no', connection: 'keep-alive' });
  const p = { res, jugador, p: String(q.get('p') || '').slice(0, 40), suena: q.get('suena') === '1' };
  // Si es la misma pantalla que se reconecta, la conexión vieja se descarta.
  for (const x of sala.pantallas) if (p.p && x.p === p.p) { sala.pantallas.delete(x); x.res.end(); }
  sala.pantallas.add(p);
  if (jugador) sala.juego.conexion(jugador, true);
  sala.avisar();
  mandar(res, 'estado', sala.vista(p));
  req.on('close', () => {
    if (!sala.pantallas.delete(p)) return;
    sala.vacia = Date.now();
    sala.avisar();
    if (!jugador) return;
    // Un celular que se bloquea o recarga vuelve enseguida: se da un respiro antes de marcarlo ausente.
    setTimeout(() => {
      if (sala.juego.buscar(jugador.id) && ![...sala.pantallas].some(x => x.jugador === jugador)) sala.juego.conexion(jugador, false);
    }, 8000).unref();
  });
}

// ---------- acciones: (sala, jugador, datos, req, res) ----------
const deJugador = {
  poner: (s, j) => { const g = s.juego; if (!g.activo || g.activo === j || s.esAnfitrion(j)) return g.poner(); },
  repetir: (s, j) => { const g = s.juego; if (s.esAnfitrion(j)) return g.repetir(true); if (!g.activo || g.activo === j) return g.repetir(); },
  cambiar: (s, j) => s.juego.cambiar(j),
  borrador: (s, j, d) => s.juego.borrador(j, d),
  confirmar: (s, j, d) => s.juego.confirmar(j, d),
  robar: (s, j, d) => s.juego.robar(j, d.lugar),
  paso: (s, j) => s.juego.paso(j),
  comprar: (s, j) => s.juego.comprar(j),
  asaltar: (s, j, d) => s.juego.asaltar(j, Number(d.n)),
  retar: (s, j, d) => s.juego.retar(j, Number(d.n)),
  tiro: (s, j, d) => { const t = s.juego.tirar(j, Number(d.k)); if (t) for (const x of s.pantallas) mandar(x.res, 'tiro', t); },
  // Reacciones: no cambian nada del juego, solo vuelan en todas las pantallas.
  reaccion: (s, j, d) => {
    const cual = REACCIONES.indexOf(String(d.cual)), ahora = Date.now();
    if (cual < 0 || ahora - (j.ultimaReaccion || 0) < 200) return;
    j.ultimaReaccion = ahora;
    for (const x of s.pantallas) mandar(x.res, 'reaccion', { n: j.n, cual: REACCIONES[cual] });
  },
  siguiente: (s, j) => { const g = s.juego, d = g.fase === 'mini' && g.mini.duelo; if (!g.activo || g.activo === j || s.esAnfitrion(j) || !g.activo.conectado || (d && (d.de === j.n || d.a === j.n))) g.siguiente(); },
  salir: (s, j) => s.juego.quitar(j.n),
  control: (s, j) => s.juego.tomarControl(j),
  foto: (s, j, d) => {
    if (d.foto === null) return s.juego.retratar(j, null);
    const [, base64] = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(String(d.foto)) || [];
    const datos = Buffer.from(base64 || '', 'base64');
    if (datos.length < 100 || datos.length > MAX_FOTO || datos.readUInt16BE(0) !== 0xFFD8) throw new Error('No pude guardar esa foto. Intenta con otra.');
    s.juego.retratar(j, datos);
  },
  baile: (s, j, d) => s.juego.bailar(j, d.cual),
  puntos: (s, j, d) => s.juego.puntuar(j, d.p, d.fin),
  estoy: () => {},
};

const deAnfitrion = {
  ajustes: (s, j, d) => s.juego.configurar(d),
  empezar: s => {
    if (s.fuente === 'spotify' && !s.spotify.dispositivo) throw new Error('Falta conectar Spotify o elegir dónde suena.');
    if (s.fuente === 'muestras' && ![...s.pantallas].some(p => p.suena)) throw new Error('Activa "Que suene aquí" en algún celular.');
    s.juego.empezar();
  },
  otra: s => s.juego.cambiar(null),
  minijuego: s => s.juego.empezarMini(true),
  saltar: s => s.juego.saltar(),
  terminar: s => s.juego.terminar(),
  ficha: (s, j, d) => s.juego.darFicha(d.n, d.d),
  quitar: (s, j, d) => s.juego.quitar(d.n),
  fuente: (s, j, d) => {
    // También entre rola y rola: si Spotify falla, la partida sigue con muestras.
    if (!['sala', 'listo'].includes(s.juego.fase)) throw new Error('La música se cambia entre rola y rola.');
    if (!['spotify', 'muestras'].includes(d.fuente)) return;
    s.juego.sonido.callar();
    s.fuente = d.fuente;
    Object.assign(s.juego, { siguientePista: null, error: null });
    s.avisar();
  },
  conectar: (s, j, d, req, res) => {
    const url = s.spotify.urlEntrar(String(d.clientId || '').trim(), `${origen(req)}/callback`);
    // La cookie asegura que quien vuelve de Spotify es el mismo navegador que salió.
    res.setHeader('set-cookie', `rolo_spotify=${s.codigo}.${s.spotify.estado}; Path=/callback; HttpOnly; SameSite=Lax; Max-Age=900${origen(req).startsWith('https') ? '; Secure' : ''}`);
    return { url };
  },
  desconectar: s => { s.spotify.callar(); s.spotify.salir(); s.avisar(); },
  token: async s => ({ token: await s.spotify.token() }),
  dispositivos: async s => ({ lista: await s.spotify.dispositivos() }),
  dispositivo: (s, j, d) => { s.spotify.dispositivo = d.cual ? String(d.cual).slice(0, 200) : null; s.avisar(); },
  probar: async s => {
    if (s.juego.fase !== 'sala') return;
    const c = CANCIONES[randomInt(CANCIONES.length)];
    const p = await s.juego.sonido.preparar(c);
    if (!p) throw new Error('No encontré la canción de prueba. Dale otra vez.');
    await s.juego.sonido.tocar(p, 5000, 'inicio');
  },
};

// Acciones de una pantalla, sea celular o tele.
const dePantalla = {
  sonido: (s, d) => { for (const p of s.pantallas) if (p.p && p.p === d.p) p.suena = !!d.si; s.avisar(); },
  sonando: (s, d) => { if ([...s.pantallas].some(p => p.p && p.p === d.p && p.suena)) s.muestras.reporte({ id: d.toque, error: d.error }); },
};

// ---------- HTTP ----------
function origen(req) {
  if (process.env.RENDER_EXTERNAL_URL) return process.env.RENDER_EXTERNAL_URL.replace(/\/$/, '');
  const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0] === 'https' ? 'https' : 'http';
  return `${proto}://${req.headers.host}`;
}

function leerJson(req, tope = 10000) {
  return new Promise((bien, mal) => {
    let t = '';
    req.setEncoding('utf8');
    req.on('data', c => { t += c; if (t.length > tope) { mal(new Error('Demasiado largo.')); req.destroy(); } });
    req.on('end', () => { try { const d = JSON.parse(t || '{}'); bien(d && typeof d === 'object' ? d : {}); } catch { mal(new Error('Mensaje inválido.')); } });
    req.on('error', mal);
  });
}

const responder = (res, codigo, d) => { res.writeHead(codigo, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(d ?? {})); };
const redirigir = (res, a) => { res.writeHead(302, { location: a, 'cache-control': 'no-store' }); res.end(); };

async function accion(req, res, nombre) {
  if (!String(req.headers['content-type']).startsWith('application/json')) return responder(res, 415, { error: 'Mensaje inválido.' });
  const d = await leerJson(req, nombre === 'foto' ? MAX_FOTO * 2 : undefined);
  if (nombre === 'crear') {
    const s = crearSala();
    try { return responder(res, 200, { sala: s.codigo, id: s.juego.entrar(d.nombre).id }); } catch (e) { s.cerrar(); throw e; }
  }
  const s = buscarSala(d.sala);
  if (!s) return responder(res, 410, { error: 'Esa partida no existe o ya se cerró. Revisa el código.' });
  if (nombre === 'entrar') return responder(res, 200, { sala: s.codigo, id: s.juego.entrar(d.nombre).id });
  if (Object.hasOwn(dePantalla, nombre)) { dePantalla[nombre](s, d); return responder(res, 200); }
  if (nombre === 'estoy' && !d.id) return responder(res, 200);
  const j = s.juego.buscar(d.id);
  if (!j) return responder(res, 410, { error: 'Ya no estás en la partida.' });
  if (Object.hasOwn(deJugador, nombre)) return responder(res, 200, await deJugador[nombre](s, j, d));
  if (!Object.hasOwn(deAnfitrion, nombre)) return responder(res, 404, { error: 'No existe.' });
  if (!s.esAnfitrion(j)) return responder(res, 403, { error: 'Eso lo hace quien tiene el control.' });
  return responder(res, 200, await deAnfitrion[nombre](s, j, d, req, res));
}

async function volverDeSpotify(req, res, q) {
  const [, codigo, estado] = /(?:^|;\s*)rolo_spotify=([A-Z]{4})\.([0-9a-f]{24})(?:;|$)/.exec(req.headers.cookie || '') || [];
  const s = buscarSala(codigo);
  let aviso = '';
  try {
    if (!s) throw new Error('La partida ya se cerró. Crea otra y vuelve a conectar Spotify.');
    const llego = Buffer.from(String(q.get('state') || ''));
    if (llego.length !== estado.length || !timingSafeEqual(llego, Buffer.from(estado))) throw new Error('La conexión caducó. Inténtalo otra vez.');
    if (q.get('error')) throw new Error('No se dio permiso en Spotify.');
    await s.spotify.recibirCodigo(q.get('code'), estado);
    s.fuente = 'spotify';
    s.avisar();
  } catch (e) { aviso = `${s ? '&' : '?'}aviso=${encodeURIComponent(e.message)}`; }
  redirigir(res, `/${s ? `?sala=${s.codigo}` : ''}${aviso}`);
}

async function atender(req, res) {
  const url = new URL(req.url, 'http://x');
  const ruta = url.pathname;
  if (req.method === 'POST') {
    const m = /^\/jugar\/([a-z]+)$/.exec(ruta);
    return m ? accion(req, res, m[1]) : responder(res, 404, { error: 'No existe.' });
  }
  // `jugando` deja ver si hay una partida abierta antes de publicar una versión nueva.
  if (ruta === '/prueba') return prueba(res, url.searchParams.get('n'));
  if (ruta === '/salud') return responder(res, 200, { bien: true, jugando: [...salas.values()].reduce((n, s) => n + s.pantallas.size, 0) });
  if (ruta === '/eventos') {
    const s = buscarSala(url.searchParams.get('sala'));
    const id = url.searchParams.get('id');
    const j = s && id ? s.juego.buscar(id) : null;
    if (!s || (id && !j)) { res.writeHead(204); return res.end(); }   // 204: el navegador deja de reintentar
    return abrirEventos(req, res, s, j, url.searchParams);
  }
  if (ruta === '/cara') {
    const s = buscarSala(url.searchParams.get('sala')), datos = s && s.juego.retrato(url.searchParams.get('v'));
    if (!datos) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': 'image/jpeg', 'content-length': datos.length, 'x-content-type-options': 'nosniff', 'cache-control': 'private, max-age=86400' });
    return res.end(datos);
  }
  if (ruta === '/callback') return volverDeSpotify(req, res, url.searchParams);

  const archivo = ruta === '/' ? 'jugador.html' : ruta === '/tele' ? 'tele.html' : ruta === '/hola' ? 'hola.html' : decodeURIComponent(ruta).slice(1);
  const completo = path.join(PUBLICO, archivo);
  if (!completo.startsWith(PUBLICO + path.sep) || !fs.existsSync(completo) || !fs.statSync(completo).isFile()) { res.writeHead(404); return res.end('No existe'); }
  res.writeHead(200, {
    'content-type': TIPOS[path.extname(completo)] || 'application/octet-stream', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY',
    'cache-control': completo.endsWith('.woff2') ? 'public, max-age=604800' : 'no-cache',
  });
  fs.createReadStream(completo).pipe(res);
}

// La página de invitación deja oír una rola de muestra. La dirección de la muestra caduca en minutos,
// así que se busca fresca (a lo mucho una vez por minuto y medio por canción) y se manda para allá.
const DEMO = ['Billie Jean', 'Hey Jude', 'Despacito', 'Rayando el sol'].map(t => CANCIONES.find(c => c.titulo === t));
const demoMuestras = new Muestras(() => 0), demoVistas = new Map();
async function prueba(res, n) {
  const c = DEMO[Number(n)];
  let v = c && demoVistas.get(c);
  if (c && (!v || Date.now() - v.t > 90000)) {
    v = { t: Date.now(), url: demoMuestras.preparar(c).then(p => p && /^https:\/\//.test(p.url) ? p.url : null, () => null) };
    demoVistas.set(c, v);
  }
  const destino = v && await v.url;
  if (!destino) { res.writeHead(404, { 'cache-control': 'no-store' }); return res.end(); }
  res.writeHead(302, { location: destino, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
  res.end();
}

const servidor = http.createServer((req, res) => {
  atender(req, res).catch(e => { if (!res.headersSent) responder(res, 400, { error: e.message }); else res.end(); });
});
servidor.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `El puerto ${PUERTO} ya está ocupado.` : e); process.exit(1); });
// Que un tropiezo de red no tumbe la fiesta.
process.on('uncaughtException', e => console.error('Error:', e));
process.on('unhandledRejection', e => console.error('Error:', e));
servidor.listen(PUERTO, '0.0.0.0', () => console.log(`Rolómetro al aire en http://127.0.0.1:${PUERTO} (${CANCIONES.length} canciones)`));
