import { test, expect } from '@playwright/test';

const FAKE_USER = { username: 'Simulado', email: 'sim@example.com', snakeColor: '#22c55e' };

// Sesión simulada: /api/me devuelve el perfil y /api/me/color guarda el color,
// igual que el contrato del backend (misma cookie, mismo body).
async function mockSession(page) {
  const user = { ...FAKE_USER };
  await page.route('**/api/me', route => route.fulfill({ status: 200, json: user }));
  await page.route('**/api/me/color', async route => {
    user.snakeColor = route.request().postDataJSON().color;
    await route.fulfill({ status: 200, json: { snakeColor: user.snakeColor } });
  });
  return user;
}

async function pickColor(page, hex) {
  const saved = page.waitForResponse(r => r.url().includes('/api/me/color') && r.request().method() === 'PATCH');
  await page.locator('#snakeColor').evaluate((el, color) => {
    el.value = color;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, hex);
  expect((await saved).request().postDataJSON().color).toBe(hex);
}

test.describe('color', () => {
  test('color: guarda el color de la serpiente y lo refleja en juego y ranking', async ({ page }) => {
    const user = await mockSession(page);
    let savedScore = null;
    await page.route('**/api/scores', async route => {
      savedScore = route.request().postDataJSON();
      await route.fulfill({ status: 201, json: savedScore });
    });
    await page.route('**/api/leaderboard*', async route => {
      await route.fulfill({ status: 200, json: [{
        username: user.username,
        ...savedScore,
        snakeColor: user.snakeColor,
        date: new Date().toISOString(),
      }] });
    });

    await page.goto('/');
    await expect(page.locator('#authOverlay')).toBeHidden();
    await expect(page.locator('#userBar')).toBeVisible();
    await expect(page.locator('#snakeColor')).toHaveValue('#22c55e');

    // Cambio de color desde el perfil (PATCH /api/me/color)
    await pickColor(page, '#ff00ff');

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
    const row = page.locator('#leaderboardBody tr', { hasText: user.username });
    await expect(row).toBeVisible();
    await expect(row.locator('.lb-color-dot')).toHaveCSS('background-color', 'rgb(255, 0, 255)');
  });

  test('color: usa arena blanca con colores oscuros y vuelve a oscura con colores claros', async ({ page }) => {
    await mockSession(page);
    await page.goto('/');
    await expect(page.locator('#authOverlay')).toBeHidden();
    await expect(page.locator('#gameCanvas')).toHaveCSS('background-color', 'rgb(5, 10, 18)');

    await pickColor(page, '#000000');
    await page.keyboard.press('Space');
    await expect(page.locator('#startOverlay')).toHaveClass(/hidden/);
    await expect(page.locator('#gameCanvas')).toHaveCSS('background-color', 'rgb(255, 255, 255)');

    await pickColor(page, '#22c55e');
    await expect(page.locator('#gameCanvas')).toHaveCSS('background-color', 'rgb(5, 10, 18)');
  });
});
