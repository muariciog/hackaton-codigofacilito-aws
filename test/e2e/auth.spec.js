import { test, expect } from '@playwright/test';

const FAKE_USER = { username: 'Simulado', email: 'sim@example.com', snakeColor: '#ff00ff' };

test.describe('auth', () => {
  test('auth: sin sesión muestra solo Google y bloquea el juego', async ({ page }) => {
    await page.route('**/api/me', route => route.fulfill({ status: 401, json: { error: 'No autenticado' } }));
    await page.goto('/');

    await expect(page.locator('#authOverlay')).toBeVisible();
    await expect(page.locator('#googleLogin')).toBeVisible();
    await expect(page.locator('#googleLogin')).toHaveAttribute('href', '/auth/login');
    await expect(page.locator('#userBar')).toBeHidden();

    await page.keyboard.press('Space');

    await expect(page.locator('#authOverlay')).toBeVisible();
    await expect(page.locator('#startOverlay')).toBeVisible();
    await expect(page.locator('#startOverlay')).not.toHaveClass(/hidden/);
    await expect(page.locator('#score')).toHaveText('0');
  });

  test('auth: con sesión simulada muestra el usuario y arranca la partida', async ({ page }) => {
    await page.route('**/api/me', route => route.fulfill({ status: 200, json: FAKE_USER }));
    await page.goto('/');

    await expect(page.locator('#authOverlay')).toBeHidden();
    await expect(page.locator('#userBar')).toBeVisible();
    await expect(page.locator('#userName')).toHaveText(FAKE_USER.username);
    await expect(page.locator('#snakeColor')).toHaveValue(FAKE_USER.snakeColor);

    await page.keyboard.press('Space');
    await expect(page.locator('#startOverlay')).toHaveClass(/hidden/);
  });
});
