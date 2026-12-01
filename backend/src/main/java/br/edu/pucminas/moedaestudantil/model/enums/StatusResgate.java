package br.edu.pucminas.moedaestudantil.model.enums;

import br.edu.pucminas.moedaestudantil.model.estado.EstadoAguardandoUtilizacao;
import br.edu.pucminas.moedaestudantil.model.estado.EstadoCancelado;
import br.edu.pucminas.moedaestudantil.model.estado.EstadoConfirmado;
import br.edu.pucminas.moedaestudantil.model.estado.EstadoExpirado;
import br.edu.pucminas.moedaestudantil.model.estado.EstadoResgate;
import br.edu.pucminas.moedaestudantil.model.estado.EstadoSolicitado;

// O JPA persiste o enum; cada constante aponta para o objeto de estado que contém o comportamento.
public enum StatusResgate {
    SOLICITADO(new EstadoSolicitado()),
    AGUARDANDO_UTILIZACAO(new EstadoAguardandoUtilizacao()),
    CONFIRMADO(new EstadoConfirmado()),
    CANCELADO(new EstadoCancelado()),
    EXPIRADO(new EstadoExpirado());

    private final EstadoResgate estado;

    StatusResgate(EstadoResgate estado) {
        this.estado = estado;
    }

    public EstadoResgate getEstado() {
        return estado;
    }
}
