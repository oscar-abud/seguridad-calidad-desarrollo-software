import { test, expect } from '@playwright/test';

// CP-COMP-01: flujo crítico Cliente → Contrato en cada proyecto de navegador
// (chromium, firefox, webkit, android, iphone) y en los puntos de quiebre.
test.use({ storageState: '.auth/admin.json' });

const ANCHOS = [360, 768, 1024, 1440];

for (const ancho of ANCHOS) {
  test(`flujo Cliente → Contrato operable a ${ancho} px`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    const sufijo = `${test.info().project.name}-${ancho}-${Date.now()}`;

    await page.goto('/clientes/nuevo');
    await page.getByLabel('Nombre o razón social').fill(`Juan Pérez ${sufijo}`);
    await page.getByLabel('RUT').fill('11.111.111-1');
    await page.getByLabel('Correo electrónico').fill('juan.perez@test.cl');
    await page.getByRole('button', { name: 'Guardar cliente' }).click();
    await expect(page.getByText('Cliente guardado')).toBeVisible();

    await page.getByRole('button', { name: 'Agregar contrato' }).click();
    await page.getByLabel('Título del contrato').fill('Servicio anual');
    await page.getByLabel('Fecha de inicio').fill('2026-12-01');
    await page.getByLabel('Fecha de término').fill('2027-12-01');
    // INC-08: en WebKit a 360 px la barra fija inferior tapaba este botón.
    // Playwright falla si otro elemento intercepta el clic, por lo que esta
    // línea es la regresión automática del defecto.
    await page.getByRole('button', { name: 'Guardar contrato' }).click();
    await expect(page.getByText('Activo')).toBeVisible();

    // Sin desbordamiento horizontal
    const desborde = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(desborde).toBe(false);
  });
}
