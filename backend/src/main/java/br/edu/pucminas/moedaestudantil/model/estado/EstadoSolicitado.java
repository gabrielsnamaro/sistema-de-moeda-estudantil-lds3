package br.edu.pucminas.moedaestudantil.model.estado;

import br.edu.pucminas.moedaestudantil.model.CupomResgate;
import br.edu.pucminas.moedaestudantil.model.enums.StatusResgate;

import java.time.LocalDateTime;

// O aluno solicitou a vantagem; as moedas já foram debitadas.
public class EstadoSolicitado implements EstadoResgate {

    @Override
    public String descricao() {
        return "Solicitado";
    }

    @Override
    public void gerarCupom(CupomResgate cupom, int validadeDias, LocalDateTime agora) {
        cupom.definirExpiracao(agora.plusDays(validadeDias));
        cupom.transicionarPara(StatusResgate.AGUARDANDO_UTILIZACAO);
    }

    // Usado se a geração do cupom falhar: devolve as moedas ao aluno.
    @Override
    public void cancelar(CupomResgate cupom, LocalDateTime agora) {
        cupom.registrarEstorno();
        cupom.transicionarPara(StatusResgate.CANCELADO);
    }
}
