package br.edu.pucminas.moedaestudantil.exception;

// Erro de validação associado a um campo específico do formulário (HTTP 400 com "campos").
public class CampoInvalidoException extends IllegalArgumentException {

    private final String campo;

    public CampoInvalidoException(String campo, String mensagem) {
        super(mensagem);
        this.campo = campo;
    }

    public String getCampo() {
        return campo;
    }
}
