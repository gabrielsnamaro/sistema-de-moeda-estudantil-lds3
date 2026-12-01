import { request } from './client';

export function listarInstituicoes() {
  return request('/instituicoes');
}

export function buscarAlunoPorId(id) {
  return request(`/alunos/${id}`);
}

export function criarAluno(dados) {
  return request('/alunos', {
    method: 'POST',
    body: JSON.stringify(dados),
  });
}

export function atualizarAluno(id, dados) {
  return request(`/alunos/${id}`, {
    method: 'PUT',
    body: JSON.stringify(dados),
  });
}

export function excluirAluno(id) {
  return request(`/alunos/${id}`, {
    method: 'DELETE',
  });
}
