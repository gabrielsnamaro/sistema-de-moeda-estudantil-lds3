import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, User } from 'lucide-react';
import { atualizarAluno, criarAluno, listarInstituicoes } from '../../services/api/students';
import { useMascot } from '../../contexts/MascotContext';
import { useToast } from '../../contexts/ToastContext';
import { formDoAluno, INITIAL_FORM } from './utils';

export function AlunoForm({ alunoInicial = null, onSalvo }) {
  const edicao = alunoInicial !== null;
  const [instituicoes, setInstituicoes] = useState([]);
  const [form, setForm] = useState(() => formDoAluno(alunoInicial));
  const [sucesso, setSucesso] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const { react } = useMascot();
  const { notify } = useToast();

  useEffect(() => {
    let ativo = true;
    listarInstituicoes()
      .then((lista) => {
        if (ativo) setInstituicoes(Array.isArray(lista) ? lista : []);
      })
      .catch((err) => {
        if (ativo) setErro(err.message || 'Não foi possível carregar as instituições.');
      });
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    setForm(formDoAluno(alunoInicial));
  }, [alunoInicial]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function limparFormulario() {
    setForm(formDoAluno(alunoInicial));
    setErro('');
    setSucesso('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSucesso('');
    setErro('');
    setSalvando(true);
    react('Salvando seus dados de estudante...', { nextState: 'working', nextMood: 'neutral', durationMs: 0 });

    const payload = {
      ...form,
      instituicaoEnsinoId: Number(form.instituicaoEnsinoId),
    };

    try {
      let salvo;
      if (edicao) {
        salvo = await atualizarAluno(alunoInicial.id, payload);
        setSucesso('Seus dados foram atualizados com sucesso.');
        setForm((prev) => ({ ...prev, senha: '' }));
        react('Perfil atualizado!', { nextState: 'done', nextMood: 'happy' });
        notify('Dados do aluno atualizados!', 'success');
      } else {
        salvo = await criarAluno(payload);
        setSucesso('Aluno cadastrado com sucesso.');
        setForm(INITIAL_FORM);
        react('Conta de aluno criada! Bem-vindo(a)!', { nextState: 'done', nextMood: 'happy' });
      }
      onSalvo?.(salvo);
    } catch (err) {
      const msg = err.message || 'Erro ao salvar os dados do aluno.';
      setErro(msg);
      react(msg, { nextState: 'blocked', nextMood: 'neutral', durationMs: 5000 });
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="card">
      <div className="card-header">
        <div className="card-title-group">
          <h2 className="card-title">
            <User size={20} style={{ color: 'var(--accent)' }} />
            {edicao ? 'Meus dados' : 'Cadastro de aluno'}
          </h2>
          <p className="card-subtitle">
            {edicao
              ? 'Mantenha seus dados acadêmicos e de contato atualizados.'
              : 'Crie sua conta para receber moedas dos professores e resgatar vantagens.'}
          </p>
        </div>
      </div>

      {sucesso && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={18} />
          <span>{sucesso}</span>
        </div>
      )}
      {erro && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} />
          <span>{erro}</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="aluno-nome">Nome completo *</label>
            <input
              id="aluno-nome"
              name="nome"
              type="text"
              value={form.nome}
              onChange={handleChange}
              placeholder="Ex.: Ana Clara Souza"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="aluno-email">E-mail *</label>
            <input
              id="aluno-email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Ex.: ana.souza@sga.pucminas.br"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="aluno-login">Login *</label>
            <input
              id="aluno-login"
              name="login"
              type="text"
              value={form.login}
              onChange={handleChange}
              placeholder="Ex.: anaclara"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="aluno-senha">Senha {edicao ? '(opcional)' : '*'}</label>
            <input
              id="aluno-senha"
              name="senha"
              type="password"
              value={form.senha}
              onChange={handleChange}
              placeholder={
                edicao ? 'Deixe em branco para manter a senha atual' : 'Informe a senha de acesso'
              }
              required={!edicao}
            />
          </div>

          <div className="form-group">
            <label htmlFor="aluno-cpf">CPF *</label>
            <input
              id="aluno-cpf"
              name="cpf"
              type="text"
              value={form.cpf}
              onChange={handleChange}
              placeholder="Ex.: 123.456.789-00"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="aluno-rg">RG *</label>
            <input
              id="aluno-rg"
              name="rg"
              type="text"
              value={form.rg}
              onChange={handleChange}
              placeholder="Ex.: MG-12.345.678"
              required
            />
          </div>

          <div className="form-group form-span-2">
            <label htmlFor="aluno-endereco">Endereço *</label>
            <input
              id="aluno-endereco"
              name="endereco"
              type="text"
              value={form.endereco}
              onChange={handleChange}
              placeholder="Ex.: Rua das Flores, 120 - Lourdes, Belo Horizonte - MG"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="aluno-curso">Curso *</label>
            <input
              id="aluno-curso"
              name="curso"
              type="text"
              value={form.curso}
              onChange={handleChange}
              placeholder="Ex.: Engenharia de Software"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="aluno-instituicao">Instituição de ensino *</label>
            <select
              id="aluno-instituicao"
              name="instituicaoEnsinoId"
              value={form.instituicaoEnsinoId}
              onChange={handleChange}
              required
            >
              <option value="">Selecione uma instituição</option>
              {instituicoes.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.nome}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-actions" style={{ marginTop: '1.2rem' }}>
          <button type="submit" className="btn btn-primary" disabled={salvando}>
            {salvando ? 'Salvando...' : edicao ? 'Salvar alterações' : 'Criar conta de aluno'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={limparFormulario}
            disabled={salvando}
          >
            {edicao ? 'Desfazer alterações' : 'Limpar'}
          </button>
        </div>
      </form>
    </section>
  );
}
