package br.edu.pucminas.moedaestudantil.exception;

// Lançada quando um evento não é permitido no estado atual de um resgate (HTTP 409).
public class TransicaoInvalidaException extends RuntimeException {

    public TransicaoInvalidaException(String mensagem) {
        super(mensagem);
    }
}
