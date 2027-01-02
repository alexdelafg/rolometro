'use strict';
// Reglas del juego. No sabe nada de HTTP ni de Spotify: recibe un objeto `sonido`
// con preparar(cancion), tocar(pista, segundos, alTerminar) y callar().
const { randomBytes } = require('crypto');
const { tituloParecido, artistaParecido } = require('./texto');

const COLORES = ['#E4472B', '#F0B429', '#4FB3A5', '#F28DA0', '#8FBF4D', '#6FA8DC', '#E88B3A', '#B58BD9', '#D9C7A0', '#3FC1C9', '#FF7A59', '#C9D64A'];
const MAX_JUGADORES = 12;
const FICHAS_INICIO = 2;
const FICHAS_MAX = 5;
const COSTO_CARTA = 3;
const COSTO_ASALTO = 4;     // fichas por quitarle una carta a otro
const RACHA = 3;            // cada tantas atinadas seguidas cae una ficha de premio
const CUENTAS = () => ({ racha: 0, mala: 0, mejor: 0, aciertos: 0, fallas: 0, robos: 0, titulos: 0, minis: 0, reto: 0 });

// Cuántas veces sale cada género por vuelta; dentro de la vuelta van revueltos.
const MEZCLAS = {
  surtida: { clasico: 5, ingles: 3, hiphop: 2, disco: 1, country: 1, rock: 2, pop: 2, baladas: 1, boleros: 1, regional: 1, tropical: 1, urbano: 1 },
  ingles: { clasico: 6, ingles: 4, hiphop: 3, disco: 2, country: 1, rock: 1, pop: 1, baladas: 1, boleros: 1, regional: 1, tropical: 1, urbano: 1 },
  espanol: { clasico: 1, ingles: 1, hiphop: 1, disco: 1, country: 1, rock: 3, pop: 3, baladas: 3, boleros: 2, regional: 3, tropical: 2, urbano: 2 },
};
const MINIS = ['pajarito', 'carritos', 'pinata', 'topos', 'memorama'];
const MINI = { espera: 6000, dura: 25000, gracia: 4000 };   // cuenta regresiva, juego y margen para que lleguen los puntos
const DUELO = { cual: 'vasos', dura: 20000 };   // el duelo que se gana con una racha: beer pong, uno contra uno
const MINIMO = 30;         // canciones que debe haber para jugar
// Lo que se puede cambiar a media partida; aplica desde la rola que sigue de la que ya está lista.
const EN_JUEGO = ['parte', 'mezcla', 'categorias', 'desde', 'hasta', 'mini'];

const AJUSTES = {
  modo: 'turnos',          // 'turnos' | 'todos'
  segundos: 15,            // cuánto suena cada rola
  parte: 'sorpresa',       // 'inicio' | 'sorpresa' (un punto al azar)
  meta: 10,                // cartas para ganar
  pensar: 40,              // segundos para acomodar después de que suena (0 = sin límite)
  mezcla: 'surtida',       // cuál de MEZCLAS
  categorias: Object.keys(MEZCLAS.surtida),
  desde: 1950,
  hasta: 2030,
  mini: 3,                 // un minijuego cada tantas rolas (0 = nunca)
};

