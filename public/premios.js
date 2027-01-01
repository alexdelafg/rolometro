'use strict';
// La imagen del final (ganador y premios) para mandarla por WhatsApp o subirla a Instagram.
// Se dibuja en el celular en cuanto acaba la partida, para que al tocar "Compartir" ya esté lista.
let fotoPremios = null, urlPremios = '', llavePremios = '';

const cargarImg = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const caraImg = j => cargarImg(j.foto ? `/cara?sala=${e.sala}&v=${j.foto}`
  : `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="300" height="300"><rect width="300" height="300" fill="${j.color}"/>${monito(j.n, j.color)}</svg>`)}`);

function redondo(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function ponCara(c, img, j, x, y, t) {
  c.save(); redondo(c, x, y, t, t, t * .26); c.fillStyle = j.color; c.fill(); c.clip();
  if (img) c.drawImage(img, x, y, t, t);
  c.restore();
  redondo(c, x, y, t, t, t * .26); c.lineWidth = Math.max(4, t * .05); c.strokeStyle = '#FFF6E2'; c.stroke();
}
/** Escribe encogiendo la letra hasta que quepa. */
function cabe(c, txt, x, y, ancho, tam, fuente) {
  do { c.font = `${fuente.split('|')[0]} ${tam}px ${fuente.split('|')[1]}`; tam -= 4; } while (c.measureText(txt).width > ancho && tam > 24);
  c.fillText(txt, x, y);
}

async function prepararPremios() {
  const llave = `${e.sala}:${e.ronda}:${e.ganadores.join(',')}:${(e.premios || []).map(p => p.clave + p.n).join(',')}:${e.jugadores.map(j => j.foto || '').join(',')}`;
  if (llave === llavePremios) return;
  llavePremios = llave;
  const estado = e, de = n => estado.jugadores.find(j => j.n === n);
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const ganan = estado.ganadores.map(de).filter(Boolean).slice(0, 3), premios = (estado.premios || []).filter(p => de(p.n));
  const fotos = new Map(await Promise.all([...new Set(ganan.concat(premios.map(p => de(p.n))))].map(async j => [j.n, await caraImg(j)])));
  const W = 1080, H = 1920, l = document.createElement('canvas'), c = l.getContext('2d');
  l.width = W; l.height = H;
  const fondo = c.createRadialGradient(W / 2, 0, 0, W / 2, 0, H * .9);
  fondo.addColorStop(0, '#8C1630'); fondo.addColorStop(.5, '#4A0A1A'); fondo.addColorStop(1, '#1D040A');
  c.fillStyle = fondo; c.fillRect(0, 0, W, H);
  // marco de focos
  c.fillStyle = '#FFC53D';
  for (let x = 60; x <= W - 60; x += 64) for (const y of [52, H - 52]) { c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); }
  for (let y = 116; y <= H - 116; y += 64) for (const x of [60, W - 60]) { c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); }

  c.textAlign = 'center';
  c.shadowColor = '#FF7A3D'; c.shadowBlur = 40; c.fillStyle = '#FFE2A6';
  c.font = "400 170px Yellowtail, 'Brush Script MT', cursive"; c.fillText('Rolómetro', W / 2, 260);
  c.shadowBlur = 0;
  // quién ganó
  const t = ganan.length > 1 ? 230 : 320, x0 = W / 2 - (ganan.length * t + (ganan.length - 1) * 40) / 2;
  ganan.forEach((j, i) => ponCara(c, fotos.get(j.n), j, x0 + i * (t + 40), 350, t));
  let y = 350 + t + 80;
  c.fillStyle = '#FFF1D6'; c.font = '700 46px Rubik, sans-serif'; c.fillText(ganan.length > 1 ? 'La partida es de' : 'La partida es de', W / 2, y);
  y += 130;
  c.shadowColor = '#FFB020'; c.shadowBlur = 36; c.fillStyle = '#FFC53D';
  cabe(c, juntar(ganan.map(j => j.nombre)), W / 2, y, W - 200, 150, "400|Yellowtail, 'Brush Script MT', cursive");
  c.shadowBlur = 0;
  // los premios
  y += 90;
  const alto = Math.min(176, (H - 190 - y) / Math.max(1, premios.length));
  for (const p of premios) {
    const j = de(p.n);
    redondo(c, 110, y, W - 220, alto - 22, 18); c.fillStyle = '#FFF6E2'; c.fill();
    const cy = y + (alto - 22) / 2;
    c.textAlign = 'left'; c.fillStyle = '#2A0810';
    c.font = `${Math.round(alto * .42)}px serif`; c.fillText(PREMIOS[p.clave], 136, cy + alto * .15);
    ponCara(c, fotos.get(j.n), j, 240, cy - alto * .32, alto * .64);
    const tx = 240 + alto * .64 + 30;
    cabe(c, p.titulo, tx, cy - 6, W - 140 - tx, Math.round(alto * .34), '400|Limelight, Georgia, serif');
    c.fillStyle = '#8A2A3C';
    cabe(c, `${j.nombre} · ${p.dato}`, tx, cy + alto * .25, W - 140 - tx, Math.round(alto * .23), '700|Rubik, sans-serif');
    y += alto;
  }
  c.textAlign = 'center'; c.fillStyle = '#F2B9A8'; c.font = '700 40px Rubik, sans-serif';
  c.fillText('Juega en rolometro.onrender.com/hola', W / 2, H - 110);

  const blob = await new Promise(ok => l.toBlob(ok, 'image/jpeg', .9));
  if (!blob || llave !== llavePremios) return;
  if (urlPremios) URL.revokeObjectURL(urlPremios);
  fotoPremios = blob; urlPremios = URL.createObjectURL(blob);
  if (e.fase === 'final') pintar(e);
}

async function compartirPremios() {
  if (!fotoPremios) return aviso('Un segundo: se está dibujando la imagen.');
  const archivo = new File([fotoPremios], 'rolometro.jpg', { type: 'image/jpeg' });
  if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo], text: 'Así quedó el Rolómetro. Juega en rolometro.onrender.com/hola' }); } catch (_) { /* cerró el menú */ }
    return;
  }
  // Sin menú de compartir (computadoras, navegadores viejos): se descarga.
  const a = document.createElement('a');
  a.href = urlPremios; a.download = archivo.name;
  document.body.appendChild(a); a.click(); a.remove();
  aviso('Se guardó la imagen. Mándala desde tus fotos.');
}
