import { test, expect } from '@playwright/test';

// CP-AUTO-02 – Regresión de INC-02 (XSS almacenado en la vista de impresión).
// El administrador crea un cliente con cargas XSS; el editor abre todas las
// vistas donde el dato se renderiza. Ningún script debe ejecutarse.
const CARGAS = [
  `Av. Prueba 123<img src=x onerror="window.__xss=1">`,
  `"><svg onload="window.__xss=1">`,
  `<script>window.__xss=1</script>`,
];

test.describe('CP-AUTO-02 · XSS almacenado y CSP', () => {
  for (const [i, carga] of CARGAS.entries()) {
    test(`carga ${i + 1} se muestra como texto en listado, detalle e impresión`, async ({ browser }) => {
      // 1) Crear datos como administrador (vía API, más rápido y determinista)
      const admin = await browser.newContext({ storageState: '.auth/admin.json', ignoreHTTPSErrors: true });
      const csrf = (await (await admin.request.get('/api/auth/csrf')).json()).csrfToken;
      const cli = await (await admin.request.post('/api/clientes', {
        headers: { 'X-CSRF-Token': csrf },
        data: { nombre: `Cliente XSS ${i + 1}`, rut: '11.111.111-1', direccion: carga },
      })).json();
      const con = await (await admin.request.post('/api/contratos', {
        headers: { 'X-CSRF-Token': csrf },
        data: { cliente_id: cli.id, titulo: 'Contrato XSS', fecha_inicio: '2026-11-01', fecha_fin: '2027-11-01' },
      })).json();

      // 2) Abrir las vistas como editor y vigilar diálogos y peticiones externas
      const editor = await browser.newContext({ storageState: '.auth/editor.json', ignoreHTTPSErrors: true });
      const page = await editor.newPage();
      const externas: string[] = [];
      page.on('dialog', d => { throw new Error(`Diálogo inesperado: ${d.message()}`); });
      const origen = new URL(test.info().project.use.baseURL as string).origin;
      page.on('request', r => { if (!r.url().startsWith(origen) && !r.url().startsWith('data:')) externas.push(r.url()); });

      for (const ruta of ['/clientes', `/clientes/${cli.id}`, `/contratos/${con.id}/imprimir`]) {
        const resp = await page.goto(ruta);
        // CSP presente y sin 'unsafe-inline' en script-src
        const csp = resp?.headers()['content-security-policy'] ?? '';
        expect(csp, `CSP ausente en ${ruta}`).toContain("default-src 'self'");
        expect(csp.match(/script-src[^;]*/)?.[0] ?? '').not.toContain('unsafe-inline');

        await expect(page.getByText(carga, { exact: false })).toBeVisible();
        expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
      }
      expect(externas, 'Peticiones a dominios externos').toEqual([]);
      await admin.close(); await editor.close();
    });
  }
});
