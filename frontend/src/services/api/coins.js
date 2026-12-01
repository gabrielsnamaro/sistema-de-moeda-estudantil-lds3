import { request } from './client';

export function listarAlunosDaInstituicao() {
  return request('/moedas/alunos');
}

export function consultarExtrato() {
  return request('/moedas/extrato');
}

export function enviarMoedas({ alunoId, valor, motivo }) {
  return request('/moedas/envios', {
    method: 'POST',
    body: JSON.stringify({ alunoId, valor, motivo }),
  });
}
