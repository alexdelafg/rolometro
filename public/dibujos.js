'use strict';
// Ilustraciones propias: una por género, el reloj y la rocola. Las tintas salen de estilo.css.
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
  clasico: trazo(`<rect x="10" y="30" width="80" height="82" rx="6" fill="var(--c)"/><path d="M80 30h4q6 0 6 6v70q0 6-6 6h-4z" fill="var(--s)" stroke="none"/><rect x="18" y="38" width="62" height="14" rx="2" fill="var(--b)"/><circle cx="27" cy="45" r="3" fill="var(--k)"/><circle cx="39" cy="45" r="3" fill="var(--k)"/><circle cx="51" cy="45" r="3" fill="var(--k)"/><path d="M63 45h11" stroke-width="4"/>
    <rect x="18" y="58" width="62" height="46" rx="3" fill="var(--k)"/><circle cx="49" cy="81" r="19" fill="var(--w)"/><circle cx="49" cy="81" r="7" fill="var(--a)"/><path d="M34 30c0-9 32-9 32 0" fill="none" stroke-width="5"/><path d="M78 2L60 34h13l-9 27 31-38H81l9-21z" fill="var(--a)"/>`),
  hiphop: trazo(`<path d="M30 40Q50 18 70 40" fill="none" stroke="var(--o)" stroke-width="7"/><rect x="4" y="40" width="92" height="62" rx="7" fill="var(--c)"/><path d="M84 40h5q7 0 7 7v48q0 7-7 7h-5z" fill="var(--s)" stroke="none"/><circle cx="25" cy="76" r="17" fill="var(--k)"/><circle cx="25" cy="76" r="10" fill="var(--w)"/><circle cx="25" cy="76" r="4" fill="var(--a)"/><circle cx="75" cy="76" r="17" fill="var(--k)"/><circle cx="75" cy="76" r="10" fill="var(--w)"/><circle cx="75" cy="76" r="4" fill="var(--a)"/><rect x="36" y="47" width="28" height="18" rx="3" fill="var(--b)"/><path d="M12 50h16M72 50h16" stroke="var(--w)" stroke-width="4"/>`),
  disco: trazo(`<path d="M50 0v26" stroke-width="4"/><rect x="42" y="18" width="16" height="10" rx="2" fill="var(--o)"/><circle cx="50" cy="66" r="39" fill="var(--b)"/><path d="M50 27a39 39 0 0 1 0 78q34-39 0-78z" fill="var(--s)" stroke="none"/><path d="M50 27v78M50 27q-36 39 0 78M50 27q36 39 0 78M11 66h78M17 46h66M17 86h66" fill="none" stroke-width="2"/><rect x="33" y="49" width="13" height="14" fill="var(--w)" stroke="none"/><rect x="54" y="69" width="13" height="14" fill="var(--a)" stroke="none"/><path d="M8 20l4 9 9 4-9 4-4 9-4-9-9-4 9-4zM92 92l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="var(--w)" stroke-width="2" transform="translate(3 0) scale(.94)"/>`),
  country: trazo(`<path d="M28 6h38l-2 52c0 10 4 16 14 20 12 4 16 10 16 22H24c2-16 8-26 6-42z" fill="var(--o)"/><path d="M52 6h14l-2 52c0 10 4 16 14 20 12 4 16 10 16 22H70c0-22-16-24-16-46z" fill="var(--s)" stroke="none"/><path d="M26 6q20 14 42 0l-1 12q-20 12-40 0z" fill="var(--a)"/><path d="M22 100h74v8H46v6H22z" fill="var(--k)"/><path d="M46 32l4 9 10 1-8 6 3 10-9-6-9 6 3-10-8-6 10-1z" fill="var(--b)" stroke-width="2"/><path d="M34 74q16 10 30 4" fill="none" stroke="var(--w)"/>`),
  boleros: trazo(`<path d="M10 112V58C10 18 90 18 90 58v54z" fill="var(--o)"/><path d="M78 36q12 8 12 22v54H78z" fill="var(--s)" stroke="none"/><path d="M22 74V58c0-26 56-26 56 0v16z" fill="var(--w)"/><path d="M32 74V46M41 74V41M50 74V39M59 74V41M68 74V46" stroke="var(--a)"/><rect x="22" y="80" width="56" height="12" rx="3" fill="var(--b)"/><path d="M30 86h40M58 82v8" stroke-width="2"/><circle cx="32" cy="102" r="6" fill="var(--k)"/><circle cx="68" cy="102" r="6" fill="var(--k)"/><path d="M44 102h12" stroke-width="4"/>`),
  regional: trazo(`<ellipse cx="50" cy="76" rx="46" ry="17" fill="var(--o)"/><path d="M27 78c3-20 5-56 23-56s20 36 23 56c-10 7-36 7-46 0z" fill="var(--b)"/><path d="M56 23c14 6 15 38 17 55-5 4-11 5-18 5 8-18 8-42 1-60z" fill="var(--s)" stroke="none"/><path d="M26 77c11 8 37 8 48 0l-2-13c-11 7-33 7-44 0z" fill="var(--a)"/>
    <path d="M31 71l4 4 5-3 5 4 5-4 5 4 5-4 5 3 4-4" fill="none" stroke="var(--w)" stroke-width="2"/><path d="M4 74c5 24 87 24 92 0 1 28-24 36-46 36S3 102 4 74z" fill="var(--b)"/><path d="M12 90l8 6 8-3 8 7 9-5 9 5 9-5 9 2 8-6 8-3" fill="none" stroke="var(--a)"/>`),
  tropical: trazo(maraca(-30, 'var(--v)') + maraca(30, 'var(--a)')),
  urbano: trazo(`<rect x="17" y="8" width="66" height="106" rx="7" fill="var(--c)"/><path d="M68 8h8q7 0 7 7v92q0 7-7 7h-8z" fill="var(--s)" stroke="none"/><circle cx="50" cy="79" r="26" fill="var(--k)"/><circle cx="50" cy="79" r="18" fill="var(--w)"/><circle cx="50" cy="79" r="8" fill="var(--a)"/><circle cx="50" cy="32" r="14" fill="var(--k)"/><circle cx="50" cy="32" r="6" fill="var(--b)"/><path d="M6 66q-5 13 0 26M94 66q5 13 0 26" fill="none" stroke="var(--a)" stroke-width="4"/>`),
  ingles: trazo(`<g transform="rotate(-9 50 60)"><rect x="5" y="27" width="90" height="62" rx="7" fill="var(--v)"/><rect x="13" y="35" width="74" height="38" rx="3" fill="var(--w)"/><path d="M13 43h74" stroke="var(--a)" stroke-width="5"/><rect x="26" y="50" width="48" height="17" rx="8.500" fill="var(--k)"/><circle cx="36" cy="58.500" r="5" fill="var(--w)"/><circle cx="64" cy="58.500" r="5" fill="var(--w)"/><path d="M26 89l5-12h38l5 12z" fill="var(--b)"/></g><path d="M58 92c4 12-16 14-8 24" fill="none" stroke="var(--o)"/>`),
};
const dibujo = c => `<span class="dib">${DIBUJOS[c.categoria] || DIBUJOS.pop}</span>`;
const decada = c => `data-d="${Math.min(2020, Math.max(1960, Math.floor(c.anio / 10) * 10))}"`;


