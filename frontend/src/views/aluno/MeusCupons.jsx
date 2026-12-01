import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Check, Coins, Copy, Ticket, XCircle } from 'lucide-react';
import StatusCupom, { podeSerUsado } from '../../components/StatusCupom';
import BotAvatar from '../../components/BotAvatar';
import { ConfirmModal } from '../../components/ConfirmModal';
import { ListSkeleton } from '../../components/Skeletons';
import { useToast } from '../../contexts/ToastContext';
import { formatarData } from './utils';
import useStudentCoupons from './hooks/useStudentCoupons';

export default function MeusCupons({ onCupomCancelado }) {
  const { cupons, carregando, erro, cancelando, cancelar } = useStudentCoupons(onCupomCancelado);
  const [copiadoId, setCopiadoId] = useState(null);
  const [cancelandoAlvo, setCancelandoAlvo] = useState(null);
  const { notify } = useToast();

  async function confirmarCancelamento() {
    if (!cancelandoAlvo) return;
    if (await cancelar(cancelandoAlvo)) setCancelandoAlvo(null);
  }

  async function copiar(cupom) {
    try {
      await navigator.clipboard.writeText(cupom.codigoGerado);
      setCopiadoId(cupom.id);
      notify(`Código ${cupom.codigoGerado} copiado!`, 'success', 2500);
      window.setTimeout(() => setCopiadoId(null), 2000);
    } catch {
      notify('Não foi possível copiar o código.', 'error');
    }
  }

  return (
    <section className="card">
      <div className="card-header">
        <div className="card-title-group">
          <h2 className="card-title">
            <Ticket size={20} style={{ color: 'var(--accent)' }} />
            Meus cupons ({cupons.length})
          </h2>
          <p className="card-subtitle">
            Apresente o código de conferência presencialmente na empresa parceira
          </p>
        </div>
      </div>

      {erro && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} />
          <span>{erro}</span>
        </div>
      )}

      {carregando ? (
        <ListSkeleton rows={3} />
      ) : cupons.length === 0 ? (
        <div className="empty-panel">
          <BotAvatar size={78} state="waiting" mood="neutral" material="fluffy" followPointer />
          <h3>Você ainda não resgatou nenhum cupom</h3>
          <p>Explore a aba Vantagens para trocar suas moedas acumuladas por benefícios.</p>
        </div>
      ) : (
        <div className="cupons-grid">
          {cupons.map((cupom, idx) => (
            <motion.article
              key={cupom.id}
              className={`cupom-ticket ${podeSerUsado(cupom) ? '' : 'inativo'}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: Math.min(idx * 0.04, 0.24) }}
            >
              <div className="cupom-ticket-top">
                <div>
                  <span className="vantagem-partner">{cupom.empresaNome}</span>
                  <h3 className="vantagem-title" style={{ marginTop: 2 }}>
                    {cupom.vantagemTitulo}
                  </h3>
                </div>
                <span className="badge badge-coins">
                  <Coins size={12} />
                  {cupom.custoMoedas}
                </span>
              </div>

              <div style={{ marginBottom: '0.5rem' }}>
                <StatusCupom status={cupom.status} />
              </div>

              <div className="cupom-ticket-code-row">
                <span className="cupom-codigo">{cupom.codigoGerado}</span>
                {podeSerUsado(cupom) && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => copiar(cupom)}
                  >
                    {copiadoId === cupom.id ? <Check size={14} /> : <Copy size={14} />}
                    {copiadoId === cupom.id ? 'Copiado' : 'Copiar'}
                  </button>
                )}
              </div>

              <div className="tx-date">Resgatado em {formatarData(cupom.dataGeracao)}</div>
              {cupom.status === 'AGUARDANDO_UTILIZACAO' && cupom.dataExpiracao && (
                <div className="tx-date">Válido até {formatarData(cupom.dataExpiracao)}</div>
              )}
              {cupom.status === 'CONFIRMADO' && cupom.dataUtilizacao && (
                <div className="tx-date">Utilizado em {formatarData(cupom.dataUtilizacao)}</div>
              )}

              {podeSerUsado(cupom) && (
                <div className="form-actions" style={{ marginTop: '0.6rem' }}>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setCancelandoAlvo(cupom)}
                  >
                    <XCircle size={14} />
                    Cancelar resgate
                  </button>
                </div>
              )}
            </motion.article>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelandoAlvo)}
        title="Cancelar este resgate?"
        description={
          cancelandoAlvo
            ? `O cupom ${cancelandoAlvo.codigoGerado} será invalidado e ${cancelandoAlvo.custoMoedas} moedas voltarão para o seu saldo.`
            : ''
        }
        confirmLabel="Cancelar resgate"
        cancelLabel="Manter cupom"
        variant="danger"
        loading={cancelando}
        onConfirm={confirmarCancelamento}
        onClose={() => setCancelandoAlvo(null)}
      />
    </section>
  );
}
