'use strict';
// node pruebas/reglas.js
const assert = require('assert');
const { Juego, lugarCorrecto } = require('../juego');
const { tituloParecido, artistaParecido } = require('../texto');
const { elegir } = require('../musica');

const L = [{ anio: 1980 }, { anio: 1990 }, { anio: 1990 }, { anio: 2000 }];
assert(lugarCorrecto(L, 0, 1970)); assert(lugarCorrecto(L, 1, 1985)); assert(lugarCorrecto(L, 2, 1990));
assert(lugarCorrecto(L, 1, 1990)); assert(lugarCorrecto(L, 3, 1990)); assert(!lugarCorrecto(L, 4, 1990));
assert(lugarCorrecto(L, 4, 2000)); assert(!lugarCorrecto(L, 5, 2001)); assert(!lugarCorrecto(L, undefined, 1990));

const si = (f, ...x) => assert(f(...x), 'debía aceptar ' + x), no = (f, ...x) => assert(!f(...x), 'debía rechazar ' + x);
si(tituloParecido, 'musica lijera', 'De música ligera'); si(tituloParecido, 'satisfaction', "(I Can't Get No) Satisfaction");
si(tituloParecido, 'ingrata', 'La ingrata'); si(tituloParecido, 'volver volver', 'Volver, volver'); si(tituloParecido, 'loco', 'Loco (tu forma de ser)');
no(tituloParecido, '', 'Libre'); no(tituloParecido, 'amor', 'Amor eterno'); no(tituloParecido, 'la', 'La flaca'); no(tituloParecido, 'eres', 'Eres para mí');
si(artistaParecido, 'cafe tacuba', 'Café Tacvba'); si(artistaParecido, 'los cadillacs', 'Los Fabulosos Cadillacs'); si(artistaParecido, 'shakira', 'Carlos Vives, Shakira');
si(artistaParecido, 'beatles', 'The Beatles'); si(artistaParecido, 'hash', 'Ha*Ash'); si(artistaParecido, 'bad bunny', 'Grupo Frontera, Bad Bunny');
no(artistaParecido, 'juan', 'Juan Gabriel'); no(artistaParecido, 'los', 'Los Bukis'); no(artistaParecido, '', 'Maná'); no(artistaParecido, 'grupo', 'Grupo Niche');

const op = (titulo, artista, album = '') => ({ titulo, artistas: [artista], album });
const c = { titulo: 'De música ligera', artista: 'Soda Stereo' };
assert.equal(elegir(c, [op('De Musica Ligera - En Vivo', 'Soda Stereo'), op('De Música Ligera - Remasterizado 2007', 'Soda Stereo', 'Canción Animal')]).album, 'Canción Animal');
assert.equal(elegir(c, [op('De música ligera', 'Banda Tributo Equis')]), null);
assert.equal(elegir(c, [op('Persiana americana', 'Soda Stereo')]), null);

// ---- partidas ----
const canciones = Array.from({ length: 80 }, (_, i) => ({ anio: 1950 + i % 70, titulo: 'Cancion ' + String.fromCharCode(97 + i % 26) + 'x'.repeat(i % 9) + i, artista: 'Artista ' + i, categoria: 'pop' }));
const sonido = { preparar: async () => ({}), tocar: async (p, ms) => ms, callar() {} };
const nuevo = (n, a = {}) => {
  const g = new Juego(canciones, sonido, () => {});
  for (let i = 0; i < n; i++) g.entrar('J' + i).conectado = true;
  g.configurar({ meta: 5, ...a });
  g.empezar();
  return g;
};
const bueno = (linea, anio) => [...Array(linea.length + 1).keys()].find(i => lugarCorrecto(linea, i, anio));
const malo = (linea, anio) => [...Array(linea.length + 1).keys()].find(i => !lugarCorrecto(linea, i, anio));
const fija = (g, anio) => { g.pista.cancion = { anio, titulo: 'Zafiro', artista: 'Fulanita', categoria: 'pop' }; };

