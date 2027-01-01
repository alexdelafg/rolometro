'use strict';
// La cara de cada jugador: selfie vuelta caricatura, o el monito, con disfraz. Todo pasa en el celular;
// al servidor solo llega el dibujo chiquito ya terminado, sin los datos de la foto original.
const LADO = 300;
const T = 'stroke="#1D040A" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
const estrella = (x, y, r) => `M${Array.from({ length: 10 }, (_, i) => { const a = Math.PI * (i / 5 - .5), k = i % 2 ? r * .5 : r; return `${(x + k * Math.cos(a)).toFixed(1)} ${(y + k * Math.sin(a)).toFixed(1)}`; }).join('L')}z`;
const corazon = x => `M${x} 172c-38-22-34-54-14-54 8 0 13 6 14 12 1-6 6-12 14-12 20 0 24 32-14 54z`;
const bolas = (ini, fin, n, radio, r) => Array.from({ length: n }, (_, i) => { const a = Math.PI * (ini + (fin - ini) * i / (n - 1)); return `<circle cx="${(150 + radio * Math.cos(a)).toFixed(1)}" cy="${(158 + radio * 1.1 * Math.sin(a)).toFixed(1)}" r="${r}"/>`; }).join('');

// Dibujados para una cara centrada en el óvalo: ojos en y=145, boca en y=208.
const DISFRAZ = {
  cabeza: {
    sombrero: ['Sombrero', `<ellipse cx="150" cy="80" rx="142" ry="27" fill="#C9852F" ${T}/><path d="M92 78C98 50 104 8 150 8s52 42 58 70c-26 14-90 14-116 0z" fill="#E8A94A" ${T}/><path d="M91 78c30 16 88 16 118 0l-4-18c-30 12-80 12-110 0z" fill="#D81E38" ${T}/><path d="M28 86q122 34 244 0" fill="none" stroke="#FFF6E2" stroke-width="5" stroke-dasharray="3 13" stroke-linecap="round"/>`],
    corona: ['Corona', `<path d="M84 92L74 26l38 28 38-46 38 46 38-28-10 66q-66 14-132 0z" fill="#FFC53D" ${T}/><circle cx="150" cy="68" r="10" fill="#E3213B" ${T}/><circle cx="108" cy="72" r="7" fill="#4CE0B3" ${T}/><circle cx="192" cy="72" r="7" fill="#4CE0B3" ${T}/>`],
    fiesta: ['Gorrito', `<path d="M96 92L158 6l46 84q-54 16-108 2z" fill="#7A3FF2" ${T}/><path d="M118 62l68 0M137 36l37 2" stroke="#FFC53D" stroke-width="11"/><circle cx="158" cy="12" r="13" fill="#FF7AB6" ${T}/><circle cx="130" cy="80" r="6" fill="#4CE0B3"/><circle cx="172" cy="80" r="6" fill="#FF4D6D"/>`],
    afro: ['Afro', `<g fill="#3A1A12" ${T}>${bolas(.9, 2.1, 9, 92, 34)}</g><g fill="#3A1A12">${bolas(.92, 2.08, 9, 90, 31)}</g><path d="M100 66q20-22 44-24M176 46q20 6 32 22" fill="none" stroke="#7A4030" stroke-width="6" stroke-linecap="round"/>`],
    conejo: ['Orejas', `<path d="M112 92C82 60 78 4 100 2s38 46 34 84zM188 92c30-32 34-88 12-90s-38 46-34 84z" fill="#FFF6E2" ${T}/><path d="M113 74c-12-20-16-52-9-54s16 30 17 52zM187 74c12-20 16-52 9-54s-16 30-17 52z" fill="#FF9DB8"/>`],
  },
  ojos: {
    oscuros: ['Lentes oscuros', `<path d="M74 128h152v12h-8v14h-10v12h-10v10h-32v-10h-10v-12h-8v-10h-8v10h-8v12h-10v10H100v-10H90v-12H82v-14h-8z" fill="#111"/><path d="M96 138h12v10h12v10h-12v-10H96zM172 138h12v10h12v10h-12v-10h-12z" fill="#fff"/>`],
    estrellas: ['Estrellas', `<path d="${estrella(112, 146, 40)}${estrella(188, 146, 40)}" fill="#FF4DA6" fill-opacity=".92" ${T}/><path d="M138 142h24M78 138l-14-6M222 138l14-6" fill="none" ${T}/><path d="M100 138l8-10M176 138l8-10" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`],
    corazones: ['Corazones', `<path d="${corazon(112)}${corazon(188)}" fill="#E3213B" ${T}/><path d="M138 142h24M82 136l-18-6M218 136l18-6" fill="none" ${T}/><path d="M94 136l6-7M170 136l6-7" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`],
    parche: ['Parche', `<path d="M66 104L234 172" ${T}/><path d="M84 124q32-12 58 6 2 46-28 48-30-8-30-54z" fill="#1D040A" ${T}/><path d="M100 138l22 24M122 138l-22 24" stroke="#FFF6E2" stroke-width="5" stroke-linecap="round"/>`],
  },
  boca: {
    bigote: ['Bigote', `<path d="M150 184c-16-14-44-10-56 8-6 10-18 12-28 4 4 26 54 30 84 6 30 24 80 20 84-6-10 8-22 6-28-4-12-18-40-22-56-8z" fill="#2A120C" ${T}/>`],
    barba: ['Barba', `<path d="M84 170c-4 60 22 112 66 118 44-6 70-58 66-118-10 16-26 20-38 16-14-6-42-6-56 0-12 4-28 0-38-16z" fill="#F4EFE4" ${T}/><path d="M126 212q24 18 48 0-24-10-48 0z" fill="#A80F26" ${T}/><path d="M110 236q6 18 18 26M190 236q-6 18-18 26M150 244v26" fill="none" stroke="#C9C0B0" stroke-width="5" stroke-linecap="round"/>`],
    lengua: ['Lengua', `<path d="M112 200q38 22 76 0-4 26-38 26t-38-26z" fill="#1D040A" ${T}/><path d="M132 216c-2 40 4 54 18 54s20-14 18-54q-18 8-36 0z" fill="#FF6F8E" ${T}/><path d="M150 222v28" stroke="#C93A5E" stroke-width="5" stroke-linecap="round"/>`],
    rosa: ['Rosa', `<path d="M84 224q60-22 128-14" fill="none" stroke="#1D040A" stroke-width="13" stroke-linecap="round"/><path d="M84 224q60-22 128-14" fill="none" stroke="#3E9B57" stroke-width="6" stroke-linecap="round"/><path d="M126 214q-4-24 20-22 2 18-20 22z" fill="#3E9B57" ${T}/><circle cx="222" cy="206" r="25" fill="#E3213B" ${T}/><path d="M210 206q10-18 24-4 2 16-14 14-8-6 2-10" fill="none" ${T}/>`],
  },
};
const EFECTOS = { caricatura: 'Caricatura', pop: 'Pop art', nada: 'Sin efecto' };

