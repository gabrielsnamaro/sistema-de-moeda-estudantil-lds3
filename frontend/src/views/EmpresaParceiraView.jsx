import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Gift, Ticket, User } from 'lucide-react';
import { useMascot } from '../contexts/MascotContext';
import MinhasVantagens from './empresa/MinhasVantagens';
import CuponsEmpresa from './empresa/CuponsEmpresa';
import MeuPerfil from './empresa/MeuPerfil';
export { EmpresaParceiraForm } from './empresa/EmpresaParceiraForm';

const ABAS = [
  { id: 'vantagens', rotulo: 'Minhas vantagens', icon: Gift },
  { id: 'cupons', rotulo: 'Cupons', icon: Ticket },
  { id: 'perfil', rotulo: 'Meu perfil', icon: User },
];

export default function EmpresaParceiraView({ sessao, onSair }) {
  const [aba, setAba] = useState('vantagens');
  const { setContext } = useMascot();

  useEffect(() => {
    setContext(`empresa:${aba}`);
  }, [aba, setContext]);

  return (
    <div>
      <nav className="tabs-bar" aria-label="Navegação da empresa parceira">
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
                  layoutId="empresa-tab-pill"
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
          {aba === 'vantagens' && <MinhasVantagens nomeEmpresa={sessao?.nome} />}
          {aba === 'cupons' && <CuponsEmpresa />}
          {aba === 'perfil' && <MeuPerfil sessao={sessao} onSair={onSair} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
