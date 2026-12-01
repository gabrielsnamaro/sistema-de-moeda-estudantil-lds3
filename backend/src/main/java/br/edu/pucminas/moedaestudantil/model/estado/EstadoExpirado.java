package br.edu.pucminas.moedaestudantil.model.estado;

// Estado final: o prazo de uso terminou (sem estorno). Nenhum evento é aceito.
public class EstadoExpirado implements EstadoResgate {

    @Override
    public String descricao() {
        return "Expirado";
    }
}
