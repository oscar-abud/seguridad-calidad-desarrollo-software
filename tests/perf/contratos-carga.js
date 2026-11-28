// CP-PERF-01 / CP-PERF-02 – Carga con 200 usuarios concurrentes.
// k6 finaliza con código distinto de 0 si se incumple algún umbral, lo que
// detiene el pipeline. Regresión de INC-04 en GET /api/contratos.
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.K6_BASE_URL || 'https://localhost:8443/api';

export const options = {
  insecureSkipTLSVerify: true,
  scenarios: {
    carga_nominal: {
      executor: 'ramping-vus',
      stages: [
        { duration: '5m', target: 200 },   // rampa
        { duration: '20m', target: 200 },  // sostenida
        { duration: '2m', target: 0 },     // descenso
      ],
    },
  },
  thresholds: {
    'http_req_duration{tipo:crud}': ['p(95)<300'],
    'http_req_duration{endpoint:listar_contratos}': ['p(95)<300'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
  },
};

let csrf = null;

function iniciarSesion() {
  // Cada usuario virtual usa su propia cuenta sintética y su propio cookie jar.
  const r = http.post(`${BASE}/auth/login`, JSON.stringify({
    email: `carga_${__VU}@test.cl`, password: __ENV.K6_PASS_CARGA,
  }), { headers: { 'Content-Type': 'application/json' }, tags: { tipo: 'login' } });
  check(r, { 'login 200': x => x.status === 200 });
  csrf = r.json('csrfToken');
}

export default function () {
  if (!csrf) iniciarSesion();
  const h = { headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf } };
  const p = Math.random();

  if (p < 0.30) {                                   // 30 % listar clientes
    const r = http.get(`${BASE}/clientes?limit=20`, { tags: { tipo: 'crud', endpoint: 'listar_clientes' } });
    check(r, { 'clientes 200': x => x.status === 200 });
  } else if (p < 0.60) {                            // 30 % listar contratos (INC-04)
    const r = http.get(`${BASE}/contratos?estado=vence&limit=20`, { tags: { tipo: 'crud', endpoint: 'listar_contratos' } });
    check(r, { 'contratos 200': x => x.status === 200 });
  } else if (p < 0.80) {                            // 20 % crear
    const r = http.post(`${BASE}/clientes`, JSON.stringify({
      nombre: `Carga ${__VU}-${__ITER}`, rut: '11.111.111-1', email: `c${__VU}.${__ITER}@test.cl`,
    }), Object.assign({ tags: { tipo: 'crud', endpoint: 'crear_cliente' } }, h));
    check(r, { 'crear 201': x => x.status === 201 });
  } else if (p < 0.95) {                            // 15 % actualizar
    const lista = http.get(`${BASE}/clientes?limit=1`, { tags: { tipo: 'crud', endpoint: 'listar_clientes' } });
    const id = lista.json('data.0.id');
    if (id) {
      const r = http.put(`${BASE}/clientes/${id}`, JSON.stringify({ telefono: '+56 9 1234 5678' }),
        Object.assign({ tags: { tipo: 'crud', endpoint: 'actualizar_cliente' } }, h));
      check(r, { 'actualizar 200': x => x.status === 200 });
    }
  } else {                                          // 5 % eliminación lógica
    const nuevo = http.post(`${BASE}/clientes`, JSON.stringify({ nombre: 'Temporal', rut: '11.111.111-1' }),
      Object.assign({ tags: { tipo: 'crud', endpoint: 'crear_cliente' } }, h));
    const r = http.del(`${BASE}/clientes/${nuevo.json('id')}`, null,
      Object.assign({ tags: { tipo: 'crud', endpoint: 'eliminar_cliente' } }, h));
    check(r, { 'eliminar 204': x => x.status === 204 });
  }
  sleep(1 + Math.random() * 2);                     // espera de 1 a 3 s entre acciones
}
