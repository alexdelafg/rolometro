'use strict';
// Minijuegos: 25 segundos, cada quien en su celular. Todos reciben la misma semilla, así que el nivel es igual para todos.
const MW = 360, MH = 520;
const azarDe = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const TINTA = '#1D040A', CREMA = '#FFF6E2', AMBAR = '#FFC53D', ROJO = '#E3213B', MENTA = '#4CE0B3', ROSA = '#FF4DA6', AZUL = '#3FA9E0', MORADO = '#7A3FF2';
const caja = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const bola = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); };
const pinta2 = (c, relleno, borde = TINTA, ancho = 4) => { c.fillStyle = relleno; c.fill(); if (borde) { c.strokeStyle = borde; c.lineWidth = ancho; c.lineJoin = 'round'; c.stroke(); } };
const lucero = (c, x, y, r, giro = 0) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = giro + Math.PI * (i / 5 - .5), k = i % 2 ? r * .45 : r; c.lineTo(x + k * Math.cos(a), y + k * Math.sin(a)); } c.closePath(); pinta2(c, '#FFD84A', TINTA, 3); };
/** Letreritos que suben y se borran: "+3", "¡Racha!"... */
const avisos = () => {
  const l = [];
  return {
    di(txt, x, y, color = AMBAR) { l.push({ txt, x, y, t: 0, color }); },
    paso(dt) { for (const a of l) a.t += dt; while (l.length && l[0].t > .8) l.shift(); },
    dibuja(c) { c.font = '900 26px Rubik, sans-serif'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = TINTA; for (const a of l) { c.globalAlpha = Math.min(1, (0.8 - a.t) * 4); c.fillStyle = a.color; c.strokeText(a.txt, a.x, a.y - a.t * 50); c.fillText(a.txt, a.x, a.y - a.t * 50); } c.globalAlpha = 1; },
  };
};
const noche = (c, a = '#3A0A18', b = '#12030A') => { const g = c.createLinearGradient(0, 0, 0, MH); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, MW, MH); };

