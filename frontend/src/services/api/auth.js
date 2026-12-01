import { request } from './client';

export function login(loginUsuario, senha) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ login: loginUsuario, senha }),
  });
}

export function logout() {
  return request('/auth/logout', { method: 'POST' });
}
