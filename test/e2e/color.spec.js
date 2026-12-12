import { test, expect } from '@playwright/test';

test.describe('color', () => {
  test('color: guarda el color de la serpiente y lo refleja en juego y ranking', async ({ page }) => {
    const username = `color${Date.now()}`;
    await page.goto('/');
    await page.locator('#authTabRegister').click();
    await page.locator('#authUsername').fill(username);
    await page.locator('#authPassword').fill('secreto123');
    await page.locator('#authSubmit').click();
    await expect(page.locator('#authOverlay')).toBeHidden();

    // Cambio de color desde el perfil (PATCH /api/me/color)
    const saved = page.waitForResponse(r => r.url().includes('/api/me/color') && r.request().method() === 'PATCH');
    await page.locator('#snakeColor').evaluate(el => {
      el.value = '#ff00ff';
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await saved;

    // Persiste tras recargar (GET /api/me)
    await page.reload();
    await expect(page.locator('#userBar')).toBeVisible();
    await expect(page.locator('#snakeColor')).toHaveValue('#ff00ff');

    // La serpiente (magenta) usa el color del usuario
    await page.keyboard.press('Space');
    await expect(page.locator('#startOverlay')).toHaveClass(/hidden/);
    await page.waitForTimeout(300);
    const magentaPixels = await page.locator('#gameCanvas').evaluate(canvas => {
      const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      let count = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] > 100 && data[i + 2] > 100 && data[i + 1] < 60) count++;
      }
      return count;
    });
    expect(magentaPixels).toBeGreaterThan(0);

    // Badge de color junto al nombre en el ranking
    await page.evaluate(() => fetch('/api/scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ score: 4, category: 'general' }),
    }));
    await page.locator('#leaderboardBtn').click();
    const row = page.locator('#leaderboardBody tr', { hasText: username });
    await expect(row).toBeVisible();
    await expect(row.locator('.lb-color-dot')).toHaveCSS('background-color', 'rgb(255, 0, 255)');
  });

  test('color: usa arena blanca con colores oscuros y vuelve a oscura con colores claros', async ({ page }) => {
    const username = `dark${Date.now()}`;
    await page.goto('/');
    await page.locator('#authTabRegister').click();
    await page.locator('#authUsername').fill(username);
    await page.locator('#authPassword').fill('secreto123');
    await page.locator('#authSubmit').click();
    await expect(page.locator('#authOverlay')).toBeHidden();
    await expect(page.locator('#gameCanvas')).toHaveCSS('background-color', 'rgb(5, 10, 18)');

    const saved = page.waitForResponse(r => r.url().includes('/api/me/color') && r.request().method() === 'PATCH');
    await page.locator('#snakeColor').evaluate(el => {
      el.value = '#000000';
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await saved;

    await page.keyboard.press('Space');
    await expect(page.locator('#startOverlay')).toHaveClass(/hidden/);
    await expect(page.locator('#gameCanvas')).toHaveCSS('background-color', 'rgb(255, 255, 255)');

    const savedBack = page.waitForResponse(r => r.url().includes('/api/me/color') && r.request().method() === 'PATCH');
    await page.locator('#snakeColor').evaluate(el => {
      el.value = '#22c55e';
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await savedBack;
    await expect(page.locator('#gameCanvas')).toHaveCSS('background-color', 'rgb(5, 10, 18)');
  });
});