// Cada juego: toque(x, y), paso(segundos), dibuja(ctx) y puntos.
const JUEGOS = {
  pajarito(rnd) {
    const huecos = Array.from({ length: 80 }, () => 120 + rnd() * 230), SEP = 215, ANCHO = 58, X0 = 340, letreros = avisos();
    const hueco = i => 172 - Math.min(40, i * 2.5);   // cada tubo, un poco más cerrado
    const premios = huecos.map((h, i) => ({ y: rnd() < .65 ? 90 + rnd() * 310 : 0, ya: false }));   // entre tubo y tubo
    let y = 250, vy = -330, x = 0, t = 0, puntos = 0, fantasma = 0, pasados = 0;
    return {
      get puntos() { return puntos; },
      toque() { vy = -390; },
      paso(dt) {
        t += dt; x += (150 + Math.min(70, t * 3.2)) * dt; letreros.paso(dt);
        vy += 1250 * dt; y += vy * dt;
        fantasma = Math.max(0, fantasma - dt);
        const px = x + 90, n = Math.max(0, Math.floor((px - 14 - X0 - ANCHO) / SEP) + 1);
        if (n > pasados) { if (!fantasma) puntos += n - pasados; pasados = n; }
        if (fantasma) { if (y > MH - 70) { y = MH - 70; vy = 0; } y = Math.max(30, y); return; }
        const k = Math.floor((px - X0) / SEP), pr = premios[k % 80];
        if (k >= 0 && pr.y && !pr.ya && Math.hypot(X0 + k * SEP + ANCHO / 2 + SEP / 2 - px, pr.y - y) < 30) { pr.ya = true; puntos += 3; letreros.di('+3', 90, y - 24); }
        const i = Math.floor((px + 14 - X0) / SEP), dentro = i >= 0 && px - 14 < X0 + i * SEP + ANCHO;
        if (y > MH - 54 || y < 8 || (dentro && Math.abs(y - huecos[i % 80]) > hueco(i) / 2 - 14)) {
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
          if (premios[i % 80].y && !premios[i % 80].ya) lucero(c, tx + ANCHO / 2 + SEP / 2, premios[i % 80].y, 15, x / 60);
          for (const [ty, th] of [[-10, h - hueco(i) / 2 + 10], [h + hueco(i) / 2, MH]]) { caja(c, tx, ty, ANCHO, th, 10); pinta2(c, MENTA); c.fillStyle = '#FFFFFF66'; c.fillRect(tx + 9, Math.max(0, ty + 8), 7, th - 16); }
        }
        c.fillStyle = '#5E0F22'; c.fillRect(0, MH - 40, MW, 40); c.fillStyle = AMBAR; c.fillRect(0, MH - 40, MW, 5);
        letreros.dibuja(c);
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
    const SEP = 340, X = [70, 180, 290], PY = 410, COLOR = [AZUL, MENTA, MORADO, AMBAR, ROSA], letreros = avisos();
    const premios = filas.map(() => ({ l: rnd() < .7 ? Math.floor(rnd() * 3) : -1, ya: false }));   // a medio camino antes de cada fila
    let carril = 1, cx = 180, dist = 0, puntos = 0, choque = 0, pasadas = 0, racha = 0, malas = new Set();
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
        dist += (choque ? 90 : 250 + Math.min(190, dist / 28)) * dt; letreros.paso(dt);
        cx += (X[carril] - cx) * Math.min(1, dt * 18);
        for (let i = pasadas; i < pasadas + 3; i++) {
          const y = yDe(i);
          if (!choque && Math.abs(y - PY) < 78 && filas[i % 120].some(l => Math.abs(X[l] - cx) < 50)) { choque = 1.1; malas.add(i); puntos = Math.max(0, puntos - 1); racha = 0; }
          const pr = premios[i % 120];
          if (!choque && pr.l >= 0 && !pr.ya && Math.abs(y - SEP / 2 - PY) < 50 && Math.abs(X[pr.l] - cx) < 42) { pr.ya = true; puntos += 2; letreros.di('+2', cx, PY - 60); }
          // Cinco filas limpias seguidas: desde ahí cada fila vale doble.
          if (y > PY + 90 && i === pasadas) { pasadas++; if (!malas.has(i) && !choque) { racha++; puntos += racha > 5 ? 2 : 1; if (racha === 5) letreros.di('¡Racha! x2', 180, 200, MENTA); } }
        }
      },
      dibuja(c) {
        c.fillStyle = '#2E2A33'; c.fillRect(0, 0, MW, MH);
        c.fillStyle = '#3E9B57'; c.fillRect(0, 0, 14, MH); c.fillRect(MW - 14, 0, 14, MH);
        c.fillStyle = CREMA; for (const lx of [125, 235]) for (let y = (dist % 60) - 60; y < MH; y += 60) c.fillRect(lx - 3, y, 6, 32);
        for (let i = pasadas; i < pasadas + 5; i++) { const y = yDe(i), pr = premios[i % 120]; if (pr.l >= 0 && !pr.ya && y - SEP / 2 > -30 && y - SEP / 2 < MH) lucero(c, X[pr.l], y - SEP / 2, 17, dist / 90); if (y > -60 && y < MH + 60) for (const l of filas[i % 120]) coche(c, X[l], y, COLOR[(i + l) % 5], false); }
        letreros.dibuja(c);
        if (racha >= 5) { c.font = '900 20px Rubik, sans-serif'; c.textAlign = 'left'; c.fillStyle = MENTA; c.fillText('x2', 22, 30); }
        if (!choque || Math.floor(choque * 10) % 2) coche(c, cx, PY, ROJO, true);
        if (choque > .7) { c.font = '900 40px Rubik, sans-serif'; c.textAlign = 'center'; c.fillStyle = AMBAR; c.strokeStyle = TINTA; c.lineWidth = 6; c.strokeText('¡PUM!', cx, PY - 60); c.fillText('¡PUM!', cx, PY - 60); }
        c.fillStyle = '#FFFFFF2A'; c.fillRect(MW / 2 - 1, MH - 70, 2, 70);
        c.font = '700 30px Rubik, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#FFFFFF88'; c.fillText('◀', 50, MH - 18); c.fillText('▶', MW - 50, MH - 18);
      },
    };
  },

  pinata(rnd) {
    const dulces = [], letreros = avisos();
    // Cada 3 segundos cae un dulce dorado: vale 5, pero hay que soltar la piñata para alcanzarlo.
    const dorados = Array.from({ length: 9 }, (_, i) => ({ t: 2 + i * 2.7 + rnd(), x: 40 + rnd() * 280, ya: false }));
    const yDorado = d => 330 + (t - d.t) * 150;
    let t = 0, fase = 0, puntos = 0, golpe = 0, px = 180, py = 240, ultimo = -1;
    return {
      get puntos() { return puntos; },
      toque(x, y) {
        const d = dorados.find(q => !q.ya && t >= q.t && Math.hypot(x - q.x, y - yDorado(q)) < 38);
        if (d) { d.ya = true; puntos += 5; return letreros.di('+5', d.x, yDorado(d) - 20); }
        if (Math.hypot(x - px, y - py) > 60 || t - ultimo < .07) return;
        puntos++; golpe = .12; ultimo = t;
        for (let k = 0; k < 3; k++) dulces.push({ x: px, y: py, vx: (Math.random() - .5) * 320, vy: -120 - Math.random() * 200, c: [ROJO, AMBAR, MENTA, ROSA, AZUL][Math.floor(Math.random() * 5)], r: Math.random() * 7 });
      },
      paso(dt) {
        t += dt; fase += dt * (1.8 + t * .1); golpe = Math.max(0, golpe - dt); letreros.paso(dt);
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
        for (const d of dorados) if (!d.ya && t >= d.t && yDorado(d) < MH + 30) lucero(c, d.x, yDorado(d), 24, t * 3);
        letreros.dibuja(c);
      },
    };
  },

  topos(rnd) {
    const HOYO = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => [70 + i % 3 * 110, 175 + Math.floor(i / 3) * 118]), salidas = [];
    for (let t = .3; t < 27;) { const ocupados = salidas.filter(s => s.t + s.d > t).map(s => s.h); let h = Math.floor(rnd() * 9); while (ocupados.includes(h)) h = (h + 1) % 9; const tipo = rnd(), oro = tipo > .86; salidas.push({ t, h, malo: tipo < .24, oro, d: oro ? .55 : Math.max(.55, 1 - t * .016), dado: 0 }); t += Math.max(.26, .5 + rnd() * .25 - t * .009); }
    let t = 0, puntos = 0;
    return {
      get puntos() { return puntos; },
      toque(x, y) {
        const h = HOYO.findIndex(([hx, hy]) => Math.abs(x - hx) < 55 && Math.abs(y - hy + 12) < 58), s = salidas.find(q => q.h === h && !q.dado && t >= q.t && t < q.t + q.d);
        if (s) { s.dado = t; puntos = Math.max(0, puntos + (s.malo ? -2 : s.oro ? 3 : 1)); }
      },
      paso(dt) { t += dt; },
      dibuja(c) {
        noche(c, '#3E7A3A', '#1F4A2A');
        c.font = '700 17px Rubik, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#FFFFFFCC'; c.fillText('Topo +1 · Topo dorado +3 · Bomba −2', 180, 70);
        HOYO.forEach(([hx, hy], h) => {
          c.beginPath(); c.ellipse(hx, hy + 24, 48, 20, 0, 0, 7); pinta2(c, '#1A0E08', '#5A3A1E', 5);
          const s = salidas.find(q => q.h === h && t >= q.t && t < q.t + q.d + .25 && (!q.dado || t < q.dado + .25));
          if (!s) return;
          const fuera = s.dado ? 1 : Math.min(1, (t - s.t) / .12, (s.t + s.d - t) / .12 + 1) , y = hy + 44 - 50 * Math.max(0, fuera);
          c.save(); c.beginPath(); c.rect(hx - 60, hy - 100, 120, 124); c.ellipse(hx, hy + 24, 45, 17, 0, 0, Math.PI); c.clip();
          if (s.malo) {
            bola(c, hx, y, 30); pinta2(c, '#26222B'); c.strokeStyle = AMBAR; c.lineWidth = 5; c.beginPath(); c.moveTo(hx + 16, y - 26); c.quadraticCurveTo(hx + 34, y - 44, hx + 26, y - 56); c.stroke(); bola(c, hx + 26, y - 58, 6); pinta2(c, ROJO, AMBAR, 3); c.fillStyle = '#FFFFFF55'; c.fillRect(hx - 18, y - 14, 8, 12);
          } else {
            bola(c, hx, y, 32); pinta2(c, s.oro ? '#FFC53D' : '#A06A3C'); bola(c, hx, y + 10, 15); pinta2(c, '#E8C9A0', null);
            for (const dx of [-12, 12]) { bola(c, hx + dx, y - 9, 5); pinta2(c, s.dado ? (s.oro ? '#FFC53D' : '#A06A3C') : TINTA, null); if (s.dado) { c.strokeStyle = TINTA; c.lineWidth = 3; c.beginPath(); c.moveTo(hx + dx - 5, y - 14); c.lineTo(hx + dx + 5, y - 4); c.moveTo(hx + dx + 5, y - 14); c.lineTo(hx + dx - 5, y - 4); c.stroke(); } }
            bola(c, hx, y + 3, 6); pinta2(c, '#FF6F8E', TINTA, 2); c.fillStyle = '#fff'; c.fillRect(hx - 6, y + 12, 5, 8); c.fillRect(hx + 1, y + 12, 5, 8);
          }
          c.restore();
          if (s.dado) { c.font = '900 26px Rubik, sans-serif'; c.fillStyle = s.malo ? ROJO : AMBAR; c.strokeStyle = TINTA; c.lineWidth = 5; const txt = s.malo ? '−2' : s.oro ? '+3' : '+1'; c.strokeText(txt, hx, hy - 50); c.fillText(txt, hx, hy - 50); }
        });
      },
    };
  },

  memorama(rnd) {
    const FIGURA = [
      [ROJO, 'M0 26C-44-4-26-34 0-14 26-34 44-4 0 26z'], [AMBAR, 'M0-30L9-10 31-9 14 5 20 27 0 14-20 27-14 5-31-9-9-10z'], [AZUL, 'M8-30L-18 4H-2L-8 30 18-4H2z'],
      [MENTA, 'M-6-28A29 29 0 1 0 26 14 23 23 0 0 1-6-28z'], [ROSA, 'M-8 18a10 8 0 1 1-4-6V-26L20-32V10a10 8 0 1 1-4-6V-20L-8-15z'], [MORADO, 'M0-30A30 30 0 1 0 0 30 30 30 0 1 0 0-30zM0-9A9 9 0 1 1 0 9 9 9 0 1 1 0-9z'],
    ].map(([color, d]) => ({ color, forma: new Path2D(d) }));
    const letreros = avisos();
    let cartas, abiertas = [], espera = 0, puntos = 0, nuevo = 0, racha = 0;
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
        if (abiertas[0].f !== abiertas[1].f) { espera = .5; racha = 0; return; }
        // Par a la primera después de otro par: vale doble. Tablero completo: 3 más.
        for (const q of abiertas) q.ok = true;
        abiertas = []; racha++; puntos += racha > 1 ? 2 : 1;
        letreros.di(racha > 1 ? '¡Seguidos! +2' : '+1', k.x + 48, k.y + 30);
        if (cartas.every(q => q.ok)) { nuevo = .5; puntos += 3; letreros.di('¡Tablero! +3', 180, 260, MENTA); }
      },
      paso(dt) {
        letreros.paso(dt);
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
        letreros.dibuja(c);
      },
    };
  },
  // Beer pong: el duelo de la racha. Un toque fija la puntería y otro la fuerza.
  // Avanza a pasos fijos y anota en cuál cayó cada toque: así la tele repite la jugada idéntica y todos la ven en vivo.
  vasos(rnd) {
    const BX = 180, BY = 462, R = 32, ALTO = 62, AMP = .6, D0 = 190, D1 = 430, PASO = 1 / 120, VUELO = .5, PAUSA = .4, K = .5, letreros = avisos();
    const vaiven = u => { const k = u % 2; return k < 1 ? k : 2 - k; };   // va y viene entre 0 y 1
    let puntos = 0, fase = 'apunta', reloj = 0, ang = 0, dist = D0, vel = 1, seguidos = 0, tiro = null, vasos = [], n = 0, resto = 0, ultimo = -1;
    const acomoda = () => { vasos = [{ x: 75 + rnd() * 70, y: 95 + rnd() * 130, ya: 0 }, { x: 215 + rnd() * 70, y: 95 + rnd() * 130, ya: 0 }]; };
    acomoda();
    // De la mesa vista desde arriba a la pantalla, en perspectiva: lo lejano queda más chico y más arriba.
    const ver = (x, y, z) => { const d = (BY - y) / 422, s = 1 / (1 + K * d); return { x: 180 + (x - 180) * s, y: 474 - 318 * d * (1 + K) / (1 + K * d) - (z || 0) * s * .85, s }; };
    const toca = () => {
      if (fase === 'apunta') { fase = 'fuerza'; reloj = 0; return true; }
      if (fase !== 'fuerza') return false;
      const x = BX + Math.sin(ang) * dist, y = BY - Math.cos(ang) * dist;
      const m = vasos.filter(v => !v.ya).map(v => ({ v, d: Math.hypot(v.x - x, v.y - y) })).sort((a, b) => a.d - b.d)[0];
      tiro = { x, y, v: m ? m.v : null, d: m ? m.d : 999, que: m && m.d < 28 ? 'entra' : m && m.d < R + 13 ? 'orilla' : 'fuera' };
      fase = 'vuela'; reloj = 0;
      return true;
    };
    const paso1 = () => {
      n++; reloj += PASO; letreros.paso(PASO);
      for (const v of vasos) if (v.ya) v.ya += PASO;
      if (fase === 'apunta') ang = (vaiven(reloj * vel / 1.5 + .5) * 2 - 1) * AMP;
      else if (fase === 'fuerza') dist = D0 + vaiven(reloj * vel) * (D1 - D0);
      else if (fase === 'vuela' && reloj >= VUELO) {
        const p = tiro.v && ver(tiro.v.x, tiro.v.y, ALTO + 34);
        if (tiro.que === 'entra') {
          seguidos++;
          const g = (tiro.d < 9 ? 3 : 2) + (seguidos > 1 ? 1 : 0);
          puntos += g; tiro.v.ya = PASO; vel = Math.min(1.6, vel + .07);
          letreros.di(`${seguidos > 1 ? '¡Racha! ' : tiro.d < 9 ? '¡Limpia! ' : ''}+${g}`, p.x, p.y);
          if (vasos.every(v => v.ya)) { puntos += 2; letreros.di('¡Mesa limpia! +2', MW / 2, 330, MENTA); }
        } else {
          seguidos = 0;
          if (tiro.que === 'orilla') { puntos++; letreros.di('¡Casi! +1', p.x, p.y, CREMA); }   // pegó en la orilla del vaso
        }
        fase = 'pausa'; reloj = 0;
      } else if (fase === 'pausa' && reloj >= PAUSA) {
        fase = 'apunta'; reloj = 0;
        if (vasos.every(v => v.ya)) acomoda();
      }
    };
    const ovalo = (c, x, y, rx, ry, a, b, alReves) => c.ellipse(x, y, rx, ry, 0, a === undefined ? 0 : a, b === undefined ? 7 : b, !!alReves);
    const vaso = (c, v) => {
      const p = ver(v.x, v.y), s = p.s * 1.15, r1 = R * s, r0 = r1 * .64, h = ALTO * s * .85, e1 = r1 * .4, e0 = r0 * .4, X = p.x, Y = p.y;
      c.globalAlpha = v.ya > .5 ? Math.max(0, 1 - (v.ya - .5) / .3) : 1;
      c.fillStyle = '#00000055'; c.beginPath(); ovalo(c, X + r0 * .45, Y + e0 * .25, r1 * 1.05, e0 * 1.35); c.fill();
      const g = c.createLinearGradient(X - r1, 0, X + r1, 0);
      g.addColorStop(0, '#860D20'); g.addColorStop(.3, '#F23C53'); g.addColorStop(.55, '#D81B35'); g.addColorStop(1, '#6E0919');
      c.beginPath(); c.moveTo(X - r1, Y - h); c.lineTo(X - r0, Y); ovalo(c, X, Y, r0, e0, Math.PI, 0, true); c.lineTo(X + r1, Y - h); c.closePath();
      c.fillStyle = g; c.fill(); c.strokeStyle = TINTA; c.lineWidth = 2.5; c.lineJoin = 'round'; c.stroke();
      c.strokeStyle = '#4A06124D'; c.lineWidth = 1.6;
      for (const f of [.3, .55, .78]) { c.beginPath(); ovalo(c, X, Y - h * f, r0 + (r1 - r0) * f, e0 + (e1 - e0) * f, 0, Math.PI); c.stroke(); }
      c.beginPath(); ovalo(c, X, Y - h, r1, e1); c.fillStyle = '#FFF6E2'; c.fill(); c.strokeStyle = TINTA; c.lineWidth = 2.5; c.stroke();
      c.beginPath(); ovalo(c, X, Y - h + e1 * .22, r1 * .8, e1 * .68); c.fillStyle = '#E9A21A'; c.fill();
      c.beginPath(); ovalo(c, X - r1 * .2, Y - h + e1 * .1, r1 * .42, e1 * .3); c.fillStyle = '#FFE9B0'; c.fill();
      if (v.ya) { c.beginPath(); ovalo(c, X, Y - h + e1 * .2, 11 * s, 7 * s); c.fillStyle = '#FFFFFF'; c.fill(); c.strokeStyle = TINTA; c.lineWidth = 1.5; c.stroke(); }   // la pelota adentro
      c.globalAlpha = 1;
    };
    const pelota = (c, x, y, z) => {
      const q = ver(x, y, 0), p = ver(x, y, z), r = 13 * p.s;
      c.fillStyle = '#00000050'; c.beginPath(); ovalo(c, q.x, q.y, r * 1.05, r * .42); c.fill();
      const g = c.createRadialGradient(p.x - r * .35, p.y - r * .4, r * .1, p.x, p.y, r);
      g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#EBD9B4');
      bola(c, p.x, p.y, r); c.fillStyle = g; c.fill(); c.strokeStyle = TINTA; c.lineWidth = 2.2; c.stroke();
    };
    return {
      get puntos() { return puntos; },
      /** Regresa en qué paso cayó el toque (o nada si no contó). */
      toque() { if (n === ultimo || !toca()) return; ultimo = n; return n; },
      paso(dt) { resto += dt; while (resto >= PASO) { resto -= PASO; paso1(); } },
      /** Para quien mira: repite los toques de otro celular hasta cierto paso. */
      repite(lista, hasta) { while (n < hasta) { if (lista.indexOf(n) >= 0) toca(); paso1(); } },
      dibuja(c, deLejos) {
        noche(c, '#4A0E1F', '#14040A');
        c.strokeStyle = '#FFF6E255'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 12); c.quadraticCurveTo(MW / 2, 52, MW, 12); c.stroke();
        for (let i = 0; i < 9; i++) { const u = (i + .5) / 9; bola(c, u * MW, 12 + 40 * u * (1 - u) * 2 + 7, 6.5); pinta2(c, [AMBAR, ROSA, MENTA][i % 3], TINTA, 2); }
        // la mesa, con su canto
        const a = ver(14, BY + 26), b = ver(346, BY + 26), d2 = ver(346, 28), d1 = ver(14, 28);
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(b.x, b.y + 18); c.lineTo(a.x, a.y + 18); c.closePath(); pinta2(c, '#0A3B2A', TINTA, 3);
        const felpa = c.createLinearGradient(0, d1.y, 0, a.y); felpa.addColorStop(0, '#0E5139'); felpa.addColorStop(1, '#1B8A60');
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(d2.x, d2.y); c.lineTo(d1.x, d1.y); c.closePath(); pinta2(c, felpa, AMBAR, 5);
        c.strokeStyle = '#FFFFFF24'; c.lineWidth = 2;
        for (const y of [120, 205, 290, 375]) { const p = ver(30, y), q = ver(330, y); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); }
        const sx = Math.sin(ang), sy = -Math.cos(ang);
        if (fase === 'apunta' || fase === 'fuerza') {
          c.globalAlpha = fase === 'apunta' ? .95 : .45;
          for (let q = 36; q <= D1 + 6; q += 24) { const p = ver(BX + sx * q, BY + sy * q); c.beginPath(); ovalo(c, p.x, p.y, 4.2 * p.s, 2.4 * p.s); c.fillStyle = CREMA; c.fill(); }
          c.globalAlpha = 1;
        }
        for (const v of vasos.slice().sort((p, q) => p.y - q.y)) if (v.ya < .8) vaso(c, v);
        if (fase === 'fuerza') {
          // el aro marca dónde va a caer, a la altura de la boca del vaso
          const x = BX + sx * dist, y = BY + sy * dist, p = ver(x, y, ALTO * 1.15), q = ver(x, y, 0);
          c.strokeStyle = '#FFF6E266'; c.lineWidth = 2; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(p.x, p.y); c.stroke();
          c.beginPath(); ovalo(c, p.x, p.y, 30 * p.s, 30 * p.s * .4); c.fillStyle = '#FFFFFF40'; c.fill(); c.strokeStyle = AMBAR; c.lineWidth = 4.5; c.stroke();
        }
        if (fase === 'vuela') {
          const u = Math.min(1, reloj / VUELO), fin = tiro.que === 'fuera' ? 0 : ALTO * 1.15;
          pelota(c, BX + (tiro.x - BX) * u, BY + (tiro.y - BY) * u, 14 + (fin - 14) * u + 680 * u * (1 - u));
        } else if (fase === 'pausa' && tiro) {
          const w = Math.min(1, reloj / PAUSA);
          if (tiro.que === 'entra') {
            // salpica
            for (let i = 0; i < 5; i++) { const g = (i - 2) * .55, p = ver(tiro.v.x + Math.sin(g) * 34 * w, tiro.v.y, ALTO + 70 * w - 95 * w * w + i % 2 * 8); bola(c, p.x, p.y, 3.4 * p.s * (1.2 - w)); pinta2(c, '#F7B733', TINTA, 1.5); }
          } else if (tiro.que === 'orilla') {
            const dx = tiro.x - tiro.v.x, dy = tiro.y - tiro.v.y, l = Math.hypot(dx, dy) || 1;
            pelota(c, tiro.x + dx / l * 60 * w, tiro.y + dy / l * 60 * w, Math.max(0, ALTO + 60 * w - 122 * w * w));
          } else pelota(c, tiro.x + sx * 48 * w, tiro.y + sy * 48 * w, 100 * w * (1 - w));
        } else pelota(c, BX, BY, 14);
        letreros.dibuja(c);
        if (!deLejos) {
          c.font = '900 21px Rubik, sans-serif'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = TINTA; c.fillStyle = AMBAR;
          const txt = fase === 'apunta' ? 'TOCA PARA APUNTAR' : fase === 'fuerza' ? 'TOCA PARA LA FUERZA' : '';
          c.strokeText(txt, MW / 2, 104); c.fillText(txt, MW / 2, 104);
        }
      },
    };
  },
};