const svgImagen = h => new Promise((bien, mal) => {
  const i = new Image();
  i.onload = () => bien(i);
  i.onerror = mal;
  i.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${LADO}" height="${LADO}" viewBox="0 0 300 300">${h}</svg>`)}`;
});

/** Alisa sin borrar orillas (filtro de Kuwahara con sumas acumuladas): deja manchas de color, como pintado. */
function alisar(d, w, h, r) {
  const W = w + 1, S = Array.from({ length: 5 }, () => new Float64Array(W * (h + 1)));
  for (let y = 0; y < h; y++) {
    const f = [0, 0, 0, 0, 0];
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, l = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11, v = [d[i], d[i + 1], d[i + 2], l, l * l];
      for (let k = 0; k < 5; k++) { f[k] += v[k]; S[k][(y + 1) * W + x + 1] = S[k][y * W + x + 1] + f[k]; }
    }
  }
  const s = new Uint8ClampedArray(d.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let mejor = Infinity, c = null;
    for (const [dx, dy] of [[-r, -r], [0, -r], [-r, 0], [0, 0]]) {
      const x0 = Math.max(0, x + dx), y0 = Math.max(0, y + dy), x1 = Math.min(w, x + dx + r + 1), y1 = Math.min(h, y + dy + r + 1), n = (x1 - x0) * (y1 - y0);
      const suma = k => (S[k][y1 * W + x1] - S[k][y0 * W + x1] - S[k][y1 * W + x0] + S[k][y0 * W + x0]) / n;
      const m = suma(3), varianza = suma(4) - m * m;
      if (varianza < mejor) { mejor = varianza; c = [suma(0), suma(1), suma(2)]; }
    }
    const i = (y * w + x) * 4;
    s[i] = c[0]; s[i + 1] = c[1]; s[i + 2] = c[2]; s[i + 3] = 255;
  }
  return s;
}

