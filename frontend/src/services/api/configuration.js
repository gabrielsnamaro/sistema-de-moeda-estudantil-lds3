import { request } from './client';

export function consultarConfiguracoes() {
  return request('/configuracoes');
}

export function atualizarConfiguracoes(dados) {
  return request('/configuracoes', {
    method: 'PUT',
    body: JSON.stringify(dados),
  });
}
