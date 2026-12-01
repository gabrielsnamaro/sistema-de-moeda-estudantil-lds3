package br.edu.pucminas.moedaestudantil.model.estado;

// Estado final: o resgate foi cancelado e as moedas, estornadas. Nenhum evento é aceito.
public class EstadoCancelado implements EstadoResgate {

    @Override
    public String descricao() {
        return "Cancelado";
    }
}
