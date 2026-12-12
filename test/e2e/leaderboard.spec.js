import { test, expect } from '@playwright/test';

test.describe('leaderboard', () => {
  test('leaderboard: guarda el score al morir y lo muestra con filtro por categoría', async ({ page }) => {
    const username = `lb${Date.now()}`;
    await page.goto('/');
    await page.locator('#authTabRegister').click();
    await page.locator('#authUsername').fill(username);
    await page.locator('#authPassword').fill('secreto123');
    await page.locator('#authSubmit').click();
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

    const row = page.locator('#leaderboardBody tr', { hasText: username });
    await expect(row).toBeVisible();
    await expect(row).toContainText('General');

    // El filtro por categoría oculta el puntaje de otra temática
    await page.locator('#leaderboardCategory').selectOption('aws');
    await expect(row).toBeHidden();
    await expect(page.locator('#leaderboardBody')).toContainText('Sin puntajes todavía');

    await page.locator('#leaderboardCategory').selectOption('general');
    await expect(row).toBeVisible();
  });
});
