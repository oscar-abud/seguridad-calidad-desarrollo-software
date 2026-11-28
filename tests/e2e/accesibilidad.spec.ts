import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// CP-USAB-01 (parte automatizable): WCAG 2.2 AA en las 5 pantallas del flujo
// y verificación del tamaño mínimo de controles definido para adultos mayores.
const PANTALLAS = ['/login', '/clientes', '/clientes/nuevo', '/contratos/nuevo', '/documentos/subir'];

test.use({ storageState: '.auth/admin.json' });

for (const ruta of PANTALLAS) {
  test(`WCAG 2.2 AA sin violaciones críticas ni serias en ${ruta}`, async ({ page }) => {
    await page.goto(ruta);
    const r = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const graves = r.violations.filter(v => v.impact === 'critical' || v.impact === 'serious');
    expect(graves.map(v => `${v.id}: ${v.help}`)).toEqual([]);
  });

  test(`controles interactivos ≥ 44 × 44 px y fuente base ≥ 16 px en ${ruta}`, async ({ page }) => {
    await page.goto(ruta);
    const pequenos = await page.$$eval('button, a[href], input, select, [role="button"]', els =>
      els.filter(e => (e as HTMLElement).offsetParent !== null)
         .map(e => ({ t: (e.textContent || e.getAttribute('aria-label') || e.tagName).trim(), r: e.getBoundingClientRect() }))
         .filter(x => x.r.width < 44 || x.r.height < 44)
         .map(x => `${x.t} (${Math.round(x.r.width)}×${Math.round(x.r.height)})`));
    expect(pequenos).toEqual([]);
    const fuente = await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
    expect(fuente).toBeGreaterThanOrEqual(16);
  });
}