const cromo = id => `<linearGradient id="${id}" x2="1"><stop stop-color="#7C858C"/><stop offset=".25" stop-color="#F4F7F8"/><stop offset=".5" stop-color="#8E979E"/><stop offset=".75" stop-color="#FFF"/><stop offset="1" stop-color="#727B82"/></linearGradient>`;
const neon = (id, x1, x2) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="0" x2="${x2}" y2="0"><stop stop-color="#FF4D6D"/><stop offset=".5" stop-color="#FFC53D"/><stop offset="1" stop-color="#4CE0B3"/></linearGradient>`;
function disco(x, y, r) {
  let surcos = '';
  for (let k = r * .54; k < r - 2; k += r * .073) surcos += `<circle cx="${x}" cy="${y}" r="${k.toFixed(1)}"/>`;
  const p = (a, b) => `${(x + r * a).toFixed(1)} ${(y + r * b).toFixed(1)}`;
  return `<g class="disco"><circle cx="${x}" cy="${y}" r="${r}" fill="#0C0A0B"/><g fill="none" stroke="#39343A" stroke-width="1.500">${surcos}</g><path d="M${x} ${y}L${p(-.4, -.9)}A${r} ${r} 0 0 1 ${p(0, -.98)}zM${x} ${y}L${p(.4, .9)}A${r} ${r} 0 0 1 ${p(0, .98)}z" fill="#fff" opacity=".13"/>
    <circle cx="${x}" cy="${y}" r="${r * .46}" fill="#E3213B"/><path d="M${x - r * .46} ${y}a${r * .46} ${r * .46} 0 0 1 ${r * .92} 0z" fill="#FFF3D6"/></g>`;
}

/** El reloj: el arco de neón se llena con los segundos de la rola mientras gira el disco. */
function dial() {
  const arco = r => `M${150 - r} 296V150A${r} ${r} 0 0 1 ${150 + r} 150V296`;
  const tubo = c => `<path class="avance ${c}" d="${arco(127)}" stroke="url(#neon)" pathLength="100" stroke-dasharray="0 200"/>`;
  return `<svg class="dial" viewBox="0 0 300 300" aria-hidden="true"><defs>${cromo('cromo')}${neon('neon', 20, 280)}</defs>
    <path d="${arco(146)}" fill="#2B060E" stroke="url(#cromo)" stroke-width="7"/><path d="${arco(127)}" fill="none" stroke="#5A1020" stroke-width="24"/>${tubo('halo')}${tubo('')}<path d="${arco(131)}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3"/><path d="${arco(108)}" fill="#170308" stroke="url(#cromo)" stroke-width="6"/>
    ${disco(150, 168, 96)}<circle cx="150" cy="168" r="30" fill="#170308"/><text class="cuenta" x="150" y="182" text-anchor="middle"></text></svg>`;
}

/** La rocola completa, para la entrada y la sala. */
function rocola() {
  const arco = (r, y) => `M${150 - r} ${y}V150A${r} ${r} 0 0 1 ${150 + r} 150V${y}`;
  const tintas = ['#C92A6B', '#1F6FB0', '#C8501E', '#167A5E', '#6B3FA8', '#C4162E'];
  const tiras = tintas.map((c, i) => { const x = 64 + (i % 2) * 88, y = 238 + Math.floor(i / 2) * 19; return `<rect x="${x}" y="${y}" width="84" height="16" rx="1.500" fill="#FFF6E2"/><path d="M${x} ${y}h20l5 8-5 8h-20z" fill="${c}"/><path d="M${x + 32} ${y + 5.5}h40M${x + 32} ${y + 10.5}h27" stroke="#2A0810" stroke-width="2"/>`; }).join('');
  let teclas = '', reja = '';
  for (let i = 0; i < 10; i++) teclas += `<rect x="${65 + i * 17.3}" y="300" width="14" height="13" rx="2.500" fill="${i % 5 === 2 ? '#E3213B' : '#FFF6E2'}" stroke="#7F8990"/>`;
  for (let i = -5; i <= 5; i++) reja += `M${150 + i * 7} 328L${150 + i * 16} 386`;
  return `<svg class="rocola" viewBox="0 0 300 408" aria-hidden="true"><defs>${cromo('cromo2')}${neon('neon2', 20, 280)}<linearGradient id="madera" x2="1"><stop stop-color="#5A0F1E"/><stop offset=".5" stop-color="#A3203A"/><stop offset="1" stop-color="#4A0A18"/></linearGradient></defs>
    <path d="${arco(144, 394)}H6z" fill="url(#madera)" stroke="url(#cromo2)" stroke-width="7"/><path d="${arco(122, 340)}" fill="none" stroke="url(#neon2)" stroke-width="30" opacity=".3"/><path d="${arco(122, 340)}" fill="none" stroke="url(#neon2)" stroke-width="17"/><path d="${arco(126, 340)}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3"/>
    <path d="M16 340h26v10H16zM258 340h26v10h-26zM17 200h23v6H17zM260 200h23v6h-23z" fill="url(#cromo2)"/>
    <path d="${arco(100, 322)}z" fill="#170308" stroke="url(#cromo2)" stroke-width="5"/><path d="M62 226V150a88 88 0 0 1 176 0v76z" fill="#3B0A16"/>${disco(150, 146, 72)}<circle cx="150" cy="146" r="4" fill="#170308"/>
    <path d="M222 92l4 62-34 22" fill="none" stroke="url(#cromo2)" stroke-width="6" stroke-linejoin="round"/><circle cx="222" cy="92" r="9" fill="#DDE3E6" stroke="#7F8990" stroke-width="2"/><path d="M196 170l-14 10 5 7 14-10z" fill="#FFC53D"/>
    <path d="M52 228h196v6H52z" fill="url(#cromo2)"/>${tiras}${teclas}<path d="M62 326h176l-8 62H70z" fill="#170308" stroke="url(#cromo2)" stroke-width="4"/><path d="${reja}" stroke="url(#cromo2)" stroke-width="4"/><circle cx="150" cy="357" r="17" fill="#E3213B" stroke="#F4F7F8" stroke-width="4"/><path d="M146 365v-16l10-3v15" fill="none" stroke="#FFF6E2" stroke-width="3"/><circle cx="143.500" cy="365" r="3.500" fill="#FFF6E2"/><circle cx="153.500" cy="361" r="3.500" fill="#FFF6E2"/>
    <rect x="1" y="392" width="298" height="14" rx="5" fill="url(#cromo2)"/></svg>`;
}

// ---------- caras ----------
/** El monito de quien no tiene selfie: un disco con cara. Cambia de ojos y boca según el número. */
/** Monito de cuerpo entero: la cabeza es la cara del jugador y el cuerpo baila el paso elegido. */
function figura(cabeza, color, baile, clase) {
  return '<span class="mono b-' + baile + (clase ? ' ' + clase : '') + '" style="--c:' + color + '"><span class="cuerpo"><i class="pierna i"><i></i></i><i class="pierna d"><i></i></i><i class="torso"></i><i class="brazo i"><i></i></i><i class="brazo d"><i></i></i>' + cabeza + '</span></span>';
}

function monito(n, color) {
  const t = 'stroke="#1D040A" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
  const pupila = [[0, 0], [5, 3], [-5, -4], [0, 7]][n % 4];
  const ojo = x => `<ellipse cx="${x}" cy="145" rx="19" ry="${[22, 17, 24][n % 3]}" fill="#fff" ${t}/><circle cx="${x + pupila[0]}" cy="${145 + pupila[1]}" r="8" fill="#1D040A"/>`;
  const boca = [`<path d="M112 200q38 40 76 0z" fill="#A80F26" ${t}/>`, `<path d="M116 206q34 22 70-8" fill="none" ${t}/>`, `<ellipse cx="150" cy="212" rx="17" ry="20" fill="#A80F26" ${t}/>`, `<path d="M110 198h80q-4 32-40 32t-40-32z" fill="#fff" ${t}/><path d="M130 199v28M150 199v31M170 199v28" stroke="#1D040A" stroke-width="3"/>`, `<path d="M114 212q18-16 36 0t36 0" fill="none" ${t}/>`][n % 5];
  return `<rect width="300" height="300" fill="${color}"/><circle cx="150" cy="168" r="118" fill="#1D040A"/><circle cx="150" cy="168" r="106" fill="none" stroke="#5A4048" stroke-width="2"/><circle cx="150" cy="168" r="97" fill="none" stroke="#5A4048" stroke-width="2"/><circle cx="150" cy="168" r="86" fill="#FFE2B0" ${t}/>${ojo(116)}${ojo(184)}<circle cx="92" cy="184" r="11" fill="#FF8A7A"/><circle cx="208" cy="184" r="11" fill="#FF8A7A"/>${boca}`;
}
