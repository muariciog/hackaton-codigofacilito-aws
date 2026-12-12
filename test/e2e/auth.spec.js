import { test, expect } from '@playwright/test';

test.describe('auth', () => {
  test('auth: bloquea el juego sin sesión activa', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#authOverlay')).toBeVisible();

    await page.keyboard.press('Space');

    await expect(page.locator('#authOverlay')).toBeVisible();
    await expect(page.locator('#startOverlay')).toBeVisible();
    await expect(page.locator('#startOverlay')).not.toHaveClass(/hidden/);
    await expect(page.locator('#score')).toHaveText('0');
  });

  test('auth: registro habilita la partida y logout la bloquea de nuevo', async ({ page }) => {
    const username = `e2e${Date.now()}`;
    await page.goto('/');
    await page.locator('#authTabRegister').click();
    await page.locator('#authUsername').fill(username);
    await page.locator('#authPassword').fill('secreto123');
    await page.locator('#authSubmit').click();

    await expect(page.locator('#authOverlay')).toBeHidden();
    await expect(page.locator('#userBar')).toBeVisible();
    await expect(page.locator('#userName')).toHaveText(username);

    await page.keyboard.press('Space');
    await expect(page.locator('#startOverlay')).toHaveClass(/hidden/);

    await page.locator('#logoutBtn').click();
    await expect(page.locator('#authOverlay')).toBeVisible();
    await expect(page.locator('#userBar')).toBeHidden();
  });

  test('auth: rechaza credenciales inválidas', async ({ page }) => {
    await page.goto('/');
    await page.locator('#authUsername').fill(`noexiste${Date.now()}`);
    await page.locator('#authPassword').fill('incorrecta');
    await page.locator('#authSubmit').click();

    await expect(page.locator('#authError')).toHaveText('Credenciales inválidas');
    await expect(page.locator('#authOverlay')).toBeVisible();
  });
});
