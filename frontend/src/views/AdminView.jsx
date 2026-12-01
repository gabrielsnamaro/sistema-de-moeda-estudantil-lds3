import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, RotateCcw, Save, Settings } from 'lucide-react';
import { consultarConfiguracoes, atualizarConfiguracoes } from '../services/api';
import { ListSkeleton } from '../components/Skeletons';
import { useMascot } from '../contexts/MascotContext';
import { useToast } from '../contexts/ToastContext';

// Release 3 — painel do administrador para as configurações globais.
// No backend, todos os módulos leem estes valores da mesma instância (GerenciadorConfiguracoes, Singleton).
const CAMPOS = [
  {
    id: 'moedasSemestraisProfessor',
    rotulo: 'Moedas por semestre (professor)',
    unidade: 'moedas',
    ajuda: 'Cota creditada a cada professor em 1º de janeiro e 1º de julho.',
  },
  {
    id: 'validadeCupomDias',
    rotulo: 'Validade do cupom',
    unidade: 'dias',
    ajuda: 'Prazo para usar o cupom após o resgate. Depois disso, ele expira. Máximo de 365 dias.',
  },
  {
    id: 'custoMaximoVantagem',
    rotulo: 'Custo máximo de uma vantagem',
    unidade: 'moedas',
    ajuda: 'Limite do custo que uma empresa parceira pode definir ao cadastrar uma vantagem.',
  },
  {
    id: 'valorMaximoEnvioPorTransacao',
    rotulo: 'Valor máximo por envio',
    unidade: 'moedas',
    ajuda: 'Limite de moedas que um professor pode enviar a um aluno em uma única transação.',
  },
];

function paraFormulario(config) {
  return Object.fromEntries(CAMPOS.map((c) => [c.id, config?.[c.id] ?? '']));
}

export default function AdminView() {
  const [atual, setAtual] = useState(null);
  const [form, setForm] = useState(paraFormulario(null));
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const { notify } = useToast();
  const { setContext } = useMascot();

  useEffect(() => {
    setContext('administrador');
  }, [setContext]);

  useEffect(() => {
    let ativo = true;
    consultarConfiguracoes()
      .then((config) => {
        if (!ativo) return;
        setAtual(config);
        setForm(paraFormulario(config));
      })
      .catch((err) => ativo && setErro(err.message || 'Não foi possível carregar as configurações.'))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, []);

  const alterado = atual && CAMPOS.some((c) => String(form[c.id]) !== String(atual[c.id]));

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setSucesso('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErro('');
    setSucesso('');
    setSalvando(true);
    try {
      const dados = Object.fromEntries(CAMPOS.map((c) => [c.id, Number(form[c.id])]));
      const salvo = await atualizarConfiguracoes(dados);
      setAtual(salvo);
      setForm(paraFormulario(salvo));
      setSucesso('Configurações salvas. Todos os módulos já estão usando os novos valores.');
      notify('Configurações atualizadas!', 'success');
    } catch (err) {
      setErro(err.message || 'Não foi possível salvar as configurações.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="card">
      <div className="card-header">
        <div className="card-title-group">
          <h2 className="card-title">
            <Settings size={20} style={{ color: 'var(--accent)' }} />
            Configurações do sistema
          </h2>
          <p className="card-subtitle">
            Parâmetros globais compartilhados por todos os módulos da plataforma
          </p>
        </div>
      </div>

      {erro && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} />
          <span>{erro}</span>
        </div>
      )}
      {sucesso && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={18} />
          <span>{sucesso}</span>
        </div>
      )}

      {carregando ? (
        <ListSkeleton rows={4} />
      ) : (
        <form onSubmit={handleSubmit} className="form-grid">
          {CAMPOS.map((campo) => (
            <div className="form-group" key={campo.id}>
              <label htmlFor={campo.id}>
                {campo.rotulo} ({campo.unidade})
              </label>
              <input
                id={campo.id}
                name={campo.id}
                type="number"
                min="1"
                max={campo.id === 'validadeCupomDias' ? 365 : undefined}
                step="1"
                required
                value={form[campo.id]}
                onChange={handleChange}
              />
              <span className="form-hint">{campo.ajuda}</span>
            </div>
          ))}

          <div className="form-actions" style={{ gridColumn: '1 / -1' }}>
            <button type="submit" className="btn btn-primary" disabled={salvando || !alterado}>
              <Save size={16} />
              {salvando ? 'Salvando...' : 'Salvar configurações'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={salvando || !alterado}
              onClick={() => setForm(paraFormulario(atual))}
            >
              <RotateCcw size={16} />
              Desfazer alterações
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
