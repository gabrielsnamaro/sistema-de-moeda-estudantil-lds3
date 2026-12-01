export { limparSessao, obterSessao, salvarSessao } from './api/client';
export { login, logout } from './api/auth';
export {
  atualizarAluno,
  buscarAlunoPorId,
  criarAluno,
  excluirAluno,
  listarInstituicoes,
} from './api/students';
export {
  atualizarEmpresa,
  buscarEmpresaPorId,
  criarEmpresa,
  excluirEmpresa,
  listarEmpresas,
} from './api/companies';
export { consultarExtrato, enviarMoedas, listarAlunosDaInstituicao } from './api/coins';
export {
  atualizarVantagem,
  cancelarCupom,
  confirmarCupom,
  criarVantagem,
  excluirVantagem,
  listarCuponsDaEmpresa,
  listarMeusCupons,
  listarMinhasVantagens,
  listarVantagens,
  resgatarVantagem,
} from './api/benefits';
export { atualizarConfiguracoes, consultarConfiguracoes } from './api/configuration';
