'use strict';
// Ilustraciones propias: una por género, y el "reloj" de cada estilo.
// Los colores salen de variables CSS para que cada estilo los entinte a su modo.
const trazo = h => `<svg viewBox="0 0 100 120" aria-hidden="true"><g stroke="var(--k)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${h}</g></svg>`;
const maraca = (g, c) => `<g transform="rotate(${g} 50 92)"><path d="M46 50h8l2 54q-6 5-12 0z" fill="var(--o)"/><ellipse cx="50" cy="32" rx="19" ry="23" fill="${c}"/><path d="M32 27l6 6 6-6 6 6 6-6 6 6 6-6" fill="none" stroke="var(--w)"/><path d="M33 40q17 7 34 0" fill="none"/></g>`;
const DIBUJOS = {
  baladas: trazo(`<path d="M50 44C34 34 44 22 50 6c6 16 16 28 0 38z" fill="var(--b)"/><path d="M50 42c-6-5-3-10 0-17 3 7 6 12 0 17z" fill="var(--a)" stroke="none"/>
    <path d="M4 94l26-13" stroke-width="5"/><path d="M4 94l2-10M10 91l2-10M4 94l9 4M10 91l9 4"/>
    <path d="M50 112C14 86 8 64 21 50c9-9 24-6 29 7 5-13 20-16 29-7 13 14 7 36-29 62z" fill="var(--a)"/><path d="M50 112C86 86 92 64 79 50c6 20-6 38-29 62z" fill="var(--s)" stroke="none"/><path d="M25 62c1-6 6-9 11-7" fill="none" stroke="var(--w)" stroke-width="5"/>
    <path d="M73 62l20-10" stroke-width="5"/><path d="M96 50l-13-1 6 11z" fill="var(--k)"/>`),
  pop: trazo(`<g transform="rotate(24 50 60)"><path d="M39 66h22l-5 48q-6 4-12 0z" fill="var(--c)"/><path d="M52 66h9l-5 48-4 2z" fill="var(--s)" stroke="none"/><rect x="31" y="4" width="38" height="56" rx="19" fill="var(--w)"/><path d="M31 20h38M31 32h38M31 44h38M50 4v56" stroke-width="2"/><path d="M58 5q11 4 11 18v18q0 14-11 18z" fill="var(--s)" stroke="none"/><rect x="33" y="57" width="34" height="11" rx="4" fill="var(--b)"/></g><path d="M10 26l10 5M8 46h11M18 10l7 9" stroke="var(--a)" stroke-width="5"/>`),
  rock: trazo(`<g transform="rotate(32 50 66)"><rect x="45.500" y="-2" width="9" height="62" fill="var(--o)"/><path d="M43-14h17l-4 14H45z" fill="var(--o)"/><path d="M45 12h9M45 22h9M45 32h9M45 42h9" stroke-width="2"/>
    <path d="M50 58c-5-9-15-14-20-6-4 7 4 11 2 18-2 8-13 10-11 24 2 15 16 21 29 21s27-6 29-21c2-14-9-16-11-24-2-7 6-11 2-18-5-8-15-3-20 6z" fill="var(--a)"/><path d="M62 54c6-5 11-4 14 4-4 8 0 14 6 20 6 10-2 30-24 36 14-14 20-34 4-60z" fill="var(--s)" stroke="none"/>
    <path d="M50 62c-9 3-13 14-10 26l20 2c5-10 3-24-10-28z" fill="var(--w)"/><path d="M42 72h16M41 82h18M42 97h16" stroke-width="5"/><path d="M48 0v96M52 0v96" stroke-width="1"/></g>`),
  regional: trazo(`<ellipse cx="50" cy="76" rx="46" ry="17" fill="var(--o)"/><path d="M27 78c3-20 5-56 23-56s20 36 23 56c-10 7-36 7-46 0z" fill="var(--b)"/><path d="M56 23c14 6 15 38 17 55-5 4-11 5-18 5 8-18 8-42 1-60z" fill="var(--s)" stroke="none"/><path d="M26 77c11 8 37 8 48 0l-2-13c-11 7-33 7-44 0z" fill="var(--a)"/>
    <path d="M31 71l4 4 5-3 5 4 5-4 5 4 5-4 5 3 4-4" fill="none" stroke="var(--w)" stroke-width="2"/><path d="M4 74c5 24 87 24 92 0 1 28-24 36-46 36S3 102 4 74z" fill="var(--b)"/><path d="M12 90l8 6 8-3 8 7 9-5 9 5 9-5 9 2 8-6 8-3" fill="none" stroke="var(--a)"/>`),
  tropical: trazo(maraca(-30, 'var(--v)') + maraca(30, 'var(--a)')),
  urbano: trazo(`<rect x="17" y="8" width="66" height="106" rx="7" fill="var(--c)"/><path d="M68 8h8q7 0 7 7v92q0 7-7 7h-8z" fill="var(--s)" stroke="none"/><circle cx="50" cy="79" r="26" fill="var(--k)"/><circle cx="50" cy="79" r="18" fill="var(--w)"/><circle cx="50" cy="79" r="8" fill="var(--a)"/><circle cx="50" cy="32" r="14" fill="var(--k)"/><circle cx="50" cy="32" r="6" fill="var(--b)"/><path d="M6 66q-5 13 0 26M94 66q5 13 0 26" fill="none" stroke="var(--a)" stroke-width="4"/>`),
  ingles: trazo(`<g transform="rotate(-9 50 60)"><rect x="5" y="27" width="90" height="62" rx="7" fill="var(--v)"/><rect x="13" y="35" width="74" height="38" rx="3" fill="var(--w)"/><path d="M13 43h74" stroke="var(--a)" stroke-width="5"/><rect x="26" y="50" width="48" height="17" rx="8.500" fill="var(--k)"/><circle cx="36" cy="58.500" r="5" fill="var(--w)"/><circle cx="64" cy="58.500" r="5" fill="var(--w)"/><path d="M26 89l5-12h38l5 12z" fill="var(--b)"/></g><path d="M58 92c4 12-16 14-8 24" fill="none" stroke="var(--o)"/>`),
};
const dibujo = c => `<span class="dib">${DIBUJOS[c.categoria] || DIBUJOS.pop}</span>`;
const decada = c => `data-d="${Math.min(2020, Math.max(1960, Math.floor(c.anio / 10) * 10))}"`;

