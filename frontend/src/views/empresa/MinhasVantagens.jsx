import { useEffect, useState } from 'react';
import { AlertCircle, Coins, Edit3, Gift, Plus, Trash2 } from 'lucide-react';
import { atualizarVantagem, criarVantagem, excluirVantagem, listarMinhasVantagens } from '../../services/api/benefits';
import { consultarConfiguracoes } from '../../services/api/configuration';
import BotAvatar from '../../components/BotAvatar';
import { ConfirmModal } from '../../components/ConfirmModal';
import PreviewImagem from '../../components/PreviewImagem';
import { ListSkeleton } from '../../components/Skeletons';
import { useMascot } from '../../contexts/MascotContext';
import { useToast } from '../../contexts/ToastContext';

const ESTADO_INICIAL_VANTAGEM = {
  titulo: '',
  descricao: '',
  fotoProduto: '',
  custoMoedas: '',
};
export default function MinhasVantagens({ nomeEmpresa }) {
  const [vantagens, setVantagens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [form, setForm] = useState(ESTADO_INICIAL_VANTAGEM);
  const [editandoId, setEditandoId] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [excluindoAlvo, setExcluindoAlvo] = useState(null);
  const [excluindo, setExcluindo] = useState(false);
  const [custoMaximo, setCustoMaximo] = useState(null);
  const [mensagemErro, setMensagemErro] = useState('');

  const { react } = useMascot();
  const { notify } = useToast();

  async function carregarVantagens() {
    setCarregando(true);
    setMensagemErro('');
    try {
      const lista = await listarMinhasVantagens();
      setVantagens(Array.isArray(lista) ? lista : []);
    } catch (error) {
      setMensagemErro(error.message || 'Não foi possível carregar as vantagens.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarVantagens();
  }, []);

  useEffect(() => {
    let ativo = true;
    consultarConfiguracoes()
      .then((config) => {
        if (!ativo || !config) return;
        if (config.custoMaximoVantagem) {
          setCustoMaximo(Number(config.custoMaximoVantagem));
        }
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function iniciarEdicao(vantagem) {
    setEditandoId(vantagem.id);
    setForm({
      titulo: vantagem.titulo || '',
      descricao: vantagem.descricao || '',
      fotoProduto: vantagem.fotoProduto || '',
      custoMoedas: vantagem.custoMoedas !== undefined ? String(vantagem.custoMoedas) : '',
    });
    setMensagemErro('');
    react(`Editando "${vantagem.titulo}".`, { nextState: 'thinking', nextMood: 'neutral', durationMs: 3000 });
  }

  function cancelarEdicao() {
    setEditandoId(null);
    setForm(ESTADO_INICIAL_VANTAGEM);
    setMensagemErro('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMensagemErro('');
    setSalvando(true);
    react(editandoId !== null ? 'Atualizando vantagem...' : 'Publicando nova vantagem...', {
      nextState: 'working',
      nextMood: 'neutral',
      durationMs: 0,
    });

    const payload = {
      titulo: form.titulo.trim(),
      descricao: form.descricao.trim(),
      fotoProduto: form.fotoProduto.trim(),
      custoMoedas: Number(form.custoMoedas),
    };

    try {
      if (editandoId !== null) {
        await atualizarVantagem(editandoId, payload);
        notify('Vantagem atualizada com sucesso!', 'success');
        react('Vantagem atualizada no catálogo!', { nextState: 'done', nextMood: 'happy' });
      } else {
        await criarVantagem(payload);
        notify('Vantagem cadastrada no catálogo!', 'success');
        react('Nova vantagem publicada para os estudantes!', { nextState: 'done', nextMood: 'happy' });
      }
      setEditandoId(null);
      setForm(ESTADO_INICIAL_VANTAGEM);
      await carregarVantagens();
    } catch (error) {
      const msg = error.message || 'Erro ao salvar a vantagem.';
      setMensagemErro(msg);
      react(msg, { nextState: 'blocked', nextMood: 'neutral', durationMs: 5000 });
      notify(msg, 'error');
    } finally {
      setSalvando(false);
    }
  }

  async function confirmarExclusao() {
    if (!excluindoAlvo) return;
    setExcluindo(true);
    setMensagemErro('');
    try {
      await excluirVantagem(excluindoAlvo.id);
      if (editandoId === excluindoAlvo.id) {
        cancelarEdicao();
      }
      notify(`Vantagem "${excluindoAlvo.titulo}" removida do catálogo.`, 'success');
      react('Vantagem desativada.', { nextState: 'idle', nextMood: 'neutral' });
      setExcluindoAlvo(null);
      await carregarVantagens();
    } catch (error) {
      const msg = error.message || 'Erro ao excluir a vantagem.';
      setMensagemErro(msg);
      notify(msg, 'error');
      setExcluindoAlvo(null);
    } finally {
      setExcluindo(false);
    }
  }

  const temPreview = form.titulo.trim() || form.descricao.trim() || form.fotoProduto.trim() || form.custoMoedas;

  return (
    <div>
      {mensagemErro && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} />
          <span>{mensagemErro}</span>
        </div>
      )}

      <div className="dashboard-split">
        <section className="card">
          <div className="card-header">
            <div className="card-title-group">
              <h2 className="card-title">
                {editandoId !== null ? <Edit3 size={19} style={{ color: 'var(--accent)' }} /> : <Plus size={20} style={{ color: 'var(--accent)' }} />}
                {editandoId !== null ? 'Editar vantagem' : 'Nova vantagem'}
              </h2>
              <p className="card-subtitle">
                Publique produtos ou descontos que alunos podem resgatar com moedas
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="form-grid form-grid-single">
            <div className="form-group">
              <label htmlFor="vantagem-titulo">Título *</label>
              <input
                id="vantagem-titulo"
                name="titulo"
                type="text"
                required
                placeholder="Ex.: 20% de desconto em livros técnicos"
                value={form.titulo}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="vantagem-descricao">Descrição *</label>
              <textarea
                id="vantagem-descricao"
                name="descricao"
                rows={3}
                required
                placeholder="Descreva a vantagem oferecida ao aluno."
                value={form.descricao}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="vantagem-foto">URL da foto do produto *</label>
              <input
                id="vantagem-foto"
                name="fotoProduto"
                type="url"
                required
                placeholder="https://images.unsplash.com/..."
                value={form.fotoProduto}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="vantagem-custo">Custo em moedas *</label>
              <input
                id="vantagem-custo"
                name="custoMoedas"
                type="number"
                min="1"
                max={custoMaximo ?? undefined}
                step="1"
                required
                placeholder="Ex.: 50"
                value={form.custoMoedas}
                onChange={handleChange}
              />
              {custoMaximo !== null && (
                <span className="form-hint">
                  Custo máximo permitido: {custoMaximo.toLocaleString('pt-BR')} moedas.
                </span>
              )}
            </div>

            {temPreview && (
              <div className="preview-box">
                <div className="preview-label">Pré-visualização no catálogo</div>
                <article className="vantagem-card" style={{ pointerEvents: 'none' }}>
                  <div className="vantagem-media" style={{ height: 140 }}>
                    <PreviewImagem
                      src={form.fotoProduto.trim()}
                      alt={form.titulo || 'Prévia'}
                      emptyLabel="Informe uma URL de imagem"
                      errorLabel="Não foi possível carregar a imagem"
                      iconSize={24}
                    />
                    {form.custoMoedas && (
                      <span className="vantagem-price-tag">
                        <Coins size={12} />
                        {form.custoMoedas} moedas
                      </span>
                    )}
                  </div>
                  <div className="vantagem-body" style={{ padding: '0.85rem' }}>
                    <span className="vantagem-partner">{nomeEmpresa || 'Sua empresa'}</span>
                    <h3 className="vantagem-title">{form.titulo.trim() || 'Título da vantagem'}</h3>
                    <p className="vantagem-desc">
                      {form.descricao.trim() || 'Descrição aparecerá aqui...'}
                    </p>
                  </div>
                </article>
              </div>
            )}

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={salvando}>
                {salvando ? 'Salvando...' : editandoId !== null ? 'Salvar alterações' : 'Publicar vantagem'}
              </button>

              {editandoId !== null && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={cancelarEdicao}
                  disabled={salvando}
                >
                  Cancelar edição
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="card">
          <div className="card-header">
            <div className="card-title-group">
              <h2 className="card-title">
                <Gift size={20} style={{ color: 'var(--coin)' }} />
                Vantagens cadastradas ({vantagens.length})
              </h2>
              <p className="card-subtitle">Gerencie os itens ativos visíveis aos estudantes</p>
            </div>
          </div>

          {carregando ? (
            <ListSkeleton rows={4} />
          ) : vantagens.length === 0 ? (
            <div className="empty-panel">
              <BotAvatar size={76} state="waiting" mood="neutral" material="fluffy" followPointer />
              <h3>Nenhuma vantagem cadastrada ainda</h3>
              <p>Use o formulário ao lado para publicar o primeiro benefício da sua empresa.</p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Foto</th>
                    <th>Vantagem</th>
                    <th>Custo</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {vantagens.map((vantagem) => (
                    <tr key={vantagem.id}>
                      <td>
                        {vantagem.fotoProduto ? (
                          <img
                            className="vantagem-thumb"
                            src={vantagem.fotoProduto}
                            alt={`Foto de ${vantagem.titulo}`}
                          />
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <strong>{vantagem.titulo}</strong>
                        <div className="form-hint" style={{ marginTop: 2 }}>
                          {vantagem.descricao || '—'}
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-coins">
                          <Coins size={12} />
                          {vantagem.custoMoedas}
                        </span>
                      </td>
                      <td>
                        <div className="form-actions" style={{ marginTop: 0 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => iniciarEdicao(vantagem)}
                          >
                            <Edit3 size={13} />
                            Editar
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => setExcluindoAlvo(vantagem)}
                          >
                            <Trash2 size={13} />
                            Excluir
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <ConfirmModal
        open={Boolean(excluindoAlvo)}
        title="Remover vantagem do catálogo?"
        description={
          excluindoAlvo
            ? `A vantagem "${excluindoAlvo.titulo}" será desativada e não aparecerá mais para novos resgates.`
            : ''
        }
        confirmLabel="Remover vantagem"
        variant="danger"
        loading={excluindo}
        onConfirm={confirmarExclusao}
        onClose={() => setExcluindoAlvo(null)}
      />
    </div>
  );
}