const revolver = lista => {
  const a = lista.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** ¿La canción de `anio` queda bien en el hueco `lugar` de la línea (ordenada)? */
function lugarCorrecto(linea, lugar, anio) {
  if (!Number.isInteger(lugar) || lugar < 0 || lugar > linea.length) return false;
  return (lugar === 0 || linea[lugar - 1].anio <= anio) && (lugar === linea.length || anio <= linea[lugar].anio);
}

function insertar(linea, carta) {
  let i = linea.findIndex(c => c.anio > carta.anio);
  if (i < 0) i = linea.length;
  linea.splice(i, 0, carta);
  return i;
}

class Juego {
  constructor(canciones, sonido, avisar) {
    this.canciones = canciones;
    this.sonido = sonido;
    this.avisar = avisar;
    this.ajustes = structuredClone(AJUSTES);
    this.jugadores = [];
    this.sigN = 1;
    this.usadas = new Set();
    this.vuelta = [];         // géneros que faltan de salir
    this.colaMinis = [];
    this.tiempos = { robo: 20000 };
    this.reiniciar();
  }

  reiniciar() {
    clearTimeout(this.reloj);
    this.fase = 'sala';       // sala | listo | cargando | adivina | robo | revelar | final
    this.ronda = 0;
    this.turno = 0;
    this.pista = null;
    this.siguientePista = null;
    this.error = null;
    this.resultado = null;
    this.ganadores = [];
    this.premios = [];
    this.asalto = null;
    this.suena = null;
    this.limite = null;
    clearTimeout(this.avisoMini);
    this.avisoMini = null;
    this.mini = null;
    this.intento = 0;         // cambia cada vez que se pide audio; descarta respuestas viejas
    this.limpiarRonda();
  }

  limpiarRonda() {
    this.robos = [];
    this.repetida = false;
    for (const j of this.jugadores) { j.borrador = {}; j.confirmado = false; j.paso = false; }
  }

  // ---------- jugadores ----------
  entrar(nombre) {
    nombre = String(nombre || '').replace(/\s+/g, ' ').trim().slice(0, 16);
    if (!nombre) throw new Error('Escribe tu nombre.');
    if (this.jugadores.length >= MAX_JUGADORES) throw new Error(`Ya hay ${MAX_JUGADORES} jugadores. Júntense en equipos.`);
    if (this.jugadores.some(j => j.nombre.toLowerCase() === nombre.toLowerCase())) throw new Error('Ese nombre ya está ocupado.');
    const usados = new Set(this.jugadores.map(j => j.color));
    const j = {
      id: randomBytes(16).toString('hex'), n: this.sigN++, nombre,
      color: COLORES.find(c => !usados.has(c)) || COLORES[0],
      fichas: FICHAS_INICIO, linea: [], conectado: false, borrador: {}, confirmado: false, paso: false, st: CUENTAS(),
    };
    if (this.fase !== 'sala') {
      // Quien llega tarde empieza con su carta, pero espera a la siguiente rola.
      j.linea = [this.sacar()];
      j.confirmado = j.paso = true;
    }
    if (!this.jugadores.length) this.anfitrion = j.n;
    this.jugadores.push(j);
    this.avisar();
    return j;
  }

  /** La cara ya dibujada (o null para quitarla). Vive solo mientras la persona esté en la sala. */
  retratar(j, datos) { j.foto = datos ? { v: randomBytes(8).toString('hex'), datos } : null; this.avisar(); }
  bailar(j, cual) { j.baile = /^[a-z]{2,14}$/.test(String(cual)) ? String(cual) : null; this.avisar(); }
  retrato(v) { return this.jugadores.find(j => j.foto && j.foto.v === v)?.foto.datos; }

  buscar(id) { return this.jugadores.find(j => j.id === id); }
  get activo() { return this.ajustes.modo === 'turnos' ? this.jugadores[this.turno] : null; }

  conexion(j, si) {
    j.conectado = si;
    this.avisar();
    if (!si) this.revisarSiTodos();
  }

  quitar(n) {
    const i = this.jugadores.findIndex(j => j.n === n);
    if (i < 0) return;
    const eraActivo = this.activo === this.jugadores[i];
    this.jugadores.splice(i, 1);
    this.robos = this.robos.filter(r => r.n !== n);
    if (this.anfitrion === n && this.jugadores.length) this.anfitrion = (this.jugadores.find(j => j.conectado) || this.jugadores[0]).n;
    // Si se va quien tenía el turno, se retrocede uno para que nuevoTurno() no se salte a nadie.
    if (i < this.turno || (eraActivo && this.fase !== 'final')) this.turno--;
    if (!this.jugadores.length) { this.sonido.callar(); this.reiniciar(); }
    else if (eraActivo && ['listo', 'cargando', 'adivina', 'robo'].includes(this.fase)) this.nuevoTurno();
    else this.revisarSiTodos();
    this.avisar();
  }

  // ---------- mazo ----------
  filtradas(a = this.ajustes) {
    return this.canciones.filter(c => a.categorias.includes(c.categoria) && c.anio >= a.desde && c.anio <= a.hasta);
  }

  sacar() {
    let libres = this.filtradas().filter(c => !this.usadas.has(c));
    if (!libres.length) {
      // Se acabó el mazo: se vuelve a usar todo menos lo que ya está en la mesa.
      const mesa = new Set(this.jugadores.flatMap(j => j.linea.map(c => c.titulo + c.artista)));
      libres = this.filtradas().filter(c => !mesa.has(c.titulo + c.artista));
      if (!libres.length) libres = this.filtradas();
      this.usadas.clear();
    }
    const genero = this.tocaGenero(new Set(libres.map(c => c.categoria)));
    libres = libres.filter(c => c.categoria === genero);
    const c = libres[Math.floor(Math.random() * libres.length)];
    this.usadas.add(c);
    return c;
  }

  /** El género que sigue, sin repetir el anterior si se puede. */
  tocaGenero(hay) {
    this.vuelta = this.vuelta.filter(g => hay.has(g));
    if (!this.vuelta.length) this.vuelta = revolver([...hay].flatMap(g => Array(MEZCLAS[this.ajustes.mezcla][g]).fill(g)));
    const i = Math.max(0, this.vuelta.findIndex(g => g !== this.ultimoGenero));
    [this.ultimoGenero] = this.vuelta.splice(i, 1);
    return this.ultimoGenero;
  }

  async buscarPista() {
    let ultimo;
    for (let i = 0; i < 6; i++) {
      const c = this.sacar();
      try {
        const p = await this.sonido.preparar(c);
        if (p) return { ...p, cancion: c };
        ultimo = new Error('No encontré varias canciones seguidas. Revisa el internet.');
      } catch (e) {
        this.usadas.delete(c);
        throw e;
      }
    }
    throw ultimo;
  }

  precargar() {
    this.siguientePista = this.buscarPista();
    this.siguientePista.catch(() => {});
  }

  // ---------- partida ----------
  configurar(a) {
    const enSala = this.fase === 'sala';
    if (!enSala && Object.keys(a).some(k => k in AJUSTES && !EN_JUEGO.includes(k))) throw new Error('Ese ajuste se cambia antes de empezar.');
    const n = structuredClone(this.ajustes);
    const entero = (v, min, max, d) => (Number.isFinite(+v) ? Math.min(max, Math.max(min, Math.round(+v))) : d);
    if (['turnos', 'todos'].includes(a.modo)) n.modo = a.modo;
    if (['inicio', 'sorpresa'].includes(a.parte)) n.parte = a.parte;
    if (Object.keys(MEZCLAS).includes(a.mezcla)) n.mezcla = a.mezcla;
    if ('segundos' in a) n.segundos = entero(a.segundos, 5, 30, 15);
    if ('meta' in a) n.meta = entero(a.meta, 3, 20, 10);
    if ('pensar' in a) n.pensar = entero(a.pensar, 0, 180, 40);
    if ('desde' in a) n.desde = entero(a.desde, 1900, 2100, 1950);
    if ('mini' in a) n.mini = [0, 3, 5, 8].includes(+a.mini) ? +a.mini : 3;
    if ('hasta' in a) n.hasta = entero(a.hasta, 1900, 2100, 2030);
    if (Array.isArray(a.categorias)) n.categorias = a.categorias.filter(c => AJUSTES.categorias.includes(c));
    if (!enSala && this.filtradas(n).length < MINIMO) throw new Error('Quedarían muy pocas canciones. Deja más géneros o años.');
    if (n.mezcla !== this.ajustes.mezcla) this.vuelta = [];
    this.ajustes = n;
    this.avisar();
  }

  empezar() {
    if (this.fase !== 'sala' && this.fase !== 'final') return;
    if (!this.jugadores.length) throw new Error('Falta que alguien entre con su celular.');
    if (this.filtradas().length < MINIMO) throw new Error('Hay muy pocas canciones con esos filtros. Abre más géneros o años.');
    this.reiniciar();
    this.jugadores = revolver(this.jugadores);
    for (const j of this.jugadores) { j.fichas = FICHAS_INICIO; j.linea = []; j.st = CUENTAS(); }
    for (const j of this.jugadores) j.linea.push(this.sacar());
    this.turno = -1;
    this.precargar();
    this.nuevoTurno();
  }

  nuevoTurno() {
    clearTimeout(this.reloj);
    this.sonido.callar();
    this.intento++;
    this.ronda++;
    this.limpiarRonda();
    this.turno = (this.turno + 1) % this.jugadores.length;
    // Si el que sigue se desconectó, se brinca (salvo que no haya nadie más conectado).
    for (let i = 0; i < this.jugadores.length && !this.jugadores[this.turno].conectado; i++) {
      if (!this.jugadores.some(j => j.conectado)) break;
      this.turno = (this.turno + 1) % this.jugadores.length;
    }
    Object.assign(this, { fase: 'listo', pista: null, resultado: null, error: null, suena: null, limite: null, mini: null });
    this.avisar();
  }

  async poner() {
    if (this.fase !== 'listo') return;
    this.fase = 'cargando';
    this.error = null;
    const intento = ++this.intento;
    this.avisar();
    try {
      if (!this.siguientePista) this.precargar();
      const pista = await this.siguientePista;
      if (intento !== this.intento) return;
      this.siguientePista = null;
      this.pista = pista;
      this.precargar();
      await this.sonar(intento);
    } catch (e) { this.fallo(intento, e); }
  }

  fallo(intento, e) {
    if (intento !== this.intento) return;
    this.siguientePista = null;
    this.fase = 'listo';
    this.suena = null;
    this.error = e.message || 'No se pudo poner la rola.';
    this.avisar();
  }

  async sonar(intento) {
    const ms = this.ajustes.segundos * 1000;
    const resta = await this.sonido.tocar(this.pista, ms, this.ajustes.parte);
    if (intento !== this.intento) { this.sonido.callar(); return; }
    this.fase = 'adivina';
    this.suena = { hasta: Date.now() + resta, total: ms };
    this.ponerLimite(resta);
    this.avisar();
  }

  ponerLimite(resta) {
    clearTimeout(this.reloj);
    this.limite = null;
    if (!this.ajustes.pensar) return;
    const ms = resta + this.ajustes.pensar * 1000;
    this.limite = Date.now() + ms;
    this.reloj = setTimeout(() => this.seAcaboElTiempo(), ms);
  }

  async repetir(gratis = false) {
    if (this.fase !== 'adivina' || (this.suena && this.suena.hasta > Date.now())) return;
    if (!gratis && this.repetida) throw new Error('Esta rola ya se repitió.');
    if (!gratis) this.repetida = true;
    const intento = ++this.intento;
    clearTimeout(this.reloj);
    this.limite = null;
    this.avisar();
    try { await this.sonar(intento); } catch (e) {
      // Si la repetición falla, la ronda sigue: ya la oyeron una vez.
      if (intento !== this.intento) return;
      this.error = e.message;
      this.ponerLimite(0);
      this.avisar();
    }
  }

  /** Cambia la rola por otra. El jugador paga una ficha; el anfitrión no. */
  async cambiar(j) {
    if (this.fase !== 'adivina') return;
    if (j) {
      if (j !== this.activo) return;
      if (j.fichas < 1) throw new Error('No te quedan fichas.');
      j.fichas--;
    }
    clearTimeout(this.reloj);
    this.sonido.callar();
    this.intento++;
    this.limpiarRonda();
    Object.assign(this, { fase: 'listo', pista: null, suena: null, limite: null });
    await this.poner();
  }

  borrador(j, d) {
    if (this.fase !== 'adivina' || j.confirmado || (this.activo && this.activo !== j)) return;
    const antes = j.borrador.lugar;
    if (Number.isInteger(d.lugar) && d.lugar >= 0 && d.lugar <= j.linea.length) j.borrador.lugar = d.lugar;
    if (typeof d.titulo === 'string') j.borrador.titulo = d.titulo.slice(0, 120);
    if (typeof d.artista === 'string') j.borrador.artista = d.artista.slice(0, 120);
    if (antes !== j.borrador.lugar) this.avisar();
  }

  confirmar(j, d) {
    if (this.fase !== 'adivina' || j.confirmado || (this.activo && this.activo !== j)) return;
    this.borrador(j, d);
    if (j.borrador.lugar === undefined) throw new Error('Primero elige dónde va la rola.');
    j.confirmado = true;
    if (this.activo) this.abrirRobo();
    else { this.avisar(); this.revisarSiTodos(); }
  }

  seAcaboElTiempo() {
    if (this.fase !== 'adivina') return;
    if (this.activo) this.abrirRobo();
    else this.revelar();
  }

  // Todos pueden retar, también sin fichas y aunque otro ya haya apostado al mismo lugar.
  puedeRobar(j) {
    return j !== this.activo && j.conectado && !j.paso;
  }

  abrirRobo() {
    clearTimeout(this.reloj);
    this.sonido.callar();
    this.intento++;
    this.suena = null;
    if (!this.jugadores.some(j => this.puedeRobar(j))) return this.revelar();
    this.fase = 'robo';
    this.limite = Date.now() + this.tiempos.robo;
    this.reloj = setTimeout(() => this.revelar(), this.tiempos.robo);
    this.avisar();
  }

  robar(j, lugar) {
    if (this.fase !== 'robo' || !this.puedeRobar(j)) return;
    const a = this.activo;
    if (!Number.isInteger(lugar) || lugar < 0 || lugar > a.linea.length) return;
    if (lugar === a.borrador.lugar) throw new Error(`Ahí ya la puso ${a.nombre}. Elige otro lugar.`);
    j.fichas = Math.max(0, j.fichas - 1);
    j.paso = true;
    this.robos.push({ n: j.n, lugar });
    this.avisar();
    this.revisarSiTodos();
  }

  paso(j) {
    if (this.fase !== 'robo' || j === this.activo) return;
    j.paso = true;
    this.avisar();
    this.revisarSiTodos();
  }

  revisarSiTodos() {
    if (this.fase === 'robo' && !this.jugadores.some(j => this.puedeRobar(j))) this.revelar();
    if (this.fase === 'adivina' && !this.activo) {
      const presentes = this.jugadores.filter(j => j.conectado);
      if (presentes.length && presentes.every(j => j.confirmado) && this.jugadores.some(j => j.borrador.lugar !== undefined)) this.revelar();
    }
  }

  revelar() {
    clearTimeout(this.reloj);
    this.sonido.callar();
    this.intento++;
    const c = this.pista.cancion;
    const r = { titulo: c.titulo, artista: c.artista, anio: c.anio, categoria: c.categoria, portada: this.pista.portada || null, jugadas: [], ganoCarta: [] };
    const jugaron = this.activo ? [this.activo] : this.jugadores.filter(j => j.borrador.lugar !== undefined || j.borrador.titulo || j.borrador.artista);

    for (const j of jugaron) {
      const b = j.borrador;
      const bien = lugarCorrecto(j.linea, b.lugar, c.anio);
      const titulo = tituloParecido(b.titulo, c.titulo);
      const artista = artistaParecido(b.artista, c.artista);
      if (titulo && artista) { j.fichas = Math.min(FICHAS_MAX, j.fichas + 1); j.st.titulos++; }
      // Rachas: cada RACHA atinadas seguidas cae una ficha. Fallar la apaga.
      const st = j.st;
      if (bien) { st.racha++; st.mala = 0; st.aciertos++; st.mejor = Math.max(st.mejor, st.racha); } else { st.racha = 0; st.mala++; st.fallas++; }
      const premioRacha = bien && st.racha % RACHA === 0;
      if (premioRacha) { j.fichas = Math.min(FICHAS_MAX, j.fichas + 1); st.reto = 1; }   // y el derecho a retar a alguien a un duelo
      r.jugadas.push({ n: j.n, bien, lugar: b.lugar ?? null, titulo, artista, ficha: titulo && artista, robo: false, racha: st.racha, fichaRacha: premioRacha });
    }
    if (this.activo) {
      const a = this.activo;
      const leSalio = r.jugadas[0].bien;
      for (const x of this.robos) r.jugadas.push({ n: x.n, lugar: x.lugar, robo: true, bien: !leSalio && lugarCorrecto(a.linea, x.lugar, c.anio) });
    }
    // Si varios retaron bien, cada uno se lleva la carta en su línea.
    const ganan = r.jugadas.filter(x => x.bien);
    for (const x of ganan) {
      const j = this.jugadores.find(y => y.n === x.n);
      const pos = insertar(j.linea, c);
      r.ganoCarta.push({ n: j.n, pos });
      if (x.robo) j.st.robos++;
    }
    Object.assign(this, { fase: 'revelar', resultado: r, suena: null, limite: null });
    this.avisar();
  }

  siguiente() {
    if (this.fase === 'mini') {
      if (!this.mini.fin) return;
      // Uno pedido a mano no gasta el turno de nadie.
      if (!this.mini.manual) return this.nuevoTurno();
      Object.assign(this, { fase: this.mini.duelo ? this.mini.duelo.vuelve : 'listo', mini: null });
      return this.avisar();
    }
    if (this.fase !== 'revelar') return;
    const llegaron = this.jugadores.filter(j => j.linea.length >= this.ajustes.meta);
    if (!llegaron.length) return this.tocaMini() ? this.empezarMini() : this.nuevoTurno();
    // Empate en "todos a la vez": más cartas, luego más fichas; si siguen iguales, ganan ambos.
    const puntos = j => j.linea.length * 100 + j.fichas;
    const max = Math.max(...llegaron.map(puntos));
    this.ganadores = llegaron.filter(j => puntos(j) === max).map(j => j.n);
    this.premios = this.repartirPremios();
    this.fase = 'final';
    this.resultado = null;
    this.avisar();
  }

  comprar(j) {
    if (!['listo', 'revelar'].includes(this.fase)) throw new Error('Se compra entre rola y rola.');
    if (j.fichas < COSTO_CARTA) throw new Error(`Necesitas ${COSTO_CARTA} fichas.`);
    if (j.linea.length >= this.ajustes.meta - 1) throw new Error('La última carta se gana de oído.');
    j.fichas -= COSTO_CARTA;
    const c = this.sacar();
    const pos = insertar(j.linea, c);
    if (this.resultado) for (const g of this.resultado.ganoCarta) if (g.n === j.n && pos <= g.pos) g.pos++;
    this.avisar();
  }

  /** Si el celular del anfitrión se apagó, cualquiera puede tomar el control. */
  /** Asalto: por COSTO_ASALTO fichas le quitas una carta al azar a otro jugador. */
  asaltar(j, n) {
    if (!['listo', 'revelar'].includes(this.fase)) throw new Error('Se asalta entre rola y rola.');
    const v = this.jugadores.find(x => x.n === n);
    if (!v || v === j) throw new Error('Elige a quién asaltar.');
    if (j.fichas < COSTO_ASALTO) throw new Error(`Necesitas ${COSTO_ASALTO} fichas.`);
    if (j.linea.length >= this.ajustes.meta - 1) throw new Error('La última carta se gana de oído.');
    if (v.linea.length < 2) throw new Error(`A ${v.nombre} ya no le puedes quitar nada.`);
    j.fichas -= COSTO_ASALTO;
    const i = Math.floor(Math.random() * v.linea.length), [c] = v.linea.splice(i, 1), pos = insertar(j.linea, c);
    j.st.robos++;
    // Que la carta recién ganada siga marcada en su lugar.
    if (this.resultado) for (const g of this.resultado.ganoCarta) {
      if (g.n === v.n) g.pos = i === g.pos ? -1 : g.pos - (i < g.pos ? 1 : 0);
      if (g.n === j.n && pos <= g.pos) g.pos++;
    }
    this.asalto = { id: (this.asalto ? this.asalto.id : 0) + 1, de: j.n, a: v.n, t: Date.now(), carta: { anio: c.anio, titulo: c.titulo, artista: c.artista, categoria: c.categoria } };
    this.avisar();
  }

  /** Los títulos del final: uno por persona como máximo, para repartir la risa. */
  repartirPremios() {
    const lista = [
      ['ratero', 'El más ratero', st => st.robos, n => `${n} carta${n === 1 ? '' : 's'} ajena${n === 1 ? '' : 's'}`],
      ['fuego', 'En llamas', st => (st.mejor >= 2 ? st.mejor : 0), n => `racha de ${n}`],
      ['dj', 'El DJ', st => st.titulos, n => `${n} título${n === 1 ? '' : 's'} de oído`],
      ['mini', 'Rey del minijuego', st => st.minis, n => `${n} minijuego${n === 1 ? '' : 's'}`],
      ['salado', 'El salado', st => st.fallas, n => `${n} falla${n === 1 ? '' : 's'}`],
    ];
    const ya = new Set(), premios = [];
    for (const [clave, titulo, de, dato] of lista) {
      const libres = this.jugadores.filter(j => !ya.has(j.n)), max = Math.max(0, ...libres.map(j => de(j.st)));
      const j = max > 0 && libres.find(x => de(x.st) === max);
      if (j) { ya.add(j.n); premios.push({ clave, titulo, n: j.n, dato: dato(max) }); }
    }
    return premios;
  }

  tomarControl(j) {
    const a = this.jugadores.find(x => x.n === this.anfitrion);
    if (a && a.conectado) throw new Error(`${a.nombre} sigue conectado.`);
    this.anfitrion = j.n;
    this.avisar();
  }

  darFicha(n, d) {
    const j = this.jugadores.find(x => x.n === n);
    if (!j) return;
    j.fichas = Math.min(FICHAS_MAX, Math.max(0, j.fichas + (d > 0 ? 1 : -1)));
    this.avisar();
  }

  saltar() {
    if (this.fase === 'mini') { this.mini.fin = true; clearTimeout(this.reloj); return this.siguiente(); }
    if (['listo', 'cargando', 'adivina', 'robo'].includes(this.fase)) this.nuevoTurno();
  }

  // ---------- minijuegos ----------
  tocaMini() {
    return this.ajustes.mini > 0 && this.ronda % this.ajustes.mini === 0 && this.jugadores.filter(j => j.conectado).length > 1;
  }

  empezarMini(manual = false) {
    if (manual && this.fase !== 'listo') throw new Error('El minijuego se pone entre rola y rola.');
    clearTimeout(this.reloj);
    this.sonido.callar();
    if (!this.colaMinis.length) this.colaMinis = revolver(MINIS);
    const ahora = Date.now();
    this.mini = {
      id: this.sigMini = (this.sigMini || 0) + 1, cual: this.colaMinis.pop(), manual,
      premio: Math.random() < 0.35 ? 'robo' : 'ficha',   // robo: la ficha se le quita a quien va ganando
      empieza: ahora + MINI.espera, termina: ahora + MINI.espera + MINI.dura,
      semilla: randomBytes(4).readUInt32BE(0), puntos: new Map(), fin: false, ganadores: [], robado: null,
    };
    Object.assign(this, { fase: 'mini', resultado: null, suena: null, error: null, limite: this.mini.termina });
    this.reloj = setTimeout(() => this.cerrarMini(), MINI.espera + MINI.dura + MINI.gracia);
    this.avisar();
  }

  /** Duelo: quien junta una racha puede retar a otro a un beer pong. Si gana, le quita una carta; si pierde, el otro gana una ficha. */
  retar(j, n) {
    if (!['listo', 'revelar'].includes(this.fase)) throw new Error('Se reta entre rola y rola.');
    if (!j.st.reto) throw new Error(`El duelo se gana con una racha de ${RACHA}.`);
    const v = this.jugadores.find(x => x.n === n);
    if (!v || v === j) throw new Error('Elige a quién retar.');
    if (j.linea.length >= this.ajustes.meta - 1) throw new Error('La última carta se gana de oído.');
    if (!v.conectado) throw new Error(`${v.nombre} no está conectado.`);
    if (v.linea.length < 2) throw new Error(`A ${v.nombre} ya no le puedes quitar nada.`);
    j.st.reto = 0;
    clearTimeout(this.reloj);
    this.sonido.callar();
    const ahora = Date.now();
    this.mini = {
      id: this.sigMini = (this.sigMini || 0) + 1, cual: DUELO.cual, manual: true, premio: 'duelo',
      duelo: { de: j.n, a: v.n, vuelve: this.fase, carta: null, tiros: { [j.n]: [], [v.n]: [] } },
      empieza: ahora + MINI.espera, termina: ahora + MINI.espera + DUELO.dura,
      semilla: randomBytes(4).readUInt32BE(0), puntos: new Map(), fin: false, ganadores: [], robado: null,
    };
    // `resultado` se queda: si se retó viendo la carta, al acabar el duelo se regresa a verla.
    Object.assign(this, { fase: 'mini', suena: null, error: null, limite: this.mini.termina });
    this.reloj = setTimeout(() => this.cerrarMini(), MINI.espera + DUELO.dura + MINI.gracia);
    this.avisar();
  }

  /** En el duelo cada toque se anota (en qué paso del juego cayó) para que las demás pantallas lo repitan en vivo. */
  tirar(j, k) {
    const m = this.mini, l = this.fase === 'mini' && !m.fin && m.duelo && m.duelo.tiros[j.n];
    if (!l || !Number.isInteger(k) || k < 0 || k > 4000 || l.length >= 200 || l.includes(k)) return null;
    l.push(k);
    return { id: m.id, n: j.n, k };
  }

  /** Cada celular va mandando cuánto lleva; `fin` cuando ya acabó. */
  puntuar(j, p, fin) {
    const m = this.mini;
    if (this.fase !== 'mini' || m.fin || Date.now() < m.empieza - 1000) return;
    if (m.duelo && j.n !== m.duelo.de && j.n !== m.duelo.a) return;   // en un duelo los demás solo ven
    const x = m.puntos.get(j.n) || { p: 0, fin: false };
    if (x.fin) return;
    x.p = Math.min(999, Math.max(0, Math.round(+p) || 0));
    x.fin = !!fin;
    m.puntos.set(j.n, x);
    const juegan = m.duelo ? this.jugadores.filter(q => q.n === m.duelo.de || q.n === m.duelo.a) : this.jugadores;
    if (juegan.every(q => !q.conectado || m.puntos.get(q.n)?.fin)) return this.cerrarMini();
    // La tele va mostrando cómo van, sin saturar a nadie.
    this.avisoMini ||= setTimeout(() => { this.avisoMini = null; this.avisar(); }, 700);
  }

  cerrarMini() {
    const m = this.mini;
    if (this.fase !== 'mini' || m.fin) return;
    clearTimeout(this.reloj);
    m.fin = true;
    this.limite = null;
    if (m.duelo) return this.cerrarDuelo();
    const de = j => m.puntos.get(j.n)?.p || 0, max = Math.max(0, ...this.jugadores.map(de));
    const ganan = max > 0 ? this.jugadores.filter(j => de(j) === max) : [];
    m.ganadores = ganan.map(j => j.n);
    if (ganan.length === 1 && m.premio === 'robo') {
      const lider = this.jugadores.filter(j => j !== ganan[0] && j.fichas > 0).sort((a, b) => b.linea.length - a.linea.length || b.fichas - a.fichas)[0];
      if (lider) { lider.fichas--; m.robado = lider.n; }
    }
    for (const g of ganan) { g.fichas = Math.min(FICHAS_MAX, g.fichas + 1); g.st.minis++; }
    this.avisar();
  }

  cerrarDuelo() {
    const m = this.mini, d = m.duelo, p = n => m.puntos.get(n)?.p || 0;
    const j = this.jugadores.find(x => x.n === d.de), v = this.jugadores.find(x => x.n === d.a);
    if (j && v && p(j.n) > p(v.n)) {
      m.ganadores = [j.n];
      j.st.minis++;
      if (v.linea.length >= 2) {
        const i = Math.floor(Math.random() * v.linea.length), [c] = v.linea.splice(i, 1), pos = insertar(j.linea, c);
        j.st.robos++;
        d.carta = { anio: c.anio, titulo: c.titulo, artista: c.artista, categoria: c.categoria };
        if (this.resultado) for (const g of this.resultado.ganoCarta) {
          if (g.n === v.n) g.pos = i === g.pos ? -1 : g.pos - (i < g.pos ? 1 : 0);
          if (g.n === j.n && pos <= g.pos) g.pos++;
        }
      }
    } else if (j && v && p(v.n) > p(j.n)) {
      m.ganadores = [v.n];
      v.st.minis++;
      v.fichas = Math.min(FICHAS_MAX, v.fichas + 1);
    }
    this.avisar();
  }

  terminar() {
    this.sonido.callar();
    this.reiniciar();
    for (const j of this.jugadores) { j.linea = []; j.fichas = FICHAS_INICIO; j.st = CUENTAS(); }
    this.avisar();
  }

  // ---------- lo que ve cada pantalla (nunca la respuesta antes de tiempo) ----------
  vista(yo = null) {
    const esAnfitrion = !!yo && yo.n === this.anfitrion;
    const ahora = Date.now();
    return {
      fase: this.fase, ronda: this.ronda, ajustes: this.ajustes, repetida: this.repetida,
      yo: yo ? yo.n : null, anfitrion: this.anfitrion,
      activo: this.fase !== 'sala' && this.activo ? this.activo.n : null,
      error: this.error,
      suena: this.suena ? { resta: Math.max(0, this.suena.hasta - ahora), total: this.suena.total } : null,
      limite: this.limite ? Math.max(0, this.limite - ahora) : null,
      robos: this.robos,
      resultado: this.resultado, ganadores: this.ganadores, premios: this.fase === 'final' ? this.premios : [],
      asalto: this.asalto && ahora - this.asalto.t < 7000 ? { id: this.asalto.id, de: this.asalto.de, a: this.asalto.a, carta: this.asalto.carta } : null,
      mini: this.fase === 'mini' ? {
        id: this.mini.id, cual: this.mini.cual, premio: this.mini.premio, semilla: this.mini.semilla, fin: this.mini.fin,
        espera: Math.max(0, this.mini.empieza - ahora), resta: Math.max(0, this.mini.termina - ahora),
        ganadores: this.mini.ganadores, robado: this.mini.robado,
        duelo: this.mini.duelo ? { de: this.mini.duelo.de, a: this.mini.duelo.a, carta: this.mini.duelo.carta } : null, tiros: this.mini.duelo ? this.mini.duelo.tiros : undefined,
        puntos: this.jugadores.filter(j => !this.mini.duelo || j.n === this.mini.duelo.de || j.n === this.mini.duelo.a).map(j => ({ n: j.n, p: this.mini.puntos.get(j.n)?.p || 0 })),
      } : null,
      costoCarta: COSTO_CARTA, costoAsalto: COSTO_ASALTO, fichasMax: FICHAS_MAX,
      mazo: esAnfitrion ? this.filtradas().length : undefined,
      jugadores: this.jugadores.map(j => ({
        n: j.n, nombre: j.nombre, color: j.color, foto: j.foto ? j.foto.v : null, baile: j.baile || null, fichas: j.fichas, conectado: j.conectado, racha: j.st.racha, mala: j.st.mala, reto: j.st.reto > 0,
        confirmado: j.confirmado, paso: j.paso,
        lugar: (j === this.activo || j === yo) ? j.borrador.lugar ?? null : null,
        linea: j.linea.map(c => ({ anio: c.anio, titulo: c.titulo, artista: c.artista, categoria: c.categoria })),
      })),
    };
  }
}

module.exports = { Juego, lugarCorrecto, insertar };
