'use strict';
// De dónde sale el sonido: Spotify (Premium) o muestras de 30 s de Deezer o iTunes (sin cuenta).
const { randomBytes, createHash } = require('crypto');
const { norm, similitud, artistaParecido, sinParentesis } = require('./texto');

const URLS = {
  cuentas: process.env.ROLO_CUENTAS || 'https://accounts.spotify.com',
  api: process.env.ROLO_API || 'https://api.spotify.com/v1',
  deezer: process.env.ROLO_DEEZER || 'https://api.deezer.com',
  itunes: process.env.ROLO_ITUNES || 'https://itunes.apple.com/search',
};
const PERMISOS = 'streaming user-read-email user-read-private user-read-playback-state user-modify-playback-state';
const esperar = ms => new Promise(r => setTimeout(r, ms));

async function pedir(url, opciones = {}) {
  try { return await fetch(url, { ...opciones, signal: AbortSignal.timeout(10000) }); }
  catch { throw new Error('No hay respuesta de internet. Revisa la conexión de la compu.'); }
}

const VERSION_RARA = /\b(live|en vivo|en directo|karaoke|tribute|tributo|cover|instrumental|remix|mix|sped up|slowed|acoustic|acustic[oa]|version|unplugged|sinfonic[oa]|demo|8d|originally|lullaby|popurri|medley)\b/;

