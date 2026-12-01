package br.edu.pucminas.moedaestudantil.model;

import br.edu.pucminas.moedaestudantil.model.enums.TipoPerfil;
import br.edu.pucminas.moedaestudantil.model.enums.TipoTransacao;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrimaryKeyJoinColumn;
import jakarta.persistence.Table;

@Entity
@Table(name = "professores")
@PrimaryKeyJoinColumn(name = "usuario_id")
public class Professor extends Usuario {

    @Column(nullable = false, unique = true, length = 14)
    private String cpf;

    @Column(nullable = false, length = 120)
    private String departamento;

    @Column(name = "saldo_moedas", nullable = false)
    // O saldo inicial vem da cota semestral definida em GerenciadorConfiguracoes.
    private Integer saldoMoedas = 0;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "instituicao_id", nullable = false)
    private InstituicaoEnsino instituicaoEnsino;

    public Professor() {
        setTipoPerfil(TipoPerfil.PROFESSOR);
        this.saldoMoedas = 0;
    }

    public Professor(
            String nome,
            String email,
            String login,
            String senha,
            String cpf,
            String departamento,
            InstituicaoEnsino instituicaoEnsino) {
        super(nome, email, login, senha, TipoPerfil.PROFESSOR);
        this.cpf = cpf;
        this.departamento = departamento;
        this.saldoMoedas = 0;
        this.instituicaoEnsino = instituicaoEnsino;
    }

    public void receberCreditoSemestral(int valor) {
        if (valor <= 0) {
            throw new IllegalArgumentException("O crédito semestral deve ser maior que zero.");
        }
        this.saldoMoedas = (this.saldoMoedas == null ? 0 : this.saldoMoedas) + valor;
    }

    public boolean possuiSaldoSuficiente(Integer valor) {
        return valor != null && valor > 0 && this.saldoMoedas != null && this.saldoMoedas >= valor;
    }

    public boolean possuiMesmaInstituicao(Aluno aluno) {
        if (aluno == null || this.instituicaoEnsino == null || aluno.getInstituicaoEnsino() == null) {
            return false;
        }
        Long idDoProfessor = this.instituicaoEnsino.getId();
        return idDoProfessor != null && idDoProfessor.equals(aluno.getInstituicaoEnsino().getId());
    }

    public Transacao enviarMoedas(Aluno aluno, Integer valor, String motivo) {
        if (aluno == null) {
            throw new IllegalArgumentException("O aluno destinatário é obrigatório.");
        }
        if (!possuiMesmaInstituicao(aluno)) {
            throw new IllegalArgumentException("O aluno não pertence à instituição do professor.");
        }
        if (motivo == null || motivo.isBlank()) {
            throw new IllegalArgumentException("O motivo do reconhecimento é obrigatório.");
        }
        if (valor == null || valor <= 0) {
            throw new IllegalArgumentException("O valor enviado deve ser maior que zero.");
        }
        if (!possuiSaldoSuficiente(valor)) {
            throw new IllegalArgumentException("Saldo insuficiente: o professor possui " + saldoMoedas + " moedas.");
        }
        this.saldoMoedas -= valor;
        aluno.adicionarMoedas(valor);
        return new Transacao(valor, motivo.trim(), TipoTransacao.ENVIO_MOEDAS, this, aluno, null);
    }

    public String getCpf() {
        return cpf;
    }

    public void setCpf(String cpf) {
        this.cpf = cpf;
    }

    public String getDepartamento() {
        return departamento;
    }

    public void setDepartamento(String departamento) {
        this.departamento = departamento;
    }

    public Integer getSaldoMoedas() {
        return saldoMoedas;
    }

    public void setSaldoMoedas(Integer saldoMoedas) {
        this.saldoMoedas = saldoMoedas;
    }

    public InstituicaoEnsino getInstituicaoEnsino() {
        return instituicaoEnsino;
    }

    public void setInstituicaoEnsino(InstituicaoEnsino instituicaoEnsino) {
        this.instituicaoEnsino = instituicaoEnsino;
    }
}