// ---------- el duelo en vivo: la tele (y el celular de quien mira) repite los toques de cada quien ----------
const COLCHON = 60;   // pasos de retraso (medio segundo) para que alcancen a llegar los toques
let vivo = null;
function atenderDuelo() {
  const m = e.mini;
  if (!m || !m.duelo || m.fin) { vivo = null; return; }
  if (!vivo || vivo.id !== m.id) {
    const t0 = performance.now(), v = vivo = { id: m.id, semilla: m.semilla, inicio: t0 + m.espera, tope: Math.round((m.resta - m.espera) * .12), lados: {} };
    [m.duelo.de, m.duelo.a].forEach(n => { v.lados[n] = { tiros: [], juego: JUEGOS.vasos(azarDe(m.semilla)), paso: 0 }; });
    const cuadro = t => {
      if (vivo !== v) return;
      const hasta = Math.min(v.tope, Math.floor((t - v.inicio) * .12) - COLCHON);
      const lienzos = document.querySelectorAll('canvas[data-duelo]');
      for (let i = 0; i < lienzos.length; i++) {
        const lz = lienzos[i], l = v.lados[lz.getAttribute('data-duelo')];
        if (!l) continue;
        if (hasta > l.paso) { l.juego.repite(l.tiros, hasta); l.paso = hasta; }
        const c = lz.getContext('2d');
        c.setTransform(lz.width / MW, 0, 0, lz.height / MH, 0, 0);
        l.juego.dibuja(c, true);
        c.textAlign = 'center'; c.lineWidth = 7; c.lineJoin = 'round'; c.strokeStyle = TINTA; c.fillStyle = AMBAR;
        const falta = Math.ceil((v.inicio - t) / 1000);
        c.font = falta > 0 ? '400 44px Limelight, Georgia, serif' : '900 64px Rubik, sans-serif';
        const txt = falta > 0 ? '¿Listos?' : String(l.juego.puntos);
        c.strokeText(txt, MW / 2, 118); c.fillText(txt, MW / 2, 118);
      }
      requestAnimationFrame(cuadro);
    };
    requestAnimationFrame(cuadro);
  }
  // Lo que ya guardó el servidor, por si esta pantalla llegó tarde o se perdió algún aviso.
  for (const n in m.tiros) m.tiros[n].forEach(k => tiroVivo({ id: m.id, n: +n, k }));
}
function tiroVivo(d) {
  const l = vivo && vivo.id === d.id && vivo.lados[d.n];
  if (!l || l.tiros.indexOf(d.k) >= 0) return;
  l.tiros.push(d.k);
  // Llegó tarde: se repite la jugada desde el principio (son milésimas).
  if (d.k < l.paso) { l.juego = JUEGOS.vasos(azarDe(vivo.semilla)); l.paso = 0; }
}

// ---------- la corrida en este celular ----------
let corrida = null, miniVisto = null;

function atenderMini() {
  const m = e.mini;
  if (!m || m.fin) { if (!m) miniVisto = null; return cerrarMiniAqui(); }
  if (miniVisto === m.id) return;
  miniVisto = m.id;
  if (m.duelo && m.duelo.de !== e.yo && m.duelo.a !== e.yo) return;   // duelo ajeno: solo se ve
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
    const k = juego.toque((ev.clientX - r.left) / r.width * MW, (ev.clientY - r.top) / r.height * MH);
    if (m.duelo && k !== undefined) mandar('/jugar/tiro', { sala, id, k }).catch(() => {});   // para que lo vean en la tele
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