/** Elige el mejor resultado de búsqueda; null si ninguno es claramente la canción. */
function elegir(cancion, opciones) {
  const limpio = s => norm(sinParentesis(s));
  const quiere = [norm(cancion.titulo), limpio(cancion.titulo)].filter(Boolean);
  let mejor = null;
  opciones.forEach((o, i) => {
    const tiene = [norm(o.titulo), limpio(o.titulo)].filter(Boolean);
    const t = Math.max(...quiere.flatMap(a => tiene.map(b => similitud(a, b))));
    if (t < 0.72 || !o.artistas.some(a => artistaParecido(a, cancion.artista))) return;
    const crudo = `${o.titulo} ${o.album || ''}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const rara = VERSION_RARA.test(crudo) && !VERSION_RARA.test(norm(cancion.titulo));
    const puntos = t - (rara ? 0.5 : 0) - i * 0.01;
    if (!mejor || puntos > mejor.puntos) mejor = { ...o, puntos };
  });
  return mejor;
}

class Spotify {
  // La sesión vive solo en memoria: se borra cuando se cierra la sala.
  constructor() {
    this.datos = {};
    this.acceso = null;
    this.dispositivo = null;
    this.verificador = null;
  }

  get clientId() { return this.datos.clientId || ''; }
  get conectado() { return !!this.datos.refresh; }

  urlEntrar(clientId, redireccion) {
    this.redireccion = redireccion;
    if (!/^[0-9a-zA-Z]{16,64}$/.test(clientId || '')) throw new Error('Ese Client ID no se ve bien. Cópialo completo del panel de Spotify.');
    if (clientId !== this.datos.clientId) this.datos = { clientId };
    this.verificador = randomBytes(48).toString('base64url');
    this.estado = randomBytes(12).toString('hex');
    const q = new URLSearchParams({
      client_id: clientId, response_type: 'code', redirect_uri: this.redireccion, scope: PERMISOS, state: this.estado,
      code_challenge_method: 'S256', code_challenge: createHash('sha256').update(this.verificador).digest('base64url'),
    });
    return `${URLS.cuentas}/authorize?${q}`;
  }

  async canje(campos) {
    const r = await pedir(`${URLS.cuentas}/api/token`, {
      method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: this.datos.clientId, ...campos }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      if (d.error === 'invalid_grant') { delete this.datos.refresh; }
      throw new Error(`Spotify rechazó la sesión (${d.error_description || d.error || r.status}). Vuelve a conectar.`);
    }
    this.acceso = { token: d.access_token, vence: Date.now() + (d.expires_in - 120) * 1000 };
    if (d.refresh_token) { this.datos.refresh = d.refresh_token; }
  }

  async recibirCodigo(codigo, estado) {
    if (!this.verificador || estado !== this.estado) throw new Error('La conexión caducó. Inténtalo otra vez.');
    const code_verifier = this.verificador;
    this.verificador = null;
    await this.canje({ grant_type: 'authorization_code', code: codigo, redirect_uri: this.redireccion, code_verifier });
  }

  async token() {
    if (!this.conectado) throw new Error('Falta conectar Spotify.');
    if (!this.acceso || this.acceso.vence < Date.now()) {
      // Una sola renovación a la vez: el refresh token puede cambiar en cada uso.
      this.renovando ??= this.canje({ grant_type: 'refresh_token', refresh_token: this.datos.refresh }).finally(() => { this.renovando = null; });
      await this.renovando;
    }
    return this.acceso.token;
  }

  salir() { this.datos = { clientId: this.clientId }; this.acceso = null; this.dispositivo = null; }

  async api(metodo, ruta, cuerpo) {
    for (let i = 0; ; i++) {
      const r = await pedir(URLS.api + ruta, {
        method: metodo,
        headers: { authorization: `Bearer ${await this.token()}`, ...(cuerpo ? { 'content-type': 'application/json' } : {}) },
        body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      });
      if (r.ok) { const t = await r.text(); try { return t ? JSON.parse(t) : null; } catch { return null; } }
      if (r.status === 401 && i === 0) { this.acceso = null; continue; }
      const espera = Number(r.headers.get('retry-after')) || 1;
      if ((r.status === 429 && espera <= 5 || r.status >= 500) && i < 2) { await esperar(espera * 1000); continue; }
      const d = await r.json().catch(() => ({}));
      const razon = d.error?.reason || d.error?.message || r.status;
      if (r.status === 429) throw new Error(`Spotify pidió una pausa de ${espera} s por demasiadas consultas.`);
      if (razon === 'PREMIUM_REQUIRED') throw new Error('Spotify solo deja hacer esto con una cuenta Premium.');
      if (r.status === 404 && ruta.startsWith('/me/player')) throw Object.assign(new Error('No encuentro la bocina elegida. Búscala y elígela otra vez.'), { status: 404 });
      const e = new Error(`Spotify respondió: ${razon}`);
      e.status = r.status;
      throw e;
    }
  }

  async dispositivos() {
    const d = await this.api('GET', '/me/player/devices');
    return (d?.devices || []).filter(x => x.id && !x.is_restricted).map(x => ({ id: x.id, nombre: x.name, tipo: x.type }));
  }

  async preparar(c) {
    const artista = c.artista.split(',')[0].trim();
    const titulo = sinParentesis(c.titulo).replace(/["“”]/g, '').trim() || c.titulo;
    for (const q of [`track:"${titulo}" artist:"${artista}"`, `${titulo} ${artista}`]) {
      const d = await this.api('GET', `/search?${new URLSearchParams({ q, type: 'track', limit: '10' })}`);
      const m = elegir(c, (d?.tracks?.items || []).filter(t => t && t.is_playable !== false).map(t => ({
        titulo: t.name, album: t.album?.name, artistas: t.artists.map(a => a.name), uri: t.uri, duracion: t.duration_ms,
        portada: t.album?.images?.[0]?.url,
      })));
      if (m) return m;
    }
    return null;
  }

  async tocar(p, ms, parte) {
    if (!this.dispositivo) throw new Error('Falta elegir dónde va a sonar.');
    p.inicio ??= parte === 'sorpresa' ? Math.floor(p.duracion * (0.2 + Math.random() * 0.4)) : 0;
    const turno = this.turno = (this.turno || 0) + 1;
    clearTimeout(this.corte);
    await this.pausa;   // que una pausa anterior no llegue después del play
    this.sonando = true;
    const aqui = this.dispositivo;
    const lanzar = () => this.api('PUT', `/me/player/play?device_id=${encodeURIComponent(aqui)}`, { uris: [p.uri], position_ms: p.inicio });
    // Una bocina en pausa se "duerme": pasarle la reproducción suele despertarla.
    const despertar = async () => { await this.api('PUT', '/me/player', { device_ids: [aqui], play: false }).catch(() => {}); await esperar(700); };
    const dormida = 'Spotify no empezó a sonar ahí. Abre la app de Spotify en esa bocina, deja sonando cualquier canción y vuelve a intentarlo, o elige otra.';
    try { await lanzar(); } catch (e) {
      if (e.status !== 404) throw e;
      await despertar();
      if (turno !== this.turno) return ms;
      await lanzar().catch(x => { throw x.status === 404 ? new Error(dormida) : x; });
    }
    // Los 15 segundos cuentan desde que de verdad suena, no desde que se pidió. No todas las bocinas reportan
    // bien: unas ignoran dónde empezar, otras no avanzan el contador o dan otra versión de la misma rola.
    const termina = resta => { this.corte = setTimeout(() => this.callar(), resta); return resta; };
    let desde = 0, antes = null, corregida = false;
    const vistos = [];
    for (let i = 0; i < 24; i++) {
      await esperar(350);
      if (turno !== this.turno) return ms;
      const e = await this.api('GET', '/me/player');
      if (turno !== this.turno) return ms;
      const esEsta = !!e?.item && (e.item.uri === p.uri || e.item.linked_from?.uri === p.uri || norm(e.item.name) === norm(p.titulo));
      const va = e?.progress_ms ?? 0;
      vistos.push(e ? `${e.is_playing ? 'suena' : 'callada'} ${va} ${esEsta ? 'esta' : 'otra'} ${e.device?.type || ''}` : 'nada');
      if (e?.is_playing) {
        if (esEsta && va > p.inicio) return termina(Math.max(ms / 2, ms - (va - p.inicio)));
        desde ||= Date.now();
        if (esEsta && !corregida && antes !== null && va > antes && va < p.inicio - 1500) {
          // Empezó desde el principio: se le pide brincar a la parte que toca.
          corregida = true;
          await this.api('PUT', `/me/player/seek?position_ms=${p.inicio}&device_id=${encodeURIComponent(aqui)}`).catch(() => {});
          desde = Date.now();
          antes = null;
          continue;
        }
        antes = esEsta ? va : null;
        const lleva = Date.now() - desde;
        if (lleva > (esEsta ? 1600 : 3000)) return termina(Math.max(ms / 2, ms - lleva));
      } else {
        desde = 0;
        if (i === 8) {   // aceptó la orden pero sigue en silencio: un segundo intento
          await despertar();
          if (turno !== this.turno) return ms;
          await lanzar().catch(x => { throw x.status === 404 ? new Error(dormida) : x; });
        }
      }
    }
    console.log(`Spotify no confirmó que suena. Inicio pedido: ${p.inicio}. Últimos reportes: ${vistos.slice(-4).join(' | ')}`);
    this.callar();
    throw new Error(dormida);
  }

  callar() {
    this.turno = (this.turno || 0) + 1;
    clearTimeout(this.corte);
    this.corte = null;
    this.alCallar?.();
    if (this.sonando && this.conectado && this.dispositivo) {
      this.sonando = false;
      this.pausa = this.api('PUT', `/me/player/pause?device_id=${encodeURIComponent(this.dispositivo)}`).catch(() => {}); // 403 = ya estaba en pausa
    }
  }
}

class Muestras {
  // enviar(tipo, datos) lo manda a todos los celulares que están de bocina y devuelve cuántos son.
  constructor(enviar) { this.enviar = enviar; this.espera = null; this.sig = 1; }

  async preparar(c) {
    const artista = c.artista.split(',')[0].trim();
    const term = `${sinParentesis(c.titulo).trim() || c.titulo} ${artista}`;
    let fallas = 0, error;
    // Primero Deezer; si no responde o no la tiene, iTunes.
    for (const buscar of [this.enDeezer, this.enItunes]) {
      try {
        const p = elegir(c, await buscar.call(this, term));
        if (p) return p;
      } catch (e) { fallas++; error = e; }
    }
    if (fallas === 2) throw error;
    return null;
  }

  async json(url) {
    const r = await pedir(url);
    const d = await r.json().catch(() => null);
    if (!r.ok || !d || d.error) throw new Error('El servicio de muestras no respondió. Espera un minuto e inténtalo otra vez.');
    return d;
  }

  async enDeezer(term) {
    const d = await this.json(`${URLS.deezer}/search?${new URLSearchParams({ q: term, limit: '15' })}`);
    return (d.data || []).filter(t => t.preview).map(t => ({
      titulo: t.title, album: t.album?.title, artistas: [t.artist?.name || ''], url: t.preview, deezer: t.id, buscada: Date.now(),
      portada: t.album?.cover_big || t.album?.cover_medium || null,
    }));
  }

  async enItunes(term) {
    const d = await this.json(`${URLS.itunes}?${new URLSearchParams({ term, media: 'music', entity: 'song', country: 'MX', limit: '15' })}`);
    return (d.results || []).filter(t => t.previewUrl).map(t => ({
      titulo: t.trackName || '', album: t.collectionName, artistas: [t.artistName || ''], url: t.previewUrl,
      portada: (t.artworkUrl100 || '').replace('100x100', '400x400') || null,
    }));
  }

  async tocar(p, ms, parte) {
    const turno = this.turno = (this.turno || 0) + 1;
    // Los enlaces de Deezer caducan en minutos: si ya tiene rato, se pide otro.
    if (p.deezer && Date.now() - p.buscada > 120000) {
      const t = await this.json(`${URLS.deezer}/track/${p.deezer}`);
      if (t.preview) Object.assign(p, { url: t.preview, buscada: Date.now() });
      if (turno !== this.turno) throw new Error('Cancelado');
    }
    // La muestra dura 30 s y ya viene de media canción; "sorpresa" solo cambia el arranque.
    p.inicio ??= parte === 'sorpresa' ? Math.random() * Math.max(0, 29000 - ms) : 0;
    const id = this.sig++;
    this.espera?.mal(new Error('Cancelado'));
    return new Promise((bien, mal) => {
      const reloj = setTimeout(() => { this.espera.faltan = 1; this.reporte({ id, error: 'La rola no sonó. Revisa el internet del celular que está de bocina.' }); }, 9000);
      this.espera = { id, ms, reloj, bien, mal };
      this.espera.faltan = this.enviar('tocar', { id, url: p.url, inicio: p.inicio / 1000, ms });
      if (!this.espera.faltan) { this.espera.faltan = 1; this.reporte({ id, error: 'Ningún celular está de bocina. Activa "Que suene aquí" en uno.' }); }
    });
  }

  reporte({ id, error }) {
    const e = this.espera;
    if (!e || e.id !== id) return;
    if (error && --e.faltan > 0) return;   // todavía puede sonar en otro celular
    clearTimeout(e.reloj);
    this.espera = null;
    if (error) e.mal(new Error(String(error).slice(0, 200))); else e.bien(e.ms);
  }

  callar() {
    this.turno = (this.turno || 0) + 1;
    if (this.espera) { clearTimeout(this.espera.reloj); this.espera.mal(new Error('Cancelado')); this.espera = null; }
    this.enviar('callar', {});
  }
}

module.exports = { Spotify, Muestras, elegir };
