'use strict';
// Minijuegos: 25 segundos, cada quien en su celular. Todos reciben la misma semilla, así que el nivel es igual para todos.
const MW = 360, MH = 520;
const azarDe = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const TINTA = '#1D040A', CREMA = '#FFF6E2', AMBAR = '#FFC53D', ROJO = '#E3213B', MENTA = '#4CE0B3', ROSA = '#FF4DA6', AZUL = '#3FA9E0', MORADO = '#7A3FF2';
const caja = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const bola = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); };
const pinta2 = (c, relleno, borde = TINTA, ancho = 4) => { c.fillStyle = relleno; c.fill(); if (borde) { c.strokeStyle = borde; c.lineWidth = ancho; c.lineJoin = 'round'; c.stroke(); } };
const noche = (c, a = '#3A0A18', b = '#12030A') => { const g = c.createLinearGradient(0, 0, 0, MH); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, MW, MH); };

// Cada juego: toque(x, y), paso(segundos), dibuja(ctx) y puntos.
const JUEGOS = {
  pajarito(rnd) {
    const huecos = Array.from({ length: 80 }, () => 120 + rnd() * 230), HUECO = 172, SEP = 215, ANCHO = 58, X0 = 340;
    let y = 250, vy = -330, x = 0, puntos = 0, fantasma = 0, pasados = 0;
    return {
      get puntos() { return puntos; },
      toque() { vy = -390; },
      paso(dt) {
        x += 150 * dt;
        vy += 1250 * dt; y += vy * dt;
        fantasma = Math.max(0, fantasma - dt);
        const px = x + 90, n = Math.max(0, Math.floor((px - 14 - X0 - ANCHO) / SEP) + 1);
        if (n > pasados) { if (!fantasma) puntos += n - pasados; pasados = n; }
        if (fantasma) { if (y > MH - 70) { y = MH - 70; vy = 0; } y = Math.max(30, y); return; }
        const i = Math.floor((px + 14 - X0) / SEP), dentro = i >= 0 && px - 14 < X0 + i * SEP + ANCHO;
        if (y > MH - 54 || y < 8 || (dentro && Math.abs(y - huecos[i % 80]) > HUECO / 2 - 14)) {
          // Choque: revive en el siguiente hueco, pero ese tubo no cuenta.
          fantasma = 1.3; vy = -250;
          y = huecos[Math.max(0, Math.floor((px - 14 - X0 - ANCHO) / SEP) + 1) % 80];
        }
      },
      dibuja(c) {
        noche(c, '#2A0A3A', '#12030A');
        for (let k = 0; k < 14; k++) { c.fillStyle = k % 3 ? '#FFFFFF44' : '#FFC53D88'; c.fillRect((k * 97 - x * .2) % MW + (k * 97 - x * .2 < 0 ? MW : 0), 30 + k * 53 % 380, 3, 3); }
        for (let i = Math.max(0, Math.floor((x - X0) / SEP)); i < (x + MW - X0) / SEP + 1; i++) {
          const tx = X0 + i * SEP - x, h = huecos[i % 80];
          for (const [ty, th] of [[-10, h - HUECO / 2 + 10], [h + HUECO / 2, MH]]) { caja(c, tx, ty, ANCHO, th, 10); pinta2(c, MENTA); c.fillStyle = '#FFFFFF66'; c.fillRect(tx + 9, Math.max(0, ty + 8), 7, th - 16); }
        }
        c.fillStyle = '#5E0F22'; c.fillRect(0, MH - 40, MW, 40); c.fillStyle = AMBAR; c.fillRect(0, MH - 40, MW, 5);
        if (fantasma && Math.floor(fantasma * 10) % 2) return;
        c.save(); c.translate(90, y); c.rotate(Math.max(-.5, Math.min(1, vy / 600)));
        bola(c, 0, 0, 17); pinta2(c, AMBAR);
        c.beginPath(); c.moveTo(12, -3); c.lineTo(28, 3); c.lineTo(12, 9); c.closePath(); pinta2(c, ROJO, TINTA, 3);
        bola(c, 6, -6, 5); pinta2(c, '#fff', TINTA, 2); bola(c, 7, -6, 2); pinta2(c, TINTA, null);
        c.beginPath(); c.ellipse(-6, 4, 9, 6, vy < 0 ? -.6 : .3, 0, 7); pinta2(c, CREMA, TINTA, 3);
        c.restore();
      },
    };
  },

  carritos(rnd) {
    const filas = Array.from({ length: 120 }, () => { const libre = Math.floor(rnd() * 3); return [0, 1, 2].filter(l => l !== libre); });   // un solo carril libre
    const SEP = 340, X = [70, 180, 290], PY = 410, COLOR = [AZUL, MENTA, MORADO, AMBAR, ROSA];
    let carril = 1, cx = 180, dist = 0, puntos = 0, choque = 0, pasadas = 0, malas = new Set();
    const yDe = i => PY - (430 + i * SEP - dist);
    const coche = (c, x, y, color, mio) => {
      caja(c, x - 27, y - 44, 54, 88, 12); pinta2(c, color);
      caja(c, x - 19, y - (mio ? 26 : 8), 38, 26, 6); pinta2(c, '#BFE9FF', TINTA, 3);
      c.fillStyle = TINTA; for (const [dx, dy] of [[-31, -32], [23, -32], [-31, 14], [23, 14]]) c.fillRect(x + dx, y + dy, 8, 20);
      c.fillStyle = mio ? '#FFF6A0' : ROJO; c.fillRect(x - 21, y + (mio ? -46 : 38), 12, 6); c.fillRect(x + 9, y + (mio ? -46 : 38), 12, 6);
    };
    return {
      get puntos() { return puntos; },
      toque(x) { carril = Math.max(0, Math.min(2, carril + (x < MW / 2 ? -1 : 1))); },
      paso(dt) {
        choque = Math.max(0, choque - dt);
        dist += (choque ? 90 : 250 + Math.min(150, dist / 30)) * dt;
        cx += (X[carril] - cx) * Math.min(1, dt * 18);
        for (let i = pasadas; i < pasadas + 3; i++) {
          const y = yDe(i);
          if (!choque && Math.abs(y - PY) < 78 && filas[i % 120].some(l => Math.abs(X[l] - cx) < 50)) { choque = 1.1; malas.add(i); puntos = Math.max(0, puntos - 1); }
          if (y > PY + 90 && i === pasadas) { pasadas++; if (!malas.has(i) && !choque) puntos++; }
        }
      },
      dibuja(c) {
        c.fillStyle = '#2E2A33'; c.fillRect(0, 0, MW, MH);
        c.fillStyle = '#3E9B57'; c.fillRect(0, 0, 14, MH); c.fillRect(MW - 14, 0, 14, MH);
        c.fillStyle = CREMA; for (const lx of [125, 235]) for (let y = (dist % 60) - 60; y < MH; y += 60) c.fillRect(lx - 3, y, 6, 32);
        for (let i = pasadas; i < pasadas + 5; i++) { const y = yDe(i); if (y > -60 && y < MH + 60) for (const l of filas[i % 120]) coche(c, X[l], y, COLOR[(i + l) % 5], false); }
        if (!choque || Math.floor(choque * 10) % 2) coche(c, cx, PY, ROJO, true);
        if (choque > .7) { c.font = '900 40px Rubik, sans-serif'; c.textAlign = 'center'; c.fillStyle = AMBAR; c.strokeStyle = TINTA; c.lineWidth = 6; c.strokeText('¡PUM!', cx, PY - 60); c.fillText('¡PUM!', cx, PY - 60); }
        c.fillStyle = '#FFFFFF2A'; c.fillRect(MW / 2 - 1, MH - 70, 2, 70);
        c.font = '700 30px Rubik, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#FFFFFF88'; c.fillText('◀', 50, MH - 18); c.fillText('▶', MW - 50, MH - 18);
      },
    };
  },

  pinata() {
    const dulces = [];
    let t = 0, fase = 0, puntos = 0, golpe = 0, px = 180, py = 240, ultimo = -1;
    return {
      get puntos() { return puntos; },
      toque(x, y) {
        if (Math.hypot(x - px, y - py) > 70 || t - ultimo < .07) return;
        puntos++; golpe = .12; ultimo = t;
        for (let k = 0; k < 3; k++) dulces.push({ x: px, y: py, vx: (Math.random() - .5) * 320, vy: -120 - Math.random() * 200, c: [ROJO, AMBAR, MENTA, ROSA, AZUL][Math.floor(Math.random() * 5)], r: Math.random() * 7 });
      },
      paso(dt) {
        t += dt; fase += dt * (1.7 + t * .06); golpe = Math.max(0, golpe - dt);
        const a = Math.sin(fase) * .62 + Math.sin(fase * 2.3) * .16;
        px = 180 + Math.sin(a) * 250; py = -10 + Math.cos(a) * 250;
        for (const d of dulces) { d.vy += 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.r += dt * 6; }
        while (dulces.length && dulces[0].y > MH + 20) dulces.shift();
      },
      dibuja(c) {
        noche(c, '#4A0E2A', '#12030A');
        c.strokeStyle = '#FFFFFF33'; c.lineWidth = 2; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(0, 40 + k * 14); c.quadraticCurveTo(180, 90 + k * 14, MW, 40 + k * 14); if (!k) c.stroke(); }
        for (let k = 0; k < 9; k++) { c.beginPath(); const bx = 20 + k * 40, by = 40 + Math.sin(k / 8 * Math.PI) * 25; c.moveTo(bx - 12, by); c.lineTo(bx + 12, by); c.lineTo(bx, by + 22); c.closePath(); pinta2(c, [ROJO, AMBAR, MENTA, ROSA, AZUL][k % 5], null); }
        c.strokeStyle = CREMA; c.lineWidth = 4; c.beginPath(); c.moveTo(180, -10); c.lineTo(px, py); c.stroke();
        c.save(); c.translate(px, py); c.rotate(Math.sin(fase) * .5); if (golpe) c.scale(1.15, .9);
        for (let k = 0; k < 7; k++) { c.save(); c.rotate(k / 7 * Math.PI * 2); c.beginPath(); c.moveTo(-17, -30); c.lineTo(0, -78); c.lineTo(17, -30); c.closePath(); pinta2(c, [ROJO, AMBAR, MENTA, ROSA, AZUL, MORADO, CREMA][k]); bola(c, 0, -80, 5); pinta2(c, CREMA, TINTA, 2); c.restore(); }
        bola(c, 0, 0, 38); pinta2(c, golpe ? CREMA : ROSA);
        c.strokeStyle = AMBAR; c.lineWidth = 7; for (const r of [14, 27]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
        c.restore();
        for (const d of dulces) { c.save(); c.translate(d.x, d.y); c.rotate(d.r); caja(c, -9, -6, 18, 12, 4); pinta2(c, d.c, TINTA, 2); c.restore(); }
      },
    };
  },

  topos(rnd) {
    const HOYO = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => [70 + i % 3 * 110, 175 + Math.floor(i / 3) * 118]), salidas = [];
    for (let t = .3; t < 27;) { const ocupados = salidas.filter(s => s.t + s.d > t).map(s => s.h); let h = Math.floor(rnd() * 9); while (ocupados.includes(h)) h = (h + 1) % 9; salidas.push({ t, h, malo: rnd() < .2, d: Math.max(.6, 1 - t * .013), dado: 0 }); t += Math.max(.3, .5 + rnd() * .25 - t * .007); }
    let t = 0, puntos = 0;
    return {
      get puntos() { return puntos; },
      toque(x, y) {
        const h = HOYO.findIndex(([hx, hy]) => Math.abs(x - hx) < 55 && Math.abs(y - hy + 12) < 58), s = salidas.find(q => q.h === h && !q.dado && t >= q.t && t < q.t + q.d);
        if (s) { s.dado = t; puntos = Math.max(0, puntos + (s.malo ? -2 : 1)); }
      },
      paso(dt) { t += dt; },
      dibuja(c) {
        noche(c, '#3E7A3A', '#1F4A2A');
        c.font = '700 17px Rubik, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#FFFFFFCC'; c.fillText('Al topo sí · A la bomba no', 180, 70);
        HOYO.forEach(([hx, hy], h) => {
          c.beginPath(); c.ellipse(hx, hy + 24, 48, 20, 0, 0, 7); pinta2(c, '#1A0E08', '#5A3A1E', 5);
          const s = salidas.find(q => q.h === h && t >= q.t && t < q.t + q.d + .25 && (!q.dado || t < q.dado + .25));
          if (!s) return;
          const fuera = s.dado ? 1 : Math.min(1, (t - s.t) / .12, (s.t + s.d - t) / .12 + 1) , y = hy + 44 - 50 * Math.max(0, fuera);
          c.save(); c.beginPath(); c.rect(hx - 60, hy - 100, 120, 124); c.ellipse(hx, hy + 24, 45, 17, 0, 0, Math.PI); c.clip();
          if (s.malo) {
            bola(c, hx, y, 30); pinta2(c, '#26222B'); c.strokeStyle = AMBAR; c.lineWidth = 5; c.beginPath(); c.moveTo(hx + 16, y - 26); c.quadraticCurveTo(hx + 34, y - 44, hx + 26, y - 56); c.stroke(); bola(c, hx + 26, y - 58, 6); pinta2(c, ROJO, AMBAR, 3); c.fillStyle = '#FFFFFF55'; c.fillRect(hx - 18, y - 14, 8, 12);
          } else {
            bola(c, hx, y, 32); pinta2(c, '#A06A3C'); bola(c, hx, y + 10, 15); pinta2(c, '#E8C9A0', null);
            for (const dx of [-12, 12]) { bola(c, hx + dx, y - 9, 5); pinta2(c, s.dado ? '#A06A3C' : TINTA, null); if (s.dado) { c.strokeStyle = TINTA; c.lineWidth = 3; c.beginPath(); c.moveTo(hx + dx - 5, y - 14); c.lineTo(hx + dx + 5, y - 4); c.moveTo(hx + dx + 5, y - 14); c.lineTo(hx + dx - 5, y - 4); c.stroke(); } }
            bola(c, hx, y + 3, 6); pinta2(c, '#FF6F8E', TINTA, 2); c.fillStyle = '#fff'; c.fillRect(hx - 6, y + 12, 5, 8); c.fillRect(hx + 1, y + 12, 5, 8);
          }
          c.restore();
          if (s.dado) { c.font = '900 26px Rubik, sans-serif'; c.fillStyle = s.malo ? ROJO : AMBAR; c.strokeStyle = TINTA; c.lineWidth = 5; const txt = s.malo ? '−2' : '+1'; c.strokeText(txt, hx, hy - 50); c.fillText(txt, hx, hy - 50); }
        });
      },
    };
  },

  memorama(rnd) {
    const FIGURA = [
      [ROJO, 'M0 26C-44-4-26-34 0-14 26-34 44-4 0 26z'], [AMBAR, 'M0-30L9-10 31-9 14 5 20 27 0 14-20 27-14 5-31-9-9-10z'], [AZUL, 'M8-30L-18 4H-2L-8 30 18-4H2z'],
      [MENTA, 'M-6-28A29 29 0 1 0 26 14 23 23 0 0 1-6-28z'], [ROSA, 'M-8 18a10 8 0 1 1-4-6V-26L20-32V10a10 8 0 1 1-4-6V-20L-8-15z'], [MORADO, 'M0-30A30 30 0 1 0 0 30 30 30 0 1 0 0-30zM0-9A9 9 0 1 1 0 9 9 9 0 1 1 0-9z'],
    ].map(([color, d]) => ({ color, forma: new Path2D(d) }));
    let cartas, abiertas = [], espera = 0, puntos = 0, nuevo = 0;
    const repartir = () => { const m = [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]; for (let i = 11; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [m[i], m[j]] = [m[j], m[i]]; } cartas = m.map((f, i) => ({ f, x: 24 + i % 3 * 108, y: 44 + Math.floor(i / 3) * 116, ok: false, abre: 0 })); abiertas = []; };
    repartir();
    return {
      get puntos() { return puntos; },
      toque(x, y) {
        if (espera > 0 || nuevo > 0) return;
        const k = cartas.find(q => x > q.x && x < q.x + 96 && y > q.y && y < q.y + 104);
        if (!k || k.ok || abiertas.includes(k)) return;
        abiertas.push(k);
        if (abiertas.length < 2) return;
        if (abiertas[0].f === abiertas[1].f) { for (const q of abiertas) q.ok = true; abiertas = []; puntos++; if (cartas.every(q => q.ok)) nuevo = .5; } else espera = .5;
      },
      paso(dt) {
        if (espera > 0 && (espera -= dt) <= 0) abiertas = [];
        if (nuevo > 0 && (nuevo -= dt) <= 0) repartir();
        for (const q of cartas) q.abre += ((q.ok || abiertas.includes(q) ? 1 : 0) - q.abre) * Math.min(1, dt * 16);
      },
      dibuja(c) {
        noche(c);
        for (const q of cartas) {
          const ancho = Math.abs(1 - q.abre * 2), cara = q.abre > .5;
          c.save(); c.translate(q.x + 48, q.y + 52); c.scale(Math.max(.04, ancho), 1);
          caja(c, -48, -52, 96, 104, 12); pinta2(c, cara ? CREMA : '#A80F26', q.ok ? MENTA : '#E9EEF0', q.ok ? 6 : 4);
          if (cara) { c.fillStyle = FIGURA[q.f].color; c.strokeStyle = TINTA; c.lineWidth = 4; c.lineJoin = 'round'; c.stroke(FIGURA[q.f].forma); c.fill(FIGURA[q.f].forma, 'evenodd'); }
          else { bola(c, 0, 0, 22); pinta2(c, TINTA, AMBAR, 4); bola(c, 0, 0, 7); pinta2(c, AMBAR, null); }
          c.restore();
        }
      },
    };
  },
};

