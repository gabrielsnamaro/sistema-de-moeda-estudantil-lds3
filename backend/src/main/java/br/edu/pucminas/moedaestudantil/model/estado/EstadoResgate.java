package br.edu.pucminas.moedaestudantil.model.estado;

import br.edu.pucminas.moedaestudantil.exception.TransicaoInvalidaException;
import br.edu.pucminas.moedaestudantil.model.CupomResgate;

import java.time.LocalDateTime;

/**
 * Padrão State (GoF) — Funcionalidade 2.3.
 *
 * Cada estado do resgate é uma classe que implementa esta interface e sobrescreve
 * apenas os eventos válidos para ele. Todo evento não sobrescrito cai na
 * implementação padrão, que rejeita a transição. Assim as regras ficam distribuídas
 * por estado, sem um switch/if gigante no serviço.
 *
 * Os estados não guardam dados (o contexto é o CupomResgate), então cada um tem
 * uma única instância compartilhada, mapeada em StatusResgate.
 */
public interface EstadoResgate {

    /** Nome legível do estado, usado nas mensagens de erro. */
    String descricao();

    default void gerarCupom(CupomResgate cupom, int validadeDias, LocalDateTime agora) {
        throw transicaoInvalida("gerar o cupom de");
    }

    default void confirmar(CupomResgate cupom, LocalDateTime agora) {
        throw transicaoInvalida("confirmar");
    }

    default void cancelar(CupomResgate cupom, LocalDateTime agora) {
        throw transicaoInvalida("cancelar");
    }

    default void expirar(CupomResgate cupom, LocalDateTime agora) {
        throw transicaoInvalida("expirar");
    }

    private TransicaoInvalidaException transicaoInvalida(String acao) {
        return new TransicaoInvalidaException(
                "Não é possível " + acao + " um resgate no estado \"" + descricao() + "\".");
    }
}
