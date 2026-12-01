import { useEffect, useState } from 'react';
import { confirmarCupom, listarCuponsDaEmpresa } from '../../../services/api/benefits';
import { useToast } from '../../../contexts/ToastContext';

export default function usePartnerCoupons() {
  const [cupons, setCupons] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [codigo, setCodigo] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const { notify } = useToast();

  async function carregar() {
    setCarregando(true);
    setErro('');
    try {
      const lista = await listarCuponsDaEmpresa();
      setCupons(Array.isArray(lista) ? lista : []);
    } catch (err) {
      setErro(err.message || 'Não foi possível carregar os cupons.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  async function confirmar(event) {
    event.preventDefault();
    if (!codigo.trim()) return;
    setConfirmando(true);
    setErro('');
    try {
      const cupom = await confirmarCupom(codigo);
      notify(`Cupom ${cupom.codigoGerado} confirmado para ${cupom.alunoNome}.`, 'success');
      setCodigo('');
      setCupons((lista) => lista.map((item) => (item.id === cupom.id ? cupom : item)));
    } catch (err) {
      setErro(err.message || 'Não foi possível confirmar o cupom.');
    } finally {
      setConfirmando(false);
    }
  }

  return { cupons, carregando, erro, codigo, setCodigo, confirmando, confirmar };
}
