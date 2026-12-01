import { Ban, CheckCircle2, Clock, Hourglass, Send } from 'lucide-react';

// Rótulo e estilo de cada estado do ciclo de vida do resgate (Release 3, padrão State no backend).
const ESTADOS = {
  SOLICITADO: { rotulo: 'Solicitado', classe: 'badge-neutral', icon: Send },
  AGUARDANDO_UTILIZACAO: { rotulo: 'Aguardando utilização', classe: 'badge-warning', icon: Clock },
  CONFIRMADO: { rotulo: 'Utilizado', classe: 'badge-success', icon: CheckCircle2 },
  CANCELADO: { rotulo: 'Cancelado', classe: 'badge-danger', icon: Ban },
  EXPIRADO: { rotulo: 'Expirado', classe: 'badge-neutral', icon: Hourglass },
};

export function podeSerUsado(cupom) {
  return cupom?.status === 'AGUARDANDO_UTILIZACAO';
}

export default function StatusCupom({ status }) {
  const estado = ESTADOS[status] || { rotulo: status || '—', classe: 'badge-neutral', icon: Clock };
  const Icon = estado.icon;
  return (
    <span className={`badge ${estado.classe}`}>
      <Icon size={12} />
      {estado.rotulo}
    </span>
  );
}
