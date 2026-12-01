import { useEffect, useState } from 'react';
import { cancelarCupom, listarMeusCupons } from '../../../services/api/benefits';
import { useToast } from '../../../contexts/ToastContext';

export default function useStudentCoupons(onCupomCancelado) {
  const [cupons, setCupons] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [cancelando, setCancelando] = useState(false);
  const { notify } = useToast();

  useEffect(() => {
    let ativo = true;
    listarMeusCupons()
      .then((lista) => {
        if (ativo) setCupons(Array.isArray(lista) ? lista : []);
      })
      .catch((err) => {
        if (ativo) setErro(err.message || 'Não foi possível carregar os cupons.');
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  async function cancelar(cupom) {
    setCancelando(true);
    try {
      const atualizado = await cancelarCupom(cupom.id);
      setCupons((lista) => lista.map((item) => (item.id === atualizado.id ? atualizado : item)));
      notify(
        `Resgate cancelado: ${atualizado.custoMoedas} moedas devolvidas ao seu saldo.`,
        'success'
      );
      onCupomCancelado?.();
      return true;
    } catch (err) {
      notify(err.message || 'Não foi possível cancelar o cupom.', 'error');
      return false;
    } finally {
      setCancelando(false);
    }
  }

  return { cupons, carregando, erro, cancelando, cancelar };
}
