package br.edu.pucminas.moedaestudantil.model.estado;

// Estado final: a empresa confirmou o uso. Nenhum evento é aceito.
public class EstadoConfirmado implements EstadoResgate {

    @Override
    public String descricao() {
        return "Confirmado";
    }
}
