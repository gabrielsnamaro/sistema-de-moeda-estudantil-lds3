import { useEffect, useState } from 'react';
import { consultarExtrato } from '../../../services/api/coins';
import { listarVantagens, resgatarVantagem } from '../../../services/api/benefits';
import { enviarConferenciaParceiro, enviarCupomAluno } from '../../../services/emailjs';
import { useMascot } from '../../../contexts/MascotContext';
import { useToast } from '../../../contexts/ToastContext';

export default function useStudentBenefits(onResgateConcluido) {
  const [saldo, setSaldo] = useState(0);
  const [vantagens, setVantagens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [confirmando, setConfirmando] = useState(null);
  const [resgatandoId, setResgatandoId] = useState(null);
  const [erro, setErro] = useState('');
  const [resultado, setResultado] = useState(null);
  const { react } = useMascot();
  const { notify } = useToast();

  useEffect(() => {
    let ativo = true;
    Promise.all([consultarExtrato(), listarVantagens()])
      .then(([extrato, lista]) => {
        if (!ativo) return;
        setSaldo(extrato?.saldoMoedas ?? 0);
        setVantagens(Array.isArray(lista) ? lista : []);
      })
      .catch((err) => {
        if (ativo) setErro(err.message || 'Não foi possível carregar as vantagens.');
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  async function confirmarResgate() {
    if (!confirmando) return;
    const vantagem = confirmando;
    setErro('');
    setResultado(null);
    setResgatandoId(vantagem.id);
    react(`Resgatando "${vantagem.titulo}"...`, {
      nextState: 'working',
      nextMood: 'neutral',
      durationMs: 0,
    });

    try {
      const cupom = await resgatarVantagem(vantagem.id);
      const [emailAluno, emailParceiro] = await Promise.all([
        enviarCupomAluno(cupom),
        enviarConferenciaParceiro(cupom),
      ]);
      setConfirmando(null);
      setResultado({ cupom, emails: [emailAluno, emailParceiro] });
      react(`Parabéns! Cupom ${cupom.codigoGerado} gerado com sucesso!`, {
        nextState: 'done',
        nextMood: 'happy',
        durationMs: 6000,
      });
      notify(`Cupom ${cupom.codigoGerado} resgatado!`, 'success');
      onResgateConcluido?.();

      try {
        const extrato = await consultarExtrato();
        setSaldo(extrato?.saldoMoedas ?? 0);
      } catch {
        if (cupom?.saldoRestanteAluno !== undefined) setSaldo(cupom.saldoRestanteAluno);
      }
    } catch (err) {
      const msg = err.message || 'Não foi possível resgatar a vantagem.';
      setErro(msg);
      setConfirmando(null);
      react(msg, { nextState: 'blocked', nextMood: 'neutral', durationMs: 5000 });
      notify(msg, 'error');
    } finally {
      setResgatandoId(null);
    }
  }

  return {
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
  };
}
