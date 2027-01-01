'use strict';
// Este archivo, dibujos.js y tele.js corren también en navegadores de teles de hace años: sin `?.` ni `??`.
const $ = s => document.querySelector(s);
const esc = s => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Solo toca el DOM si cambió algo: así no se pierde lo que alguien está escribiendo.
const pintado = {};
function pinta(id, html) {
  if (pintado[id] === html) return;
  pintado[id] = html;
  document.getElementById(id).innerHTML = html;
}

async function mandar(ruta, datos = {}) {
  let r;
  try { r = await fetch(ruta, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(datos) }); }
  catch { throw new Error('No hay conexión. Inténtalo otra vez.'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'Algo falló.'), { codigo: r.status });
  return d;
}

let relojAviso;
function aviso(texto) {
  const a = $('#brindis');
  a.textContent = texto;
  a.classList.add('ver');
  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => a.classList.remove('ver'), 4500);
}

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const fichas = (n, max) => `<span class="fichas" role="img" aria-label="${plural(n, 'ficha', 'fichas')}">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'si' : ''}"></i>`).join('')}</span>`;

// ---------- el reloj ----------
let tiempos = { suena: 0, total: 1, limite: 0 };
function fijarTiempos(e) {
  const t = performance.now();
  tiempos = { suena: e.suena ? t + e.suena.resta : 0, total: e.suena ? e.suena.total : 1, limite: e.limite !== null ? t + e.limite : 0 };
}
function latido() {
  const t = performance.now();
  const resta = Math.max(0, tiempos.suena - t);
  document.querySelectorAll('.dial').forEach(d => {
    const f = tiempos.suena ? 1 - resta / tiempos.total : 0;
    d.classList.toggle('sonando', resta > 0);
    d.querySelectorAll('.avance').forEach(x => x.setAttribute('stroke-dasharray', `${(f * 100).toFixed(2)} 200`));
    d.querySelector('.cuenta').textContent = resta > 0 ? Math.ceil(resta / 1000) : '?';
  });
  document.querySelectorAll('[data-limite]').forEach(x => {
    const s = tiempos.limite ? Math.ceil(Math.max(0, tiempos.limite - t) / 1000) : null;
    x.textContent = s === null || resta > 0 ? '' : `${s} s`;
    x.classList.toggle('urge', s !== null && s <= 5);
  });
  document.querySelectorAll('[data-al-callar]').forEach(x => { x.hidden = resta > 0; });
  requestAnimationFrame(latido);
}
requestAnimationFrame(latido);

// ---------- bocina: este aparato puede ser el que suena ----------
const pantalla = Array.from(crypto.getRandomValues(new Uint8Array(12)), x => x.toString(16).padStart(2, '0')).join('');
const audio = new Audio();
audio.preload = 'auto';
let suenaAqui = false, toque = 0, relojAudio;

const SILENCIO = (() => {
  const n = 800, v = new DataView(new ArrayBuffer(44 + n * 2)), t = (o, x) => [...x].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  t(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([v.buffer], { type: 'audio/wav' }));
})();

/** Los celulares solo dejan sonar después de un toque: esto debe llamarse dentro de un clic. */
function permitirSonido() {
  audio.onplaying = audio.onerror = audio.onloadedmetadata = null;
  audio.src = SILENCIO;
  return audio.play().then(() => true, () => false);
}

function callar() { clearTimeout(relojAudio); toque = 0; audio.pause(); }

function tocar({ id, url, inicio, ms }, reportar) {
  clearTimeout(relojAudio);
  toque = id;
  audio.pause();
  const fallo = error => { if (toque === id) { toque = 0; reportar({ toque: id, error }); } };
  audio.onloadedmetadata = () => { if (inicio) audio.currentTime = Math.min(inicio, Math.max(0, audio.duration - ms / 1000)); };
  audio.onerror = () => fallo('No se pudo bajar la rola. Inténtalo otra vez.');
  audio.onplaying = () => {
    if (toque !== id) return;
    audio.onplaying = null;
    relojAudio = setTimeout(() => { if (toque === id) audio.pause(); }, ms);
    reportar({ toque: id });
  };
  audio.src = url;
  // Que la pantalla de bloqueo no cuente qué está sonando.
  if ('mediaSession' in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: '¿De qué año es?', artist: 'Rolómetro' });
  audio.play().catch(err => { if (err.name === 'NotAllowedError') fallo('El celular que está de bocina bloqueó el sonido. Apaga y prende "Que suene aquí".'); });
}

// Mantiene la pantalla encendida mientras se juega.
let despierta = null;
async function noDormir() {
  if (despierta || document.hidden || !navigator.wakeLock) return;
  try { despierta = await navigator.wakeLock.request('screen'); despierta.addEventListener('release', () => { despierta = null; }); } catch { despierta = null; }
}
document.addEventListener('click', noDormir);

// ---------- conexión en vivo ----------
function conectar(ruta, alRecibir, extras = {}) {
  let es, ultimo = 0;
  const abrir = () => {
    if (es) es.close();
    es = new EventSource(ruta());
    es.addEventListener('estado', ev => { ultimo = Date.now(); document.body.classList.remove('sin-red'); const e = JSON.parse(ev.data); fijarTiempos(e); alRecibir(e); });
    for (const k in extras) if (k !== 'cerrada') es.addEventListener(k, ev => extras[k](JSON.parse(ev.data)));
    es.onerror = () => {
      document.body.classList.add('sin-red');
      // Se reabre a mano para mandar siempre el estado actual de la bocina.
      es.close();
      setTimeout(() => extras.cerrada(abrir), 1500);
    };
  };
  abrir();
  // Al desbloquear el celular la conexión suele estar muerta: se abre otra.
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; noDormir(); if (Date.now() - ultimo > 3000) abrir(); });
  // El servidor gratuito se duerme si nadie le habla: mientras haya alguien jugando, se le avisa.
  setInterval(() => { if (!document.hidden) fetch('/salud').catch(() => {}); }, 300000);
}

const qr = (url, clase = '') => { const q = qrcode(0, 'M'); q.addData(url); q.make(); return `<div class="qr ${clase}">${q.createSvgTag({ cellSize: 4, margin: 2, scalable: true })}</div>`; };
const enlace = sala => `${location.origin}/?sala=${sala}`;

const teclas = codigo => `<span class="codigo">${[...codigo].map(l => `<i>${l}</i>`).join('')}</span>`;
/** "Ana, Beto y Caro" */
const juntar = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`;
/** La cara de un jugador: su selfie hecha dibujo o su monito. */
const cara = (j, clase) => `<span class="cara ${clase || ''}" style="--c:${j.color}">${j.foto ? `<img src="/cara?sala=${e.sala}&v=${j.foto}" alt="">` : `<svg viewBox="0 0 300 300" aria-hidden="true">${monito(j.n, j.color)}</svg>`}</span>`;
