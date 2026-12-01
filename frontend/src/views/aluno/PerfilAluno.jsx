import { useEffect, useState } from 'react';
import { AlertCircle, Trash2 } from 'lucide-react';
import { buscarAlunoPorId, excluirAluno } from '../../services/api/students';
import { ConfirmModal } from '../../components/ConfirmModal';
import { ListSkeleton } from '../../components/Skeletons';
import { useToast } from '../../contexts/ToastContext';
import { AlunoForm } from './AlunoForm';

export default function PerfilAluno({ sessao, onSair }) {
  const [aluno, setAluno] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const { notify } = useToast();

  useEffect(() => {
    let ativo = true;
    buscarAlunoPorId(sessao.id)
      .then((dados) => {
        if (ativo) setAluno(dados);
      })
      .catch((err) => {
        if (ativo) setErro(err.message || 'Não foi possível carregar seus dados.');
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [sessao.id]);

  async function handleExcluir() {
    setExcluindo(true);
    setErro('');
    try {
      await excluirAluno(sessao.id);
      notify('Conta excluída com sucesso.', 'success');
      onSair();
    } catch (err) {
      setErro(err.message || 'Não foi possível excluir a conta.');
      setConfirmarExclusao(false);
    } finally {
      setExcluindo(false);
    }
  }

  return (
    <div>
      {erro && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} />
          <span>{erro}</span>
        </div>
      )}

      {carregando ? (
        <section className="card">
          <ListSkeleton rows={4} />
        </section>
      ) : (
        aluno && (
          <>
            <AlunoForm
              alunoInicial={aluno}
              onSalvo={(salvo) => {
                if (salvo) setAluno(salvo);
              }}
            />

            <div className="danger-zone">
              <div>
                <h3>Zona de perigo</h3>
                <p>Excluir sua conta remove seu acesso permanentemente. Esta ação não pode ser desfeita.</p>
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
        title="Excluir conta de aluno?"
        description="Esta ação remove sua conta permanentemente e não pode ser desfeita."
        confirmLabel="Excluir conta"
        variant="danger"
        loading={excluindo}
        onConfirm={handleExcluir}
        onClose={() => setConfirmarExclusao(false)}
      />
    </div>
  );
}
