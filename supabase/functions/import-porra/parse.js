// Lee una hoja de la porra de un año (CSV) y saca GP, puntos de cada jugador y piloto votado.
// Las hojas de cada año tienen formas distintas, así que se busca todo por su aspecto:
// la fila de nombres de GP, la de fechas, el bloque de puntos y el bloque de votos.

export function csvRows(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.replace(/\r$/, ''));
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  row.push(cell.replace(/\r$/, ''));
  rows.push(row);
  return rows;
}

const plain = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const isDate = (s) => /^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(String(s).trim());
const isNum = (s) => /^-?\d+([.,]\d+)?$/.test(String(s).trim());
const hasLetters = (s) => /\p{L}/u.test(String(s));
const KEYWORDS = new Set(['porra', 'suma', 'moto gp', 'motogp', 'jugador', 'gran premio', 'carrera', 'carrera no', 'circuito', 'puntos', 'no', 'fecha sprint', 'hora max. voto', 'ptos.']);

// Nombres de jugador de las hojas → nombre en la porra.
const PLAYER = { ana: 'Anines', annita: 'Anita', anita: 'Anita', inigo: 'Iñigo' };
export const playerName = (s) => PLAYER[plain(s)] || String(s).trim().replace(/^\p{L}/u, (c) => c.toUpperCase());

function looksPlayer(s) {
  const t = String(s || '').trim();
  return t.length >= 2 && t.length <= 20 && /^\p{L}[\p{L} .'-]*$/u.test(t) && !KEYWORDS.has(plain(t));
}

// Piloto votado: "2.Márquez", "Lorenzo 1", "# Márquez", "Marc1", "M. Marquez" → nombre normalizado.
const RIDER = {
  marc: 'M. Márquez', marquez: 'M. Márquez', 'm. marquez': 'M. Márquez', 'm.marquez': 'M. Márquez', 'marc marquez': 'M. Márquez',
  'a. marquez': 'Á. Márquez', 'a.marquez': 'Á. Márquez', 'alex marquez': 'Á. Márquez', 'alex': 'Á. Márquez',
  dovi: 'Dovizioso', dovizioso: 'Dovizioso', ianone: 'Iannone', iannone: 'Iannone', ianonne: 'Iannone',
  cruchlow: 'Crutchlow', crutclow: 'Crutchlow', crutchlow: 'Crutchlow', 'chrutch': 'Crutchlow', chrutchlow: 'Crutchlow',
  petruchi: 'Petrucci', petrucci: 'Petrucci', espargaro: 'P. Espargaró', 'p. espargaro': 'P. Espargaró', 'p.espargaro': 'P. Espargaró', pol: 'P. Espargaró',
  'a. espargaro': 'A. Espargaró', 'a.espargaro': 'A. Espargaró', aleix: 'A. Espargaró',
  digiannantonio: 'Di Giannantonio', 'di giannantonio': 'Di Giannantonio', diggia: 'Di Giannantonio',
  'r. fernandez': 'R. Fernández', 'r.fernandez': 'R. Fernández', 'a. fernandez': 'A. Fernández', 'a.fernandez': 'A. Fernández',
  'b. binder': 'B. Binder', binder: 'B. Binder', 'brad binder': 'B. Binder', 'tito rabat': 'Rabat', rabat: 'Rabat',
  vinales: 'Viñales', bagnaia: 'Bagnaia', pecco: 'Bagnaia', martin: 'Martín', 'jorge martin': 'Martín',
  morbidelli: 'Morbidelli', morbi: 'Morbidelli', quartararo: 'Quartararo', rins: 'Rins', mir: 'Mir', zarco: 'Zarco',
  miller: 'Miller', nakagami: 'Nakagami', oliveira: 'Oliveira', bastianini: 'Bastianini', bestia: 'Bastianini',
  bezzecchi: 'Bezzecchi', bezz: 'Bezzecchi', marini: 'Marini', acosta: 'Acosta', lorenzo: 'Lorenzo', rossi: 'Rossi', pedrosa: 'Pedrosa',
  dani: 'Pedrosa', 'p. espargaro.': 'P. Espargaró', aldeguer: 'Aldeguer', ogura: 'Ogura', 'fermin aldeguer': 'Aldeguer',
};
export function riderName(raw, season) {
  let t = String(raw || '').trim();
  if (!t || !hasLetters(t)) return null;
  t = t.replace(/^[#\d\s.\-º]+/, '').replace(/[\s\d#.º]+$/, '').replace(/\s+/g, ' ').trim();
  if (!t || !hasLetters(t)) return null;
  const k = plain(t);
  if (k === 'alex' && season < 2020) return 'Á. Márquez';
  if (RIDER[k]) return RIDER[k];
  return t.replace(/(^|\s)\p{L}/gu, (m) => m.toUpperCase());
}

export function parseSeason(csv, season) {
  const rows = csvRows(csv);
  const head = rows.slice(0, 6);
  const width = Math.max(...rows.map((r) => r.length));
  // Fila de nombres de GP: la primera de las de arriba con muchas celdas de texto (no fechas ni números).
  let nameRow = -1;
  let dateRow = -1;
  head.forEach((r, i) => {
    const words = r.slice(2).filter((c) => hasLetters(c) && !isDate(c)).length;
    const dates = r.slice(2).filter(isDate).length;
    if (nameRow < 0 && words >= 6 && !looksPlayer(r[0]) && !(isNum(r[2]) && isNum(r[3]))) nameRow = i;
    if (dateRow < 0 && dates >= 6) dateRow = i;
  });
  if (nameRow < 0) throw new Error(`${season}: no encuentro la fila de GP`);
  const cols = [];
  for (let c = 2; c < width; c++) {
    const n = String(rows[nameRow][c] || '').trim();
    if (hasLetters(n) && !KEYWORDS.has(plain(n))) cols.push(c);
  }
  const events = cols.map((c, i) => ({
    round: i + 1,
    sheet: String(rows[nameRow][c]).trim(),
    date: dateRow >= 0 ? String(rows[dateRow][c] || '').trim() : '',
  }));
  const top = Math.max(nameRow, dateRow) + 1;
  const points = new Map();
  const votes = new Map();
  for (let i = top; i < rows.length; i++) {
    const r = rows[i];
    if (!looksPlayer(r[0])) continue;
    const name = playerName(r[0]);
    const cells = cols.map((c) => String(r[c] || '').trim());
    const nums = cells.filter(isNum).length;
    const texts = cells.filter((c) => hasLetters(c)).length;
    if (!points.has(name) && nums >= Math.max(2, cols.length / 2) && texts === 0) {
      points.set(name, cells.map((c) => (isNum(c) ? Number(c.replace(',', '.')) : 0)));
    } else if (!votes.has(name) && points.has(name) && texts >= 1) {
      votes.set(name, cells.map((c) => riderName(c, season)));
    }
  }
  const players = [...points.keys()].filter((p) => points.get(p).some((v) => v !== 0) || (votes.get(p) || []).some(Boolean));
  return {
    season,
    events,
    players: players.map((p) => ({ name: p, points: points.get(p), votes: votes.get(p) || events.map(() => null) })),
  };
}
