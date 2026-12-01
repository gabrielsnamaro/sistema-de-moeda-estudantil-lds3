import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, RotateCcw, Save, Settings } from 'lucide-react';
import { atualizarConfiguracoes, consultarConfiguracoes } from '../services/api/configuration';
import { ListSkeleton } from '../components/Skeletons';
import { useMascot } from '../contexts/MascotContext';
import { useToast } from '../contexts/ToastContext';

// Release 3 — painel do administrador para as configurações globais.
// No backend, todos os módulos leem estes valores da mesma instância (GerenciadorConfiguracoes, Singleton).
// Os limites máximos espelham ConfiguracaoSistema.MAX_* no backend.
const CAMPOS = [
  {
    id: 'moedasSemestraisProfessor',
    rotulo: 'Moedas por semestre (professor)',
    unidade: 'moedas',
    max: 100000,
    ajuda: 'Cota creditada a cada professor em 1º de janeiro e 1º de julho.',
  },
  {
    id: 'validadeCupomDias',
    rotulo: 'Validade do cupom',
    unidade: 'dias',
    max: 365,
    ajuda: 'Prazo para usar o cupom após o resgate. Depois disso, ele expira.',
  },
  {
    id: 'custoMaximoVantagem',
    rotulo: 'Custo máximo de uma vantagem',
    unidade: 'moedas',
    max: 1000000,
    ajuda: 'Limite do custo que uma empresa parceira pode definir ao cadastrar uma vantagem.',
  },
  {
    id: 'valorMaximoEnvioPorTransacao',
    rotulo: 'Valor máximo por envio',
    unidade: 'moedas',
    max: 100000,
    ajuda: 'Limite de moedas que um professor pode enviar a um aluno em uma única transação.',
  },
];

const formatarNumero = (n) => n.toLocaleString('pt-BR');

function paraFormulario(config) {
  return Object.fromEntries(CAMPOS.map((c) => [c.id, config?.[c.id] ?? '']));
}

// Retorna a mensagem de erro do campo, ou '' se o valor for válido.
function validarCampo(campo, valorBruto) {
  const texto = String(valorBruto ?? '').trim();
  if (texto === '') return 'Campo obrigatório.';
  if (!/^\d+$/.test(texto)) return 'Use apenas números inteiros (sem vírgula, ponto ou sinal).';
  const valor = Number(texto);
  if (valor < 1) return 'O valor deve ser maior que zero.';
  if (valor > campo.max) {
    return `O valor máximo permitido é ${formatarNumero(campo.max)} ${campo.unidade}.`;
  }
  return '';
}

function validarFormulario(form) {
  const erros = {};
  for (const campo of CAMPOS) {
    const msg = validarCampo(campo, form[campo.id]);
    if (msg) erros[campo.id] = msg;
  }
  return erros;
}

export default function AdminView() {
  const [atual, setAtual] = useState(null);
  const [form, setForm] = useState(paraFormulario(null));
  const [errosCampos, setErrosCampos] = useState({});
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
  const temErros = Object.keys(errosCampos).length > 0;

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setSucesso('');
    setErro('');
    // Valida enquanto digita, para o erro aparecer (e sumir) junto do campo.
    const campo = CAMPOS.find((c) => c.id === name);
    const msg = validarCampo(campo, value);
    setErrosCampos((prev) => {
      const proximo = { ...prev };
      if (msg) proximo[name] = msg;
      else delete proximo[name];
      return proximo;
    });
  }

  function desfazer() {
    setForm(paraFormulario(atual));
    setErrosCampos({});
    setErro('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErro('');
    setSucesso('');

    const erros = validarFormulario(form);
    setErrosCampos(erros);
    if (Object.keys(erros).length > 0) {
      setErro('Corrija os campos destacados antes de salvar.');
      return;
    }

    setSalvando(true);
    try {
      const dados = Object.fromEntries(CAMPOS.map((c) => [c.id, Number(form[c.id])]));
      const salvo = await atualizarConfiguracoes(dados);
      setAtual(salvo);
      setForm(paraFormulario(salvo));
      setSucesso('Configurações salvas. Todos os módulos já estão usando os novos valores.');
      notify('Configurações atualizadas!', 'success');
    } catch (err) {
      // O backend devolve { campos: { nomeDoCampo: mensagem } } quando o erro é de um campo.
      if (err.campos) setErrosCampos(err.campos);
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
        <form onSubmit={handleSubmit} className="form-grid" noValidate>
          {CAMPOS.map((campo) => {
            const erroCampo = errosCampos[campo.id];
            return (
              <div className="form-group" key={campo.id}>
                <label htmlFor={campo.id}>
                  {campo.rotulo} ({campo.unidade})
                </label>
                <input
                  id={campo.id}
                  name={campo.id}
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={String(campo.max).length + 1}
                  className={erroCampo ? 'input-invalido' : ''}
                  aria-invalid={Boolean(erroCampo)}
                  aria-describedby={`${campo.id}-ajuda`}
                  value={form[campo.id]}
                  onChange={handleChange}
                />
                {erroCampo ? (
                  <span className="form-erro-campo" id={`${campo.id}-ajuda`} role="alert">
                    <AlertCircle size={13} />
                    {erroCampo}
                  </span>
                ) : (
                  <span className="form-hint" id={`${campo.id}-ajuda`}>
                    {campo.ajuda} Entre 1 e {formatarNumero(campo.max)}.
                  </span>
                )}
              </div>
            );
          })}

          <div className="form-actions" style={{ gridColumn: '1 / -1' }}>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={salvando || !alterado || temErros}
            >
              <Save size={16} />
              {salvando ? 'Salvando...' : 'Salvar configurações'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={salvando || !alterado}
              onClick={desfazer}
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
