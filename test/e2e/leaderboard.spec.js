import { test, expect } from '@playwright/test';

const FAKE_USER = { username: 'Simulado', email: 'sim@example.com', snakeColor: '#ff00ff' };

test.describe('leaderboard', () => {
  test('leaderboard: guarda el score al morir y lo muestra con filtro por categoría', async ({ page }) => {
    const scores = [];

    await page.route('**/api/me', route => route.fulfill({ status: 200, json: FAKE_USER }));
    await page.route('**/api/scores', async route => {
      const { score, category } = route.request().postDataJSON();
      scores.push({
        username: FAKE_USER.username,
        score,
        category,
        snakeColor: FAKE_USER.snakeColor,
        date: new Date().toISOString(),
      });
      await route.fulfill({ status: 201, json: { score, category } });
    });
    await page.route('**/api/leaderboard*', async route => {
      const category = new URL(route.request().url()).searchParams.get('category') || 'all';
      const filtered = scores
        .filter(s => category === 'all' || s.category === category)
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);
      await route.fulfill({ status: 200, json: filtered });
    });

    await page.goto('/');
    await expect(page.locator('#authOverlay')).toBeHidden();

    await page.keyboard.press('Space');
    await expect(page.locator('#startOverlay')).toHaveClass(/hidden/);

    // La serpiente avanza hasta la pared. Si come y aparece una pregunta, se responde para reanudar.
    for (let i = 0; i < 60; i++) {
      if (await page.locator('#canvasWrapper').evaluate(el => el.classList.contains('game-over'))) break;
      const option = page.locator('#questionPanel.visible .option-btn');
      if (await option.count()) {
        await option.first().click();
        await page.waitForTimeout(3200);
      } else {
        await page.waitForTimeout(500);
      }
    }
    await expect(page.locator('#canvasWrapper')).toHaveClass(/game-over/);

    await page.locator('#leaderboardBtn').click();
    await expect(page.locator('#leaderboardOverlay')).toBeVisible();

    const row = page.locator('#leaderboardBody tr', { hasText: FAKE_USER.username });
    await expect(row).toBeVisible();
    await expect(row).toContainText('General');
    await expect(row.locator('.lb-color-dot')).toHaveCSS('background-color', 'rgb(255, 0, 255)');

    // El filtro por categoría oculta el puntaje de otra temática
    await page.locator('#leaderboardCategory').selectOption('aws');
    await expect(row).toBeHidden();
    await expect(page.locator('#leaderboardBody')).toContainText('Sin puntajes todavía');

    await page.locator('#leaderboardCategory').selectOption('general');
    await expect(row).toBeVisible();
  });
});