function aplicar(ctx, efecto, color) {
  const im = ctx.getImageData(0, 0, LADO, LADO), d = alisar(im.data, LADO, LADO, efecto === 'pop' ? 3 : 4), n = LADO * LADO;
  const L = new Float32Array(n), cuantos = new Uint32Array(256);
  for (let i = 0; i < n; i++) { L[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; cuantos[L[i] | 0]++; }
  // En las fiestas hay poca luz: se estira el contraste.
  const corte = p => { let s = 0, v = 0; while (v < 255 && (s += cuantos[v]) < n * p) v++; return v; };
  const bajo = corte(.03), alto = Math.max(bajo + 40, corte(.97));
  const c = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)), claro = c.map(v => v + (255 - v) * .55);
  const tintas = [[29, 4, 10], c.map(v => v * .62), c, claro, [255, 246, 226]];
  for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) {
    const i = y * LADO + x, k = i * 4, l = Math.min(1, Math.max(0, (L[i] - bajo) / (alto - bajo)));
    if (efecto === 'pop') { const t = tintas[Math.min(4, l * 5 | 0)]; for (let q = 0; q < 3; q++) im.data[k + q] = t[q]; continue; }
    const escalon = (Math.round(l * 6) / 6 * .6 + l * .4) * 235 + 14, g = escalon / Math.max(12, L[i]);
    let orilla = 0;
    if (x > 0 && y > 0 && x < LADO - 1 && y < LADO - 1) {
      const a = L[i - LADO - 1], b = L[i - LADO], e2 = L[i - LADO + 1], f = L[i - 1], h = L[i + 1], m = L[i + LADO - 1], o = L[i + LADO], p = L[i + LADO + 1];
      orilla = Math.hypot(e2 + 2 * h + p - a - 2 * f - m, m + 2 * o + p - a - 2 * b - e2) / (alto - bajo);
    }
    const tinta = Math.min(.85, Math.max(0, (orilla - .55) * 1.3));
    for (let q = 0; q < 3; q++) im.data[k + q] = ((L[i] + (d[k + q] - L[i]) * 1.5) * g) * (1 - tinta) + [29, 4, 10][q] * tinta;
  }
  ctx.putImageData(im, 0, 0);
}

// ---------- editor ----------
let ed = null;   // lo que se está armando
const azar = o => { const k = Object.keys(o); return k[Math.floor(Math.random() * k.length)]; };

async function abrirCara() {
  const yo = e.jugadores.find(j => j.n === e.yo);
  ed = { n: yo.n, color: yo.color, img: await svgImagen(monito(yo.n, yo.color)), esFoto: false, x: 0, y: 0, zoom: 1, efecto: 'caricatura', cabeza: '', ojos: '', boca: '' };
  const caja = $('#editor');
  caja.innerHTML = `<div class="hoja"><h2>Tu cara en el juego</h2>
    <div class="lienzo"><canvas width="${LADO}" height="${LADO}"></canvas><i class="guia" hidden></i></div>
    <div class="fila centro"><label class="boton">Tomarme una selfie<input type="file" accept="image/*" capture="user"></label><label class="boton suave">Elegir una foto<input type="file" accept="image/*"></label></div>
    <div id="ajusteFoto" hidden><p class="nota">Arrastra la foto hasta que tu cara quede en el óvalo.</p><label class="zoom"><span>Tamaño</span><input type="range" min="1" max="4" step=".02" value="1"></label></div>
    <div class="opciones" id="disfraces"></div>
    <p class="nota">La foto se vuelve dibujo aquí en tu celular. El dibujo lo ven los de la partida y se borra cuando se cierra; en tu celular se queda para la próxima.</p>
    <div class="fila centro">${yo.foto ? '<button class="boton suave" data-c="quitar">Quitar mi cara</button>' : ''}<button class="boton suave" data-c="cancelar">Cancelar</button><button class="boton" data-c="listo">Listo</button></div></div>`;
  caja.hidden = false;
  document.body.classList.add('con-editor');
  chips();
  dibujar();
}

function cerrarCara() { ed = null; $('#editor').hidden = true; $('#editor').innerHTML = ''; document.body.classList.remove('con-editor'); }

function chips() {
  const fila = (k, titulo, o) => `<span>${titulo}</span><div class="seg">${o.map(([v, t]) => `<button data-c="poner" data-k="${k}" data-v="${v}" class="${ed[k] === v ? 'on' : ''}" aria-pressed="${ed[k] === v}">${t}</button>`).join('')}</div>`;
  const de = k => [['', 'Nada'], ...Object.entries(DISFRAZ[k]).map(([v, [t]]) => [v, t])];
  $('#disfraces').innerHTML = `<button class="boton suave" data-c="sorpresa">🎲 Sorpréndeme</button>${ed.esFoto ? fila('efecto', 'Efecto', Object.entries(EFECTOS)) : ''}${fila('cabeza', 'Cabeza', de('cabeza'))}${fila('ojos', 'Ojos', de('ojos'))}${fila('boca', 'Boca', de('boca'))}`;
}

