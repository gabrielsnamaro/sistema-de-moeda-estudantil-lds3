export const INITIAL_FORM = {
  nome: '',
  email: '',
  login: '',
  senha: '',
  cpf: '',
  rg: '',
  endereco: '',
  curso: '',
  instituicaoEnsinoId: '',
};

export function formDoAluno(aluno) {
  if (!aluno) return INITIAL_FORM;
  return {
    nome: aluno.nome || '',
    email: aluno.email || '',
    login: aluno.login || '',
    senha: '',
    cpf: aluno.cpf || '',
    rg: aluno.rg || '',
    endereco: aluno.endereco || '',
    curso: aluno.curso || '',
    instituicaoEnsinoId:
      aluno.instituicaoEnsinoId !== null && aluno.instituicaoEnsinoId !== undefined
        ? String(aluno.instituicaoEnsinoId)
        : '',
  };
}

export function formatarData(valor) {
  if (!valor) return '—';
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return valor;
  return data.toLocaleString('pt-BR');
}
