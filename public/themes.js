// Temas desbloqueables por puntaje. Compartido entre frontend (picker/canvas)
// y backend (POST /api/scores mergea desbloqueos; PATCH /api/me/theme valida).
export const THEME_DEFS = [
  { id: 'default',  name: 'Cyan',     icon: '💠', unlockScore: 0,  swatch: '#06b6d4', accent: '#06b6d4' },
  { id: 'cherry',   name: 'Cherry',   icon: '🌸', unlockScore: 10, swatch: '#f472b6', accent: '#f472b6' },
  { id: 'emerald',  name: 'Emerald',  icon: '💚', unlockScore: 25, swatch: '#34d399', accent: '#34d399' },
  { id: 'platinum', name: 'Platinum', icon: '⚪', unlockScore: 40, swatch: '#cbd5e1', accent: '#cbd5e1' },
  { id: 'gold',     name: 'Gold',     icon: '🏆', unlockScore: 60, swatch: '#f59e0b', accent: '#f59e0b' },
];

export const THEME_IDS = THEME_DEFS.map(t => t.id);
// Umbral de desbloqueo por tema (default no aparece: siempre disponible).
export const THEME_UNLOCKS = Object.fromEntries(
  THEME_DEFS.filter(t => t.unlockScore > 0).map(t => [t.id, t.unlockScore]),
);
export const THEME_BY_ID = Object.fromEntries(THEME_DEFS.map(t => [t.id, t]));
