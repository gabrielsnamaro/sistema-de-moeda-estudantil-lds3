import { useEffect, useState } from 'react';
import { AlertCircle, Building2, CheckCircle2 } from 'lucide-react';
import { atualizarEmpresa, criarEmpresa } from '../../services/api/companies';
import { useMascot } from '../../contexts/MascotContext';
import { useToast } from '../../contexts/ToastContext';

export const ESTADO_INICIAL_FORM = {
  nome: '',
  cnpj: '',
  email: '',
  login: '',
  senha: '',
  descricao: '',
};

export function EmpresaParceiraForm({ empresaInicial = null, onSalvo }) {
  const edicao = Boolean(empresaInicial);
  const [form, setForm] = useState(ESTADO_INICIAL_FORM);
  const [salvando, setSalvando] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState('');
  const [mensagemErro, setMensagemErro] = useState('');

  const { react } = useMascot();
  const { notify } = useToast();

  useEffect(() => {
    if (empresaInicial) {
      setForm({
        nome: empresaInicial.nome || '',
        cnpj: empresaInicial.cnpj || '',
        email: empresaInicial.email || '',
        login: empresaInicial.login || '',
        senha: '',
        descricao: empresaInicial.descricao || '',
      });
    } else {
      setForm(ESTADO_INICIAL_FORM);
    }
  }, [empresaInicial]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMensagemSucesso('');
    setMensagemErro('');
    setSalvando(true);
    react('Salvando dados da empresa parceira...', {
      nextState: 'working',
      nextMood: 'neutral',
      durationMs: 0,
    });

    const payload = {
      nome: form.nome.trim(),
      cnpj: form.cnpj.trim(),
      email: form.email.trim(),
      login: form.login.trim(),
      senha: form.senha,
      descricao: form.descricao.trim(),
    };

    try {
      let empresaSalva;
      if (edicao) {
        empresaSalva = await atualizarEmpresa(empresaInicial.id, payload);
        if (!empresaSalva) {
          const { senha, ...semSenha } = payload;
          empresaSalva = { ...empresaInicial, ...semSenha };
        }
        setMensagemSucesso('Dados da empresa atualizados com sucesso!');
        react('Perfil da empresa atualizado!', { nextState: 'done', nextMood: 'happy' });
        notify('Dados da empresa atualizados!', 'success');
      } else {
        empresaSalva = await criarEmpresa(payload);
        setForm(ESTADO_INICIAL_FORM);
        setMensagemSucesso('Empresa parceira cadastrada com sucesso!');
        react('Empresa parceira cadastrada!', { nextState: 'done', nextMood: 'happy' });
      }
      onSalvo?.(empresaSalva);
    } catch (error) {
      const msg = error.message || 'Erro ao salvar os dados da empresa parceira.';
      setMensagemErro(msg);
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
            <Building2 size={20} style={{ color: 'var(--accent)' }} />
            {edicao ? 'Dados da empresa' : 'Cadastro de empresa parceira'}
          </h2>
          <p className="card-subtitle">
            {edicao
              ? 'Atualize as informações corporativas e o e-mail de conferência de cupons.'
              : 'Cadastre sua empresa para publicar benefícios no catálogo estudantil.'}
          </p>
        </div>
      </div>

      {mensagemSucesso && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={18} />
          <span>{mensagemSucesso}</span>
        </div>
      )}

      {mensagemErro && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} />
          <span>{mensagemErro}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="form-grid">
        <div className="form-group">
          <label htmlFor="empresa-nome">Razão Social / Nome Fantasia *</label>
          <input
            id="empresa-nome"
            name="nome"
            type="text"
            required
            placeholder="Ex.: Livraria Acadêmica Ltda"
            value={form.nome}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label htmlFor="empresa-cnpj">CNPJ *</label>
          <input
            id="empresa-cnpj"
            name="cnpj"
            type="text"
            required
            placeholder="Ex.: 12.345.678/0001-90"
            value={form.cnpj}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label htmlFor="empresa-email">E-mail Institucional *</label>
          <input
            id="empresa-email"
            name="email"
            type="email"
            required
            placeholder="Ex.: contato@parceira.com.br"
            value={form.email}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label htmlFor="empresa-login">Login de Acesso *</label>
          <input
            id="empresa-login"
            name="login"
            type="text"
            required
            placeholder="Ex.: livraria.academica"
            value={form.login}
            onChange={handleChange}
          />
        </div>

        <div className="form-group form-span-2">
          <label htmlFor="empresa-senha">
            Senha {edicao ? '(opcional na edição)' : '*'}
          </label>
          <input
            id="empresa-senha"
            name="senha"
            type="password"
            required={!edicao}
            placeholder={
              edicao ? 'Deixe em branco para manter a senha atual' : 'Informe a senha de acesso'
            }
            value={form.senha}
            onChange={handleChange}
          />
        </div>

        <div className="form-group form-span-2">
          <label htmlFor="empresa-descricao">Descrição / Ramo de Atuação</label>
          <textarea
            id="empresa-descricao"
            name="descricao"
            rows={3}
            placeholder="Ex.: Descontos em livros técnicos, materiais de papelaria e cursos."
            value={form.descricao}
            onChange={handleChange}
          />
        </div>

        <div className="form-actions form-span-2">
          <button type="submit" className="btn btn-primary" disabled={salvando}>
            {salvando ? 'Salvando...' : edicao ? 'Salvar alterações' : 'Cadastrar empresa'}
          </button>
        </div>
      </form>
    </section>
  );
}
