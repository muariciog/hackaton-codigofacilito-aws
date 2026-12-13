import { CATEGORIES } from './questions.js';

const overlay = document.getElementById('leaderboardOverlay');
const filter = document.getElementById('leaderboardCategory');
const body = document.getElementById('leaderboardBody');
const errorEl = document.getElementById('leaderboardError');

const categoryName = (id) => CATEGORIES.find(c => c.id === id)?.name ?? id;

async function load() {
  errorEl.textContent = '';
  const res = await fetch(`/api/leaderboard?category=${encodeURIComponent(filter.value)}`);
  if (!res.ok) throw new Error('No se pudo cargar el ranking');
  const rows = await res.json();
  if (!rows.length) {
    const tr = document.createElement('tr');
    tr.className = 'lb-empty';
    const td = document.createElement('td');
    td.colSpan = 5;
    td.textContent = 'Sin puntajes todavía';
    tr.append(td);
    body.replaceChildren(tr);
    return;
  }
  body.replaceChildren(...rows.map((row, i) => {
    const tr = document.createElement('tr');
    [i + 1, row.username, row.score, categoryName(row.category), String(row.date).slice(0, 10)]
      .forEach((value, idx) => {
        const td = document.createElement('td');
        if (idx === 1) {
          const dot = document.createElement('span');
          dot.className = 'lb-color-dot';
          dot.style.backgroundColor = /^#[0-9a-fA-F]{6}$/.test(row.snakeColor) ? row.snakeColor : '#22c55e';
          td.append(dot, document.createTextNode(value));
        } else {
          td.textContent = value;
        }
        if (idx === 2) td.className = 'lb-score';
        tr.append(td);
      });
    return tr;
  }));
}

export async function refreshLeaderboard() {
  if (!overlay || overlay.hidden) return;
  try { await load(); } catch (err) { errorEl.textContent = err.message; }
}

export function openLeaderboard() {
  overlay.hidden = false;
  refreshLeaderboard();
}

export function initLeaderboard() {
  if (!overlay) return;
  filter.replaceChildren(...[{ id: 'all', name: 'Todas las temáticas' }, ...CATEGORIES].map(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.name;
    return opt;
  }));
  filter.addEventListener('change', refreshLeaderboard);
  document.getElementById('leaderboardBtn').addEventListener('click', openLeaderboard);
  document.getElementById('leaderboardClose').addEventListener('click', () => { overlay.hidden = true; });
}
