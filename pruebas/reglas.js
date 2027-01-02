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
  g.configurar({ meta: 5, mini: 0, ...a });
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

  // Minijuego cada 3 rolas: gana la ficha quien hace más puntos; con "robo" se la quita a quien va ganando
  g = nuevo(3, { mini: 3 }); assert.equal(g.ajustes.mini, 3);
  const ronda = async () => { await g.poner(); fija(g, 1900); g.confirmar(g.activo, { lugar: 0 }); for (const j of g.jugadores) g.paso(j); assert.equal(g.fase, 'revelar'); g.siguiente(); };
  await ronda(); assert.equal(g.fase, 'listo'); await ronda(); assert.equal(g.fase, 'listo'); await ronda(); assert.equal(g.fase, 'mini');
  let [x, y, z] = g.jugadores; for (const j of g.jugadores) j.fichas = 2;
  assert(!JSON.stringify(g.vista(x)).includes('"manual"')); assert.equal(g.vista(x).mini.puntos.length, 3);
  g.mini.empieza = Date.now(); g.mini.premio = 'ficha';
  g.siguiente(); assert.equal(g.fase, 'mini');   // no se puede brincar mientras se juega
  g.puntuar(x, 4, false); g.puntuar(y, 9, true); g.puntuar(y, 50, true); g.puntuar(x, 7, true); assert.equal(g.mini.fin, false);
  g.puntuar(z, -3, true); assert.equal(g.mini.fin, true); assert.deepEqual(g.mini.ganadores, [y.n]); assert.deepEqual([x.fichas, y.fichas, z.fichas], [2, 3, 2]);
  const t0 = g.turno; g.siguiente(); assert.equal(g.fase, 'listo'); assert.equal(g.turno, (t0 + 1) % 3); assert.equal(g.vista(x).mini, null);
  // a mano, con robo: no gasta turno y la ficha sale de quien lleva más cartas
  g.empezarMini(true); [x, y, z] = g.jugadores; g.mini.empieza = Date.now(); g.mini.premio = 'robo'; z.linea.push({ anio: 2000 }, { anio: 2001 });
  const antes = [x.fichas, y.fichas, z.fichas]; g.puntuar(x, 5, true); g.puntuar(y, 1, true); g.puntuar(z, 0, true);
  assert.equal(g.mini.robado, z.n); assert.deepEqual([x.fichas, y.fichas, z.fichas], [antes[0] + 1, antes[1], antes[2] - 1]);
  const t1 = g.turno, r1 = g.ronda; g.siguiente(); assert.equal(g.fase, 'listo'); assert.equal(g.turno, t1); assert.equal(g.ronda, r1);
  // empate: ficha para los dos; nadie hizo puntos: nadie gana; y se cierra solo si alguien no reporta
  g.empezarMini(true); g.mini.empieza = Date.now(); g.mini.premio = 'robo'; for (const j of g.jugadores) j.fichas = 1;
  g.puntuar(x, 6, true); g.puntuar(y, 6, true); g.cerrarMini(); assert.deepEqual(g.mini.ganadores.sort(), [x.n, y.n].sort()); assert.deepEqual([x.fichas, y.fichas, z.fichas], [2, 2, 1]); g.siguiente();
  g.empezarMini(true); g.cerrarMini(); assert.deepEqual(g.mini.ganadores, []); g.siguiente(); assert.equal(g.fase, 'listo');
  g.empezarMini(true); g.saltar(); assert.equal(g.fase, 'listo'); assert.throws(() => { g.fase = 'adivina'; g.empezarMini(true); }); g.fase = 'listo';
  g.configurar({ mini: 0 }); assert.equal(g.tocaMini(), false); g.configurar({ mini: 4 }); assert.equal(g.ajustes.mini, 3);
  clearTimeout(g.reloj);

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
  // Rachas: a la tercera atinada seguida cae una ficha; fallar la apaga
  g = nuevo(1, { meta: 9 }); a = g.jugadores[0]; a.fichas = 0;
  const vuelta = async bien => { await g.poner(); fija(g, 1990); a.linea = [{ anio: 1980, titulo: 'q', artista: 'q' }]; g.confirmar(a, { lugar: bien ? 1 : 0 }); if (g.fase === 'robo') g.revelar(); const r = g.resultado.jugadas[0]; g.siguiente(); return r; };
  assert.equal((await vuelta(true)).racha, 1); assert.equal((await vuelta(true)).fichaRacha, false); assert.equal(a.fichas, 0);
  let jr = await vuelta(true); assert.equal(jr.racha, 3); assert(jr.fichaRacha); assert.equal(a.fichas, 1); assert.equal(g.vista(a).jugadores[0].racha, 3);
  jr = await vuelta(false); assert.equal(jr.racha, 0); assert.equal(g.vista(a).jugadores[0].mala, 1); assert.equal(a.st.mejor, 3);

  // Asalto: cuesta 4 fichas, quita una carta al azar y no deja a nadie en ceros
  g = nuevo(3, { meta: 6 }); [a, b, d] = g.jugadores;
  const carta = anio => ({ anio, titulo: 'T' + anio, artista: 'A', categoria: 'pop' });
  a.linea = [carta(1980)]; b.linea = [carta(1970), carta(1990), carta(2000)]; d.linea = [carta(1985)];
  a.fichas = 3; assert.throws(() => g.asaltar(a, b.n), /4 fichas/);
  a.fichas = 5; assert.throws(() => g.asaltar(a, a.n)); assert.throws(() => g.asaltar(a, d.n), /ya no le puedes/);
  g.asaltar(a, b.n);
  assert.equal(a.fichas, 1); assert.equal(a.linea.length, 2); assert.equal(b.linea.length, 2);
  assert(a.linea.every((c, i) => !i || a.linea[i - 1].anio <= c.anio), 'la carta asaltada queda en orden');
  assert.equal(g.vista(d).asalto.de, a.n); assert.equal(g.vista(d).asalto.a, b.n);
  a.fichas = 5; a.linea = [1, 2, 3, 4, 5].map(i => carta(1950 + i)); assert.throws(() => g.asaltar(a, b.n), /de oído/);
  await g.poner(); a.fichas = 5; a.linea = [carta(1980)]; assert.throws(() => g.asaltar(a, b.n), /entre rola/);

  // Duelo: la racha de 3 da derecho a retar; si gana el que reta, se lleva una carta; si no, el otro gana una ficha
  g = nuevo(3, { meta: 9 }); [a, b, d] = g.jugadores;
  a.linea = [carta(1980)]; b.linea = [carta(1970), carta(1990), carta(2000)]; d.linea = [carta(1985)]; b.fichas = 0;
  assert.throws(() => g.retar(a, b.n), /racha de 3/);
  a.st.reto = 1; assert(g.vista(a).jugadores[0].reto);
  assert.throws(() => g.retar(a, a.n)); assert.throws(() => g.retar(a, d.n), /ya no le puedes/);
  g.retar(a, b.n);
  assert.equal(g.fase, 'mini'); assert.equal(a.st.reto, 0);
  let vm = g.vista(d).mini; assert.equal(vm.cual, 'vasos'); assert.deepEqual([vm.duelo.de, vm.duelo.a], [a.n, b.n]); assert.equal(vm.puntos.length, 2);
  g.mini.empieza = Date.now();
  g.puntuar(d, 50, true); assert.equal(g.mini.puntos.size, 0, 'los que ven no puntúan');
  assert.equal(g.tirar(d, 5), null); assert.deepEqual(g.tirar(a, 120), { id: g.mini.id, n: a.n, k: 120 }); assert.equal(g.tirar(a, 120), null); assert.equal(g.tirar(a, 1.5), null);
  assert.deepEqual(g.vista(d).mini.tiros[a.n], [120]);
  g.puntuar(a, 7, true); assert(!g.mini.fin); g.puntuar(b, 4, true); assert(g.mini.fin);
  assert.deepEqual(g.mini.ganadores, [a.n]); assert.equal(a.linea.length, 2); assert.equal(b.linea.length, 2); assert.equal(g.vista(d).mini.duelo.carta.titulo[0], 'T');
  g.siguiente(); assert.equal(g.fase, 'listo'); assert.equal(g.mini, null);
  a.st.reto = 1; g.retar(a, b.n); g.mini.empieza = Date.now(); g.puntuar(a, 2, true); g.puntuar(b, 6, true);
  assert.deepEqual(g.mini.ganadores, [b.n]); assert.equal(b.fichas, 1); assert.equal(b.linea.length, 2); assert.equal(a.linea.length, 2);
  g.siguiente();
  a.st.reto = 1; g.retar(a, b.n); g.mini.empieza = Date.now(); g.puntuar(a, 3, true); g.puntuar(b, 3, true);
  assert.deepEqual(g.mini.ganadores, [], 'empate: nadie pierde nada'); assert.equal(b.linea.length, 2); g.siguiente();
  // Retar viendo la carta regresa a verla
  a.linea = [carta(1980)]; await g.poner(); fija(g, 1990); g.confirmar(g.activo, { lugar: 0 }); if (g.fase === 'robo') g.revelar();
  assert.equal(g.fase, 'revelar'); a.st.reto = 1; if (a.linea.length > 7) a.linea.length = 2;
  g.retar(a, b.n); assert(g.resultado); g.saltar(); assert.equal(g.fase, 'revelar');

  // Premios del final: uno por persona
  g = nuevo(3); [a, b, d] = g.jugadores;
  Object.assign(a.st, { robos: 3, mejor: 4, fallas: 1 }); Object.assign(b.st, { mejor: 3, titulos: 2, fallas: 5 }); Object.assign(d.st, { fallas: 6, minis: 1 });
  const pr = g.repartirPremios();
  assert.deepEqual(pr.map(x => [x.clave, x.n]), [['ratero', a.n], ['fuego', b.n], ['mini', d.n]]);
  assert.equal(pr[0].dato, '3 cartas ajenas'); assert.equal(pr[1].dato, 'racha de 3');

  console.log('Reglas: todo bien');
  process.exit(0);
})();
