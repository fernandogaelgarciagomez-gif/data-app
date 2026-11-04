import { readFileSync } from 'node:fs';
import { expect, test, walkWithCascade } from './support';

type Entry = { id: string };
const scores = (JSON.parse(readFileSync('public/contenido/partituras/indice.json', 'utf-8')) as Entry[]).map((entry) => entry.id);

for (const id of scores) {
  test(`la cascada guía ${id} de principio a fin`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('data.ajustes', JSON.stringify({ state: { practiceView: 'cascade' }, version: 0 })));
    await page.goto(`/partituras/${id}`);
    await expect(page.getByText('Toca:')).toBeVisible({ timeout: 30_000 });

    const report = await walkWithCascade(page);

    expect(report.stuck, `se atoró después de ${report.steps} posiciones`).toBeNull();
    const panel = page.getByRole('region', { name: /Lo lograste|Casi/ });
    await expect(panel).toBeVisible();
    await expect(panel.locator('dt', { hasText: 'Errores' }).locator('+ dd')).toHaveText('0');
  });
}
