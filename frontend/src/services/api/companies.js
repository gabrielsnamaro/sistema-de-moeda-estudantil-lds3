import { request } from './client';

export function listarEmpresas() {
  return request('/empresas');
}

export function buscarEmpresaPorId(id) {
  return request(`/empresas/${id}`);
}

export function criarEmpresa(dados) {
  return request('/empresas', {
    method: 'POST',
    body: JSON.stringify(dados),
  });
}

export function atualizarEmpresa(id, dados) {
  return request(`/empresas/${id}`, {
    method: 'PUT',
    body: JSON.stringify(dados),
  });
}

export function excluirEmpresa(id) {
  return request(`/empresas/${id}`, {
    method: 'DELETE',
  });
}