const polar = (cx, cy, r, g) => { const a = (g - 90) * Math.PI / 180; return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`; };
const vuelta = (cx, cy, r) => `M${cx} ${cy - r}A${r} ${r} 0 1 1 ${cx - .1} ${cy - r}`;
const DIALES = {
  // El Sol: cada rayo es un segundo de la rola y el número de la carta es la cuenta.
  loteria(n) {
    let rayos = '';
    for (let i = 0; i < n; i++) { const g = 360 / n, m = g * (i + .5), a = g * .42; rayos += `<path d="M${polar(150, 196, 80, m - a)}Q${polar(150, 196, 108, m - a * .2)} ${polar(150, 196, i % 2 ? 118 : 130, m + a * .25)}Q${polar(150, 196, 104, m + a * .6)} ${polar(150, 196, 80, m + a)}z"/>`; }
    return `<svg class="dial" viewBox="0 0 300 412" aria-hidden="true"><defs><mask id="rayos" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="412"><g fill="#fff">${rayos}</g></mask><linearGradient id="cielo" x2="0" y2="1"><stop stop-color="#1F86D6"/><stop offset=".72" stop-color="#8FD8EE"/><stop offset=".73" stop-color="#2F9E5B"/><stop offset="1" stop-color="#1B7A49"/></linearGradient></defs>
      <rect x="3" y="3" width="294" height="406" rx="14" fill="#FFF6DF" stroke="#23123A" stroke-width="6"/><rect x="20" y="20" width="260" height="322" fill="url(#cielo)" stroke="#23123A" stroke-width="4"/>
      <path d="M22 276q40-40 84-12 50-44 94-4 40-20 78 8v72H22z" fill="#2F9E5B"/><path d="M22 306q70-34 130-8 60-22 126 4v38H22z" fill="#1B7A49"/>
      <g fill="#FFE9A8" stroke="#23123A" stroke-width="4" stroke-linejoin="round">${rayos}</g><g mask="url(#rayos)"><path class="avance" d="${vuelta(150, 196, 104)}" pathLength="100" stroke-dasharray="0 200"/></g>
      <g class="eje"><circle cx="150" cy="196" r="74" fill="#FFC928" stroke="#23123A" stroke-width="5"/><path d="M150 122a74 74 0 0 1 0 148c40-30 40-118 0-148z" fill="#F08A1D" opacity=".55"/>
        <g fill="none" stroke="#23123A" stroke-width="5" stroke-linecap="round"><path d="M108 178q14-12 28-2M164 176q14-10 28 2"/><path d="M150 182q-8 22-9 30 8 6 17 1"/><path d="M118 226q32 28 64 0"/></g><circle cx="123" cy="190" r="7" fill="#23123A"/><circle cx="178" cy="190" r="7" fill="#23123A"/><circle cx="106" cy="214" r="10" fill="#E8453C"/><circle cx="194" cy="214" r="10" fill="#E8453C"/></g>
      <g class="aguja"></g><text class="cuenta" x="34" y="74"></text><text class="rotulo" x="150" y="388" text-anchor="middle">LA ROLA</text></svg>`;
  },
  // Una bocina de sonidero con un foco por segundo.
  sonidero(n) {
    let focos = '', soportes = '';
    for (let i = 0; i < n; i++) focos += `<circle cx="${polar(150, 150, 130, 360 / n * (i + .5)).replace(' ', '" cy="')}" r="10"/>`;
    for (let i = 0; i < 24; i++) soportes += `M${polar(150, 150, 62, i * 15)}L${polar(150, 150, 104, i * 15)}`;
    return `<svg class="dial" viewBox="0 0 300 300" aria-hidden="true"><defs><mask id="focos" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="300"><g fill="#fff">${focos}</g></mask></defs>
      <circle cx="150" cy="150" r="148" fill="#0B0B0B"/><g fill="#4A4A4A">${focos}</g><g mask="url(#focos)"><path class="avance" d="${vuelta(150, 150, 130)}" pathLength="100" stroke-dasharray="0 200"/></g>
      <g class="eje"><circle cx="150" cy="150" r="110" fill="#FF2E93"/><circle cx="150" cy="150" r="98" fill="#0B0B0B"/><path d="${soportes}" stroke="#FF2E93" stroke-width="5"/><circle cx="150" cy="150" r="82" fill="none" stroke="#0B0B0B" stroke-width="7"/><circle cx="150" cy="150" r="58" fill="#FFE600"/></g>
      <g class="aguja"></g><text class="cuenta" x="150" y="179" text-anchor="middle"></text></svg>`;
  },
  // El arco de neón de la rocola se llena mientras gira el disco.
  rocola() {
    const arco = r => `M${150 - r} 296V150A${r} ${r} 0 0 1 ${150 + r} 150V296`;
    let surcos = ''; for (let r = 52; r < 94; r += 7) surcos += `<circle cx="150" cy="168" r="${r}"/>`;
    return `<svg class="dial" viewBox="0 0 300 300" aria-hidden="true"><defs><linearGradient id="cromo" x2="1"><stop stop-color="#7C858C"/><stop offset=".25" stop-color="#F4F7F8"/><stop offset=".5" stop-color="#8E979E"/><stop offset=".75" stop-color="#FFF"/><stop offset="1" stop-color="#727B82"/></linearGradient><linearGradient id="neon" x2="1"><stop stop-color="#FF4D6D"/><stop offset=".5" stop-color="#FFC53D"/><stop offset="1" stop-color="#4CE0B3"/></linearGradient></defs>
      <path d="${arco(146)}" fill="#2B060E" stroke="url(#cromo)" stroke-width="7"/><path d="${arco(126)}" fill="none" stroke="#5A1020" stroke-width="24"/><path class="avance halo" d="${arco(126)}" pathLength="100" stroke-dasharray="0 200"/><path class="avance" d="${arco(126)}" pathLength="100" stroke-dasharray="0 200"/><path d="${arco(131)}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3"/><path d="${arco(108)}" fill="#170308" stroke="url(#cromo)" stroke-width="6"/>
      <g class="disco"><circle cx="150" cy="168" r="96" fill="#0C0A0B"/><g fill="none" stroke="#39343A" stroke-width="1.500">${surcos}</g><path d="M150 168L112 82A94 94 0 0 1 150 74zM150 168l38 86a94 94 0 0 1-38 8z" fill="#fff" opacity=".13"/><circle cx="150" cy="168" r="44" fill="#E3213B"/><path d="M106 168a44 44 0 0 1 88 0z" fill="#FFF3D6"/></g>
      <circle class="eje" cx="150" cy="168" r="30" fill="#170308"/><g class="aguja"></g><text class="cuenta" x="150" y="182" text-anchor="middle"></text></svg>`;
  },
};
