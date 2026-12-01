import { request } from './client';

export function listarVantagens() {
  return request('/vantagens');
}

export function listarMinhasVantagens() {
  return request('/vantagens/minhas');
}

export function criarVantagem(dados) {
  return request('/vantagens', {
    method: 'POST',
    body: JSON.stringify(dados),
  });
}

export function atualizarVantagem(id, dados) {
  return request(`/vantagens/${id}`, {
    method: 'PUT',
    body: JSON.stringify(dados),
  });
}

export function excluirVantagem(id) {
  return request(`/vantagens/${id}`, {
    method: 'DELETE',
  });
}

export function resgatarVantagem(id) {
  return request(`/vantagens/${id}/resgates`, {
    method: 'POST',
  });
}

export function listarMeusCupons() {
  return request('/vantagens/cupons');
}

export function cancelarCupom(id) {
  return request(`/vantagens/cupons/${id}/cancelamento`, { method: 'POST' });
}

export function listarCuponsDaEmpresa() {
  return request('/vantagens/cupons/empresa');
}

export function confirmarCupom(codigo) {
  return request(`/vantagens/cupons/${encodeURIComponent(codigo.trim())}/confirmacao`, {
    method: 'POST',
  });
}
