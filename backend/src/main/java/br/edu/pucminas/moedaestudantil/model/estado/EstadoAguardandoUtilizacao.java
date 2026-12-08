package br.edu.pucminas.moedaestudantil.model.estado;

import br.edu.pucminas.moedaestudantil.exception.TransicaoInvalidaException;
import br.edu.pucminas.moedaestudantil.model.CupomResgate;
import br.edu.pucminas.moedaestudantil.model.enums.StatusResgate;

import java.time.LocalDateTime;

// O cupom foi gerado e enviado ao aluno; aguarda a empresa confirmar o uso.
public class EstadoAguardandoUtilizacao implements EstadoResgate {

    @Override
    public String descricao() {
        return "Aguardando utilização";
    }

    @Override
    public void confirmar(CupomResgate cupom, LocalDateTime agora) {
        if (cupom.estaVencidoEm(agora)) {
            throw new TransicaoInvalidaException("Este cupom venceu e não pode mais ser utilizado.");
        }
        cupom.registrarUtilizacao(agora);
        cupom.transicionarPara(StatusResgate.CONFIRMADO);
    }

    @Override
    public void cancelar(CupomResgate cupom, LocalDateTime agora) {
        if (cupom.estaVencidoEm(agora)) {
            throw new TransicaoInvalidaException("Este cupom venceu e não pode mais ser cancelado.");
        }
        cupom.registrarEstorno();
        cupom.transicionarPara(StatusResgate.CANCELADO);
    }

    @Override
    public void expirar(CupomResgate cupom, LocalDateTime agora) {
        if (!cupom.estaVencidoEm(agora)) {
            throw new TransicaoInvalidaException("O cupom ainda está dentro do prazo de validade.");
        }
        cupom.transicionarPara(StatusResgate.EXPIRADO);
    }
}