// ---------- la corrida en este celular ----------
let corrida = null, miniVisto = null;

function atenderMini() {
  const m = e.mini;
  if (!m || m.fin) { if (!m) miniVisto = null; return cerrarMiniAqui(); }
  if (miniVisto === m.id) return;
  miniVisto = m.id;
  if (m.resta < 9000 || !JUEGOS[m.cual]) return;   // llegó tarde: ve cómo van los demás
  if (ed) cerrarCara();
  const t0 = performance.now(), empieza = t0 + m.espera, termina = t0 + m.resta, juego = JUEGOS[m.cual](azarDe(m.semilla)), [nombre, ayuda] = MINIS[m.cual];
  const capa = $('#mini');
  capa.innerHTML = `<header><strong>${nombre}</strong><span class="reloj-mini"></span><span class="pts">0</span></header><canvas></canvas><p>${ayuda}</p>`;
  capa.hidden = false;
  document.body.classList.add('con-editor');
  const lienzo = capa.querySelector('canvas'), c = lienzo.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
  const medir = () => { const k = Math.min(innerWidth / MW, (innerHeight - 118) / MH); lienzo.style.width = `${MW * k}px`; lienzo.style.height = `${MH * k}px`; };
  medir();
  lienzo.width = MW * dpr; lienzo.height = MH * dpr;
  const yo = corrida = { id: m.id, mandado: -1, ultimoEnvio: 0, acabo: false, medir };
  addEventListener('resize', medir);
  lienzo.addEventListener('pointerdown', ev => {
    ev.preventDefault();
    const t = performance.now();
    if (t < empieza || t >= termina) return;
    const r = lienzo.getBoundingClientRect();
    juego.toque((ev.clientX - r.left) / r.width * MW, (ev.clientY - r.top) / r.height * MH);
  });
  const enviar = fin => { yo.mandado = juego.puntos; yo.ultimoEnvio = performance.now(); return mandar('/jugar/puntos', { sala, id, p: juego.puntos, fin }); };
  const acabar = () => {
    if (yo.acabo || corrida !== yo) return;
    yo.acabo = true;
    enviar(true).catch(() => setTimeout(() => enviar(true).catch(() => {}), 1200));
  };
  // Aunque el celular se bloquee y se congele el dibujo, los puntos se mandan.
  setTimeout(acabar, m.resta + 150);
  let antes = t0;
  const cuadro = t => {
    if (corrida !== yo) return;
    const dt = Math.min(.05, (t - antes) / 1000);
    antes = t;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (t >= empieza && t < termina) juego.paso(dt);
    juego.dibuja(c);
    const letrero = (txt, tam) => { c.fillStyle = '#12030ACC'; c.fillRect(0, 0, MW, MH); c.font = `400 ${tam}px Limelight, Georgia, serif`; c.textAlign = 'center'; c.fillStyle = AMBAR; c.fillText(txt, MW / 2, MH / 2 + tam / 3); };
    if (t < empieza) letrero(Math.ceil((empieza - t) / 1000), 150);
    else if (t >= termina) { letrero('¡Tiempo!', 64); acabar(); }
    else if (juego.puntos !== yo.mandado && t - yo.ultimoEnvio > 1500) enviar(false).catch(() => {});
    capa.querySelector('.pts').textContent = juego.puntos;
    capa.querySelector('.reloj-mini').textContent = t < empieza ? '¿Listos?' : `${Math.max(0, Math.ceil((termina - t) / 1000))} s`;
    if (t < termina + 400) requestAnimationFrame(cuadro);
  };
  requestAnimationFrame(cuadro);
}

function cerrarMiniAqui() {
  if (!corrida) return;
  removeEventListener('resize', corrida.medir);
  corrida = null;
  $('#mini').hidden = true;
  $('#mini').innerHTML = '';
  document.body.classList.remove('con-editor');
}
