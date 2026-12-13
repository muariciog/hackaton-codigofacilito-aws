// Store en memoria: tests y `npm run dev`. Sin persistencia entre procesos.
export function createMemoryStore() {
  const users = new Map();
  const scores = [];

  return {
    async getUserBySub(sub) {
      return users.get(sub) ?? null;
    },

    async putUser(user) {
      users.set(user.sub, { ...user });
      return user;
    },

    async updateColor(sub, snakeColor) {
      const user = users.get(sub);
      if (!user) return false;
      user.snakeColor = snakeColor;
      return true;
    },

    async updateUsername(sub, username) {
      const user = users.get(sub);
      if (!user) return false;
      user.username = username;
      return true;
    },

    async setUnlockedThemes(sub, themes) {
      const user = users.get(sub);
      if (!user) return false;
      user.unlockedThemes = [...themes];
      return true;
    },

    async updateTheme(sub, theme) {
      const user = users.get(sub);
      if (!user) return false;
      user.theme = theme;
      return true;
    },

    async addScore({ score, category, username, snakeColor, createdAt = new Date().toISOString() }) {
      scores.push({ score, category, username, snakeColor, createdAt });
      return { score, category };
    },

    async topScores(category, limit = 10) {
      return scores
        .filter(s => category === 'all' || s.category === category)
        .sort((a, b) => b.score - a.score || b.createdAt.localeCompare(a.createdAt))
        .slice(0, limit)
        .map(({ username, score, category, snakeColor, createdAt }) => ({
          username, score, category, snakeColor, date: createdAt,
        }));
    },
  };
}
