import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Gift, ReceiptText, Ticket, User } from 'lucide-react';
import Extrato from '../components/Extrato';
import { useMascot } from '../contexts/MascotContext';
import VantagensAluno from './aluno/VantagensAluno';
import MeusCupons from './aluno/MeusCupons';
import PerfilAluno from './aluno/PerfilAluno';
export { AlunoForm } from './aluno/AlunoForm';

const ABAS = [
  { id: 'vantagens', rotulo: 'Vantagens', icon: Gift },
  { id: 'cupons', rotulo: 'Meus cupons', icon: Ticket },
  { id: 'extrato', rotulo: 'Extrato', icon: ReceiptText },
  { id: 'perfil', rotulo: 'Meu perfil', icon: User },
];

export default function AlunoView({ sessao, onSair }) {
  const [aba, setAba] = useState('vantagens');
  const [extratoKey, setExtratoKey] = useState(0);
  const { setContext } = useMascot();

  useEffect(() => {
    setContext(`aluno:${aba}`);
  }, [aba, setContext]);

  return (
    <div>
      <nav className="tabs-bar" aria-label="Navegação do aluno">
        {ABAS.map((item) => {
          const Icon = item.icon;
          const ativo = aba === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`tab-btn ${ativo ? 'active' : ''}`}
              onClick={() => setAba(item.id)}
            >
              {ativo && (
                <motion.span
                  layoutId="aluno-tab-pill"
                  className="tab-btn-indicator"
                  transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                />
              )}
              <Icon size={15} />
              <span>{item.rotulo}</span>
            </button>
          );
        })}
      </nav>

      <AnimatePresence mode="wait">
        <motion.div
          key={aba}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
        >
          {aba === 'vantagens' && (
            <VantagensAluno onResgateConcluido={() => setExtratoKey((k) => k + 1)} />
          )}
          {aba === 'cupons' && <MeusCupons onCupomCancelado={() => setExtratoKey((k) => k + 1)} />}
          {aba === 'extrato' && <Extrato perfil="ALUNO" recarregar={extratoKey} />}
          {aba === 'perfil' && <PerfilAluno sessao={sessao} onSair={onSair} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
