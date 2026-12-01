import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Coins, Gift, Search, Sparkles } from 'lucide-react';
import AnimatedNumber from '../../components/AnimatedNumber';
import BotAvatar from '../../components/BotAvatar';
import PreviewImagem from '../../components/PreviewImagem';
import { CatalogSkeleton } from '../../components/Skeletons';
import { ConfirmModal, CupomModal } from '../../components/ConfirmModal';
import useStudentBenefits from './hooks/useStudentBenefits';

export default function VantagensAluno({ onResgateConcluido }) {
  const {
    saldo,
    vantagens,
    carregando,
    confirmando,
    setConfirmando,
    resgatandoId,
    erro,
    resultado,
    setResultado,
    confirmarResgate,
  } = useStudentBenefits(onResgateConcluido);
  const [busca, setBusca] = useState('');
  const [somenteAcessiveis, setSomenteAcessiveis] = useState(false);

  const acessiveisCount = useMemo(
    () => vantagens.filter((v) => saldo >= v.custoMoedas).length,
    [vantagens, saldo],
  );

  const vantagensFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return vantagens.filter((v) => {
      if (somenteAcessiveis && saldo < v.custoMoedas) return false;
      if (!termo) return true;
      return (
        v.titulo?.toLowerCase().includes(termo) ||
        v.descricao?.toLowerCase().includes(termo) ||
        v.empresaNome?.toLowerCase().includes(termo)
      );
    });
  }, [vantagens, busca, somenteAcessiveis, saldo]);

  return (
    <div>
      <div className="kpi-strip">
        <div className="kpi-card kpi-card-highlight">
          <div>
            <div className="kpi-label">Seu saldo</div>
            <div className="kpi-value">
              <AnimatedNumber value={saldo} />
            </div>
            <div className="kpi-meta">moedas disponíveis</div>
          </div>
          <div className="kpi-icon kpi-icon-coin">
            <Coins size={22} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Catálogo ativo</div>
            <div className="kpi-value">
              <AnimatedNumber value={vantagens.length} />
            </div>
            <div className="kpi-meta">vantagens cadastradas</div>
          </div>
          <div className="kpi-icon kpi-icon-accent">
            <Gift size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Ao seu alcance</div>
            <div className="kpi-value" style={{ color: 'var(--success)' }}>
              <AnimatedNumber value={acessiveisCount} />
            </div>
            <div className="kpi-meta">disponíveis com seu saldo</div>
          </div>
          <div className="kpi-icon kpi-icon-success">
            <Sparkles size={20} />
          </div>
        </div>
      </div>

      <section className="card">
        <div className="catalog-toolbar">
          <div className="card-title-group">
            <h2 className="card-title">
              <Gift size={20} style={{ color: 'var(--accent)' }} />
              Catálogo de vantagens
            </h2>
            <p className="card-subtitle">Troque suas moedas por benefícios das empresas parceiras</p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <div className="search-input-wrap">
              <Search size={15} />
              <input
                type="search"
                placeholder="Buscar vantagem ou parceiro..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                aria-label="Buscar vantagens"
              />
            </div>

            <button
              type="button"
              className={`pill-btn ${somenteAcessiveis ? 'active' : ''}`}
              onClick={() => setSomenteAcessiveis((prev) => !prev)}
            >
              Posso resgatar ({acessiveisCount})
            </button>
          </div>
        </div>

        {erro && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} />
            <span>{erro}</span>
          </div>
        )}

        {carregando ? (
          <CatalogSkeleton count={6} />
        ) : vantagensFiltradas.length === 0 ? (
          <div className="empty-panel">
            <BotAvatar size={78} state="waiting" mood="neutral" material="fluffy" followPointer />
            <h3>Nenhuma vantagem encontrada</h3>
            <p>
              {vantagens.length === 0
                ? 'Ainda não há vantagens cadastradas pelas empresas parceiras.'
                : 'Tente limpar a busca ou desativar o filtro de saldo para ver todo o catálogo.'}
            </p>
            {(busca || somenteAcessiveis) && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setBusca('');
                  setSomenteAcessiveis(false);
                }}
              >
                Limpar filtros
              </button>
            )}
          </div>
        ) : (
          <div className="vantagens-grid">
            {vantagensFiltradas.map((vantagem, idx) => {
              const insuficiente = saldo < vantagem.custoMoedas;
              const faltam = Math.max(0, vantagem.custoMoedas - saldo);
              return (
                <motion.article
                  key={vantagem.id}
                  className="vantagem-card"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: Math.min(idx * 0.04, 0.28) }}
                  whileHover={{ y: -3 }}
                >
                  <div className="vantagem-media">
                    <PreviewImagem src={vantagem.fotoProduto} alt={vantagem.titulo} />
                    <span className="vantagem-price-tag">
                      <Coins size={13} />
                      {vantagem.custoMoedas} moedas
                    </span>
                  </div>

                  <div className="vantagem-body">
                    <span className="vantagem-partner">{vantagem.empresaNome}</span>
                    <h3 className="vantagem-title">{vantagem.titulo}</h3>
                    <p className="vantagem-desc">{vantagem.descricao}</p>

                    <div className="vantagem-footer">
                      {insuficiente ? (
                        <span className="form-hint">Faltam {faltam} moedas</span>
                      ) : (
                        <span className="badge badge-success">Disponível</span>
                      )}

                      <motion.button
                        type="button"
                        className={`btn btn-sm ${insuficiente ? 'btn-secondary' : 'btn-coin'}`}
                        onClick={() => setConfirmando(vantagem)}
                        disabled={insuficiente || resgatandoId !== null}
                        whileTap={{ scale: 0.96 }}
                      >
                        {insuficiente
                          ? 'Saldo insuficiente'
                          : resgatandoId === vantagem.id
                            ? 'Resgatando...'
                            : 'Resgatar'}
                      </motion.button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmModal
        open={Boolean(confirmando)}
        title="Confirmar resgate"
        description={
          confirmando
            ? `Deseja resgatar "${confirmando.titulo}" (${confirmando.empresaNome}) por ${confirmando.custoMoedas} moedas? Seu saldo restante será de ${Math.max(
                0,
                saldo - confirmando.custoMoedas,
              )} moedas.`
            : ''
        }
        confirmLabel="Confirmar resgate"
        loading={resgatandoId !== null}
        onConfirm={confirmarResgate}
        onClose={() => setConfirmando(null)}
      />

      <CupomModal resultado={resultado} onClose={() => setResultado(null)} />
    </div>
  );
}
