import { AlertCircle, CheckCircle2, ScanLine, Ticket } from 'lucide-react';
import StatusCupom from '../../components/StatusCupom';
import BotAvatar from '../../components/BotAvatar';
import { ListSkeleton } from '../../components/Skeletons';
import { formatarData } from '../../utils/formatters';
import usePartnerCoupons from './hooks/usePartnerCoupons';

// Release 3: a empresa confirma o uso do cupom (transição AGUARDANDO_UTILIZACAO -> CONFIRMADO).
export default function CuponsEmpresa() {
  const { cupons, carregando, erro, codigo, setCodigo, confirmando, confirmar } = usePartnerCoupons();

  return (
    <div className="dashboard-split">
      <section className="card">
        <div className="card-header">
          <div className="card-title-group">
            <h2 className="card-title">
              <ScanLine size={20} style={{ color: 'var(--accent)' }} />
              Confirmar uso de cupom
            </h2>
            <p className="card-subtitle">
              Digite o código apresentado pelo aluno para registrar a utilização
            </p>
          </div>
        </div>

        {erro && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} />
            <span>{erro}</span>
          </div>
        )}

        <form onSubmit={confirmar}>
          <div className="form-group">
            <label htmlFor="codigoCupom">Código do cupom</label>
            <input
              id="codigoCupom"
              type="text"
              placeholder="Ex.: MOEDA-1A2B3C4D"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.toUpperCase())}
              autoComplete="off"
            />
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={confirmando || !codigo.trim()}>
              <CheckCircle2 size={16} />
              {confirmando ? 'Confirmando...' : 'Confirmar utilização'}
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <div className="card-header">
          <div className="card-title-group">
            <h2 className="card-title">
              <Ticket size={20} style={{ color: 'var(--coin)' }} />
              Cupons emitidos ({cupons.length})
            </h2>
            <p className="card-subtitle">Resgates das suas vantagens e o estado de cada um</p>
          </div>
        </div>

        {carregando ? (
          <ListSkeleton rows={4} />
        ) : cupons.length === 0 ? (
          <div className="empty-panel">
            <BotAvatar size={76} state="waiting" mood="neutral" material="fluffy" followPointer />
            <h3>Nenhum cupom emitido ainda</h3>
            <p>Quando um aluno resgatar uma das suas vantagens, o cupom aparecerá aqui.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Vantagem / Aluno</th>
                  <th>Estado</th>
                  <th>Validade</th>
                </tr>
              </thead>
              <tbody>
                {cupons.map((cupom) => (
                  <tr key={cupom.id}>
                    <td>
                      <code>{cupom.codigoGerado}</code>
                    </td>
                    <td>
                      <strong>{cupom.vantagemTitulo}</strong>
                      <div className="form-hint" style={{ marginTop: 2 }}>
                        {cupom.alunoNome}
                      </div>
                    </td>
                    <td>
                      <StatusCupom status={cupom.status} />
                    </td>
                    <td className="form-hint">
                      {cupom.status === 'CONFIRMADO'
                        ? `Usado em ${formatarData(cupom.dataUtilizacao)}`
                        : formatarData(cupom.dataExpiracao)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
