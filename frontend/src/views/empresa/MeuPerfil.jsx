import { useEffect, useState } from 'react';
import { AlertCircle, Trash2 } from 'lucide-react';
import { buscarEmpresaPorId, excluirEmpresa } from '../../services/api/companies';
import { ConfirmModal } from '../../components/ConfirmModal';
import { ListSkeleton } from '../../components/Skeletons';
import { useToast } from '../../contexts/ToastContext';
import { EmpresaParceiraForm } from './EmpresaParceiraForm';

export default function MeuPerfil({ sessao, onSair }) {
  const [empresa, setEmpresa] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [mensagemErro, setMensagemErro] = useState('');
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const { notify } = useToast();

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    setMensagemErro('');
    buscarEmpresaPorId(sessao.id)
      .then((dados) => {
        if (ativo) setEmpresa(dados);
      })
      .catch((error) => {
        if (ativo) setMensagemErro(error.message || 'Não foi possível carregar os dados da empresa.');
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [sessao.id]);

  async function handleExcluirConta() {
    setExcluindo(true);
    setMensagemErro('');
    try {
      await excluirEmpresa(sessao.id);
      notify('Conta da empresa excluída com sucesso.', 'success');
      onSair();
    } catch (error) {
      setMensagemErro(error.message || 'Erro ao excluir a conta.');
      setConfirmarExclusao(false);
    } finally {
      setExcluindo(false);
    }
  }

  return (
    <div>
      {mensagemErro && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} />
          <span>{mensagemErro}</span>
        </div>
      )}

      {carregando ? (
        <section className="card">
          <ListSkeleton rows={4} />
        </section>
      ) : (
        empresa && (
          <>
            <EmpresaParceiraForm empresaInicial={empresa} onSalvo={setEmpresa} />

            <div className="danger-zone">
              <div>
                <h3>Zona de perigo</h3>
                <p>Excluir sua conta de empresa parceira é permanente e não pode ser desfeito.</p>
              </div>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => setConfirmarExclusao(true)}
              >
                <Trash2 size={15} />
                Excluir minha conta
              </button>
            </div>
          </>
        )
      )}

      <ConfirmModal
        open={confirmarExclusao}
        title="Excluir conta de empresa parceira?"
        description="Esta ação é permanente e não pode ser desfeita."
        confirmLabel="Excluir conta"
        variant="danger"
        loading={excluindo}
        onConfirm={handleExcluirConta}
        onClose={() => setConfirmarExclusao(false)}
      />
    </div>
  );
}