let vez = 0;
/** `rapido` mientras se arrastra: sin efecto, para que no se trabe. */
async function dibujar(rapido = false) {
  const esta = ++vez, yo = ed, capas = await Promise.all(['ojos', 'boca', 'cabeza'].filter(k => yo[k]).map(k => svgImagen(DISFRAZ[k][yo[k]][1])));
  if (esta !== vez || yo !== ed) return;
  const ctx = $('#editor canvas').getContext('2d', { willReadFrequently: true });
  const w = ed.img.naturalWidth || LADO, h = ed.img.naturalHeight || LADO, k = LADO / Math.min(w, h) * ed.zoom;
  // Que la foto siempre cubra el cuadro.
  const tope = (v, m) => Math.min(Math.max(0, (m * k - LADO) / 2), Math.max(-Math.max(0, (m * k - LADO) / 2), v));
  ed.x = tope(ed.x, w); ed.y = tope(ed.y, h);
  ctx.fillStyle = ed.color;
  ctx.fillRect(0, 0, LADO, LADO);
  ctx.drawImage(ed.img, (LADO - w * k) / 2 + ed.x, (LADO - h * k) / 2 + ed.y, w * k, h * k);
  if (ed.esFoto && ed.efecto !== 'nada' && !rapido) aplicar(ctx, ed.efecto, ed.color);
  for (const c of capas) ctx.drawImage(c, 0, 0, LADO, LADO);
}

async function recibirFoto(archivo) {
  if (!archivo) return;
  const url = URL.createObjectURL(archivo), i = new Image();
  try {
    await new Promise((bien, mal) => { i.onload = bien; i.onerror = mal; i.src = url; });
    if (!ed) return;
    // Se guarda chica: las fotos de celular son enormes y trabarían el arrastre.
    const k = Math.min(1, 900 / Math.min(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
    c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
    c.naturalWidth = c.width; c.naturalHeight = c.height;
    Object.assign(ed, { img: c, esFoto: true, x: 0, y: 0, zoom: 1.25 });
    $('#ajusteFoto').hidden = false; $('#editor .guia').hidden = false; $('#editor input[type=range]').value = 1.25;
    chips();
    dibujar();
  } catch { aviso('No pude abrir esa foto. Intenta con otra.'); } finally { URL.revokeObjectURL(url); }
}

const mandarCara = async foto => { const ok = await accion('foto', { foto }); if (ok) guarda.poner('rolo-cara', foto); return ok; };

$('#editor').addEventListener('change', ev => { if (ev.target.type === 'file') { recibirFoto(ev.target.files[0]); ev.target.value = ''; } });
$('#editor').addEventListener('input', ev => { if (ev.target.type === 'range') { ed.zoom = +ev.target.value; dibujar(true); reposo(); } });
let relojReposo;
const reposo = () => { clearTimeout(relojReposo); relojReposo = setTimeout(() => ed && dibujar(), 180); };
$('#editor').addEventListener('pointerdown', ev => {
  if (!ed || !ed.esFoto || ev.target.tagName !== 'CANVAS') return;
  const c = ev.target, k = LADO / c.clientWidth, x0 = ev.clientX, y0 = ev.clientY, { x, y } = ed;
  c.setPointerCapture(ev.pointerId);
  c.onpointermove = m => { ed.x = x + (m.clientX - x0) * k; ed.y = y + (m.clientY - y0) * k; dibujar(true); };
  c.onpointerup = c.onpointercancel = () => { c.onpointermove = c.onpointerup = c.onpointercancel = null; reposo(); };
});
$('#editor').addEventListener('click', async ev => {
  const b = ev.target.closest('[data-c]');
  if (!b || !ed) return;
  const { c, k, v } = b.dataset;
  if (c === 'poner') { ed[k] = v; chips(); return dibujar(); }
  if (c === 'sorpresa') { for (const q of ['cabeza', 'ojos', 'boca']) ed[q] = Math.random() < .8 ? azar(DISFRAZ[q]) : ''; if (ed.esFoto) ed.efecto = Math.random() < .5 ? 'caricatura' : 'pop'; chips(); return dibujar(); }
  if (c === 'cancelar') return cerrarCara();
  if (c === 'quitar') { if (await mandarCara(null)) cerrarCara(); return; }
  if (c === 'listo') {
    b.disabled = true;
    await dibujar();
    const s = document.createElement('canvas');
    s.width = s.height = 240;
    s.getContext('2d').drawImage($('#editor canvas'), 0, 0, 240, 240);
    if (await mandarCara(s.toDataURL('image/jpeg', .85))) cerrarCara(); else b.disabled = false;
  }
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && ed) cerrarCara(); });

/** Si ya tenía cara de otra partida, se la pone sola al entrar. */
let caraPuesta = false;
function recordarCara(yo) {
  if (caraPuesta) return;
  caraPuesta = true;
  const vieja = guarda.leer('rolo-cara');
  if (!yo.foto && vieja) accion('foto', { foto: vieja });
  const baile = guarda.leer('rolo-baile');
  if (!yo.baile && BAILES[baile]) accion('baile', { cual: baile });
}
