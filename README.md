# Atlas – Automatización de pruebas de calidad y seguridad (EP5)

Material de apoyo del informe de la Evaluación Parcial N° 5, ISY1102
(Oscar Palma, Alex Ruiz – Sección 002V).

> **Alcance.** Atlas es el caso semestral teórico de la asignatura: no se
> entregó código fuente ni imágenes Docker. Los scripts se construyeron sobre
> el contrato de API, los roles, los datos sintéticos y la arquitectura
> definidos en la ERS y en las EP1 y EP3. Están listos para ejecutarse sobre
> una implementación que respete ese contrato.

## Estructura

| Ruta | Contenido | Caso / incidente |
|---|---|---|
| `.github/workflows/atlas-ci.yml` | Pipeline CI/CD de 9 etapas con controles de seguridad | Diagrama del informe (sección 3.5) |
| `.github/dependabot.yml` | Actualización semanal de dependencias e imágenes | INC-03, plan de mantenimiento |
| `.zap/rules.tsv` | Umbrales de OWASP ZAP (FAIL / WARN / IGNORE) | CP-DAST-01, INC-06 |
| `sonar-project.properties` | Configuración de SonarQube y Quality Gate | CP-SAST-01 |
| `docker-compose.ci.yml` | Ambiente efímero con datos sintéticos | A.8.31, A.8.33 |
| `tests/api/*.json` | Colección y ambiente de Newman (26 solicitudes, regresión de seguridad) | CP-AUTO-01, CP-FUNC-05, CP-SEG-02 |
| `tests/e2e/xss-impresion.spec.ts` | Regresión de XSS almacenado y CSP | CP-AUTO-02 (INC-02) |
| `tests/e2e/accesibilidad.spec.ts` | axe WCAG 2.2 AA y tamaño de controles | CP-USAB-01 |
| `tests/e2e/compatibilidad.spec.ts` | Flujo Cliente → Contrato en 5 navegadores y 4 anchos | CP-COMP-01 (INC-08) |
| `tests/perf/contratos-carga.js` | Carga de 200 usuarios con umbrales p95 < 300 ms | CP-PERF-01/02 (INC-04) |

## Ejecución local

```bash
# 1. Ambiente efímero (requiere Docker y las variables de entorno)
export JWT_SECRET=$(openssl rand -hex 32) DB_PASSWORD=$(openssl rand -hex 16)
docker compose -f docker-compose.ci.yml up -d --build --wait

# 2. API
npx newman run tests/api/atlas-seguridad.postman_collection.json \
  -e tests/api/atlas-ci.postman_environment.json --insecure

# 3. E2E (Chromium, Firefox, WebKit, Android, iPhone)
cd tests/e2e && npm ci && npx playwright install --with-deps && npx playwright test

# 4. Carga
k6 run tests/perf/contratos-carga.js
```

## Secretos requeridos en GitHub (Settings → Secrets and variables → Actions)

`SONAR_TOKEN`, `SONAR_HOST_URL`, `CI_JWT_SECRET`, `CI_DB_PASSWORD`,
`CI_PASS_ADMIN_A`, `CI_PASS_EDITOR_A`, `CI_PASS_ADMIN_B`, `K6_PASS_CARGA`.
Ninguna credencial se escribe en el repositorio (ver INC-07).

## Protección de rama recomendada para `main`

- Exigir que pasen las etapas 1 a 6 antes de integrar.
- Exigir 1 revisión aprobada (2 si el PR toca autenticación o autorización).
- Ambiente `production` con revisores obligatorios: QA Lead y representante de CreaLab.
- Fijar las acciones de terceros por SHA de commit en producción real.
