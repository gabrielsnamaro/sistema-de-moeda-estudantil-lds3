import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { limparSessao, request, salvarSessao } from './client.js';

const originalFetch = globalThis.fetch;
const originalSessionStorage = globalThis.sessionStorage;
const originalWindow = globalThis.window;

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalSessionStorage === undefined) {
    delete globalThis.sessionStorage;
  } else {
    globalThis.sessionStorage = originalSessionStorage;
  }
  if (originalWindow === undefined) {
    delete globalThis.window;
  } else {
    globalThis.window = originalWindow;
  }
});

function installSessionStorage() {
  const values = new Map();
  globalThis.sessionStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
}

test('request attaches the active bearer token and parses JSON success', async () => {
  installSessionStorage();
  salvarSessao({ token: 'test-token' });
  let fetchOptions;
  globalThis.fetch = async (_url, options) => {
    fetchOptions = options;
    return {
      status: 200,
      ok: true,
      json: async () => ({ ok: true }),
    };
  };

  const result = await request('/protected');

  assert.equal(fetchOptions.headers.Authorization, 'Bearer test-token');
  assert.deepEqual(result, { ok: true });
});

test('request clears an expired session and dispatches the expiry event', async () => {
  installSessionStorage();
  salvarSessao({ token: 'expired-token' });
  let eventDispatched = false;
  globalThis.window = {
    dispatchEvent: (event) => {
      eventDispatched = event.type === 'sessao-expirada';
    },
  };
  globalThis.fetch = async () => ({
    status: 401,
    ok: false,
    json: async () => ({ erro: 'Sessão inválida' }),
  });

  await assert.rejects(request('/protected'), { message: 'Sessão inválida', status: 401 });
  assert.equal(sessionStorage.getItem('moedaEstudantil.sessao'), null);
  assert.equal(eventDispatched, true);
  limparSessao();
});
