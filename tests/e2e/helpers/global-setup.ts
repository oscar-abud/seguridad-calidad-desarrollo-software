import { request, FullConfig } from '@playwright/test';

// Inicia sesión una vez por rol y guarda la cookie HttpOnly en un archivo
// de estado. Las credenciales son sintéticas y llegan por variables de entorno.
async function guardarSesion(baseURL: string, email: string, password: string, archivo: string) {
  const ctx = await request.newContext({ baseURL, ignoreHTTPSErrors: true });
  const res = await ctx.post('/api/auth/login', { data: { email, password } });
  if (res.status() !== 200) throw new Error(`Login fallido para ${email}: ${res.status()}`);
  await ctx.storageState({ path: archivo });
  await ctx.dispose();
}

export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0].use.baseURL as string;
  await guardarSesion(baseURL, 'admin_empresaA@test.cl',  process.env.CI_PASS_ADMIN_A!,  '.auth/admin.json');
  await guardarSesion(baseURL, 'editor_empresaA@test.cl', process.env.CI_PASS_EDITOR_A!, '.auth/editor.json');
}