(async () => {
  let g = nuevo(3);
  // Turno: robo exitoso + ficha por título y artista aunque falle el lugar
  await g.poner();
  assert.equal(g.fase, 'adivina');
  assert(!JSON.stringify(g.vista(g.jugadores[0])).includes(g.pista.cancion.titulo), 'la respuesta no debe salir antes');
  let a = g.activo, [b, d] = g.jugadores.filter(j => j !== a);
  a.linea = [{ anio: 1980, titulo: 'q', artista: 'q' }]; fija(g, 1990);
  g.confirmar(b, { lugar: 0 }); assert.equal(g.fase, 'adivina', 'solo juega quien tiene el turno');
  g.confirmar(a, { lugar: 0, titulo: 'zafiro', artista: 'fulanita' });
  assert.equal(g.fase, 'robo');
  assert.throws(() => g.robar(b, 0));
  d.fichas = 0; g.robar(b, 1); assert.equal(g.fase, 'robo', 'espera a quien no tiene fichas'); g.robar(d, 1);   // mismo lugar, sin fichas
  assert.equal(g.fase, 'revelar');
  assert.equal(a.linea.length, 1); assert.equal(a.fichas, 3); assert.equal(b.linea.length, 2); assert.equal(b.fichas, 1);
  assert.equal(d.linea.length, 2); assert.equal(d.fichas, 0); assert.equal(g.resultado.ganoCarta.length, 2);
  // Comprar
  g.comprar(a); assert.equal(a.fichas, 0); assert.equal(a.linea.length, 2); assert.throws(() => g.comprar(a));
  g.siguiente(); assert.equal(g.fase, 'listo'); assert.notEqual(g.activo, a);

  // Si acierta, el robo pierde su ficha
  await g.poner(); a = g.activo; b = g.jugadores.find(j => j !== a); b.fichas = 1;
  const f = b.fichas; a.linea = [{ anio: 1980 }]; fija(g, 1980);
  g.confirmar(a, { lugar: 0 }); g.robar(b, 1); for (const j of g.jugadores) g.paso(j);
  assert.equal(g.fase, 'revelar'); assert.equal(a.linea.length, 2); assert.equal(b.fichas, f - 1); assert.equal(g.resultado.ganoCarta.length, 1);
  // Quitar al activo no se salta a nadie
  g.siguiente(); const orden = g.jugadores.slice(), t = g.turno; g.quitar(g.activo.n);
  assert.equal(g.activo, orden[(t + 1) % 3]); assert.equal(g.fase, 'listo');
  clearTimeout(g.reloj);

  // A media partida solo cambia en qué parte empieza la rola
  // la mezcla: cada vuelta trae los géneros en su proporción, y se puede cambiar a media partida
  const GEN = ['baladas', 'pop', 'rock', 'regional', 'tropical', 'urbano', 'clasico', 'ingles', 'hiphop', 'disco', 'country', 'boleros'];
  const EN = GEN.slice(6, 11), ingles = c => EN.reduce((s, x) => s + (c[x] || 0), 0);
  const surtido = Array.from({ length: 1200 }, (_, i) => ({ anio: 1950 + i % 70, titulo: 'Tema ' + i, artista: 'Banda ' + i, categoria: GEN[i % 12] }));
  const m = new Juego(surtido, sonido, () => {});
  const cuenta = n => { const c = {}; for (let i = 0; i < n; i++) { const x = m.sacar().categoria; c[x] = (c[x] || 0) + 1; } return c; };
  let c = cuenta(21); assert.equal(ingles(c), 12); for (const x of GEN) assert(c[x] >= 1);
  m.configurar({ mezcla: 'ingles' }); assert.equal(ingles(cuenta(23)), 16); m.configurar({ mezcla: 'espanol' }); assert.equal(ingles(cuenta(23)), 5);
  m.configurar({ categorias: ['clasico', 'ingles'] }); c = cuenta(20); assert.equal(c.clasico + c.ingles, 20);
  m.configurar({ categorias: ['clasico'] }); assert.equal(cuenta(120).clasico, 120);   // con un solo género y más allá del mazo
  m.fase = 'listo'; m.configurar({ mezcla: 'espanol', desde: 1960, categorias: GEN }); assert.equal(m.ajustes.mezcla, 'espanol');
  assert.throws(() => m.configurar({ categorias: [] })); assert.equal(m.ajustes.categorias.length, 12);
  m.configurar({ mezcla: 'constructor' }); assert.equal(m.ajustes.mezcla, 'espanol');

  g = nuevo(2); g.configurar({ parte: 'inicio' }); assert.equal(g.ajustes.parte, 'inicio'); assert.equal(g.fase, 'listo');
  assert.throws(() => g.configurar({ meta: 3 })); assert.equal(g.ajustes.meta, 5);

  // Partida completa por turnos, jugando al azar
  g = nuevo(4);
  let n = 0;
  while (g.fase !== 'final' && n++ < 400) {
    await g.poner(); a = g.activo;
    const anio = g.pista.cancion.anio, L = a.linea;
    g.confirmar(a, { lugar: Math.random() < 0.5 ? bueno(L, anio) : malo(L, anio) ?? 0 });
    for (const j of g.jugadores) if (g.fase === 'robo') { try { Math.random() < 0.4 ? g.robar(j, bueno(L, anio)) : g.paso(j); } catch { g.paso(j); } }
    assert.equal(g.fase, 'revelar');
    for (const j of g.jugadores) assert(j.linea.every((c, i) => !i || j.linea[i - 1].anio <= c.anio), 'línea ordenada');
    g.siguiente();
  }
  assert.equal(g.fase, 'final'); assert(g.ganadores.length >= 1);

  // Todos a la vez: espera solo a los conectados; empate compartido
  g = nuevo(3, { modo: 'todos', meta: 3 });
  for (let r = 0; r < 2; r++) {
    await g.poner(); g.conexion(g.jugadores[2], false);
    for (const j of g.jugadores.slice(0, 2)) g.confirmar(j, { lugar: bueno(j.linea, g.pista.cancion.anio) });
    assert.equal(g.fase, 'revelar'); g.siguiente();
  }
  assert.equal(g.fase, 'final'); assert.equal(g.ganadores.length, 2);

  // Falla el audio: vuelve a 'listo' con aviso y se puede reintentar
  let mal = true;
  g = new Juego(canciones, { ...sonido, tocar: async (p, ms) => { if (mal) throw new Error('sin bocina'); return ms; } }, () => {});
  g.entrar('Solo').conectado = true; g.empezar(); await g.poner();
  assert.equal(g.fase, 'listo'); assert.equal(g.error, 'sin bocina');
  mal = false; await g.poner(); assert.equal(g.fase, 'adivina'); g.terminar();
  console.log('Reglas: todo bien');
  process.exit(0);
})();
