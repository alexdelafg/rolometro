'use strict';
// Comparación tolerante de títulos y artistas (acentos, dedazos, paréntesis, "feat."...).

const quitarAcentos = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function norm(s) {
  return quitarAcentos(String(s || '').toLowerCase())
    .replace(/\((feat|ft|con|with)\.? [^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/ - .*$/, ' ')
    .replace(/&/g, ' y ')
    .replace(/\$/g, 's')
    .replace(/['’`´*.]/g, '')
    .replace(/[^a-z0-9ñ]+/g, ' ')
    .trim();
}

const sinParentesis = s => String(s || '').replace(/\([^)]*\)/g, ' ');
const sinArticulo = s => s.replace(/^(el|la|los|las|un|una|the|a) (?=\S)/, '');

function distancia(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const fila = [i];
    for (let j = 1; j <= b.length; j++) {
      fila[j] = Math.min(prev[j] + 1, fila[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = fila;
  }
  return prev[b.length];
}

function similitud(a, b) {
  const m = Math.max(a.length, b.length);
  return m ? 1 - distancia(a, b) / m : 0;
}

function variantes(titulo) {
  const v = [titulo, sinParentesis(titulo)];
  const dentro = /\(([^)]*)\)/.exec(titulo);
  if (dentro) v.push(dentro[1]);
  return [...new Set(v.map(x => sinArticulo(norm(x))).filter(Boolean))];
}

function tituloParecido(intento, titulo) {
  const g = sinArticulo(norm(intento)).slice(0, 120);
  if (!g) return false;
  return variantes(titulo).some(t => {
    if (similitud(g, t) >= 0.75) return true;
    const [corto, largo] = g.length < t.length ? [g, t] : [t, g];
    return ` ${largo} `.includes(` ${corto} `) && corto.length / largo.length >= 0.6;
  });
}

const PALABRAS_COMUNES = new Set(['banda', 'grupo', 'sonora', 'hermanos', 'angeles', 'black']);

function artistaParecido(intento, artista) {
  const g = sinArticulo(norm(intento)).slice(0, 120);
  if (!g) return false;
  const partes = [artista, ...String(artista).split(/\s*(?:,|&|\sy\s|\se\s|\sfeat\.?\s)\s*/i)]
    .map(x => sinArticulo(norm(x))).filter(Boolean);
  return partes.some(p => {
    if (similitud(g, p) >= 0.75) return true;
    if (` ${g} `.includes(` ${p} `) && p.length >= 4) return true;
    // Basta con una parte distintiva del nombre: "Cadillacs", "Sanz", "Beatles"
    return p.split(' ').some(w => w.length >= 4 && !PALABRAS_COMUNES.has(w)
      && w.length / p.length >= 0.4 && similitud(g, w) >= 0.8);
  });
}

module.exports = { norm, similitud, tituloParecido, artistaParecido, sinParentesis };
