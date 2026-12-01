package br.edu.pucminas.moedaestudantil.model;

import br.edu.pucminas.moedaestudantil.model.enums.StatusResgate;
import br.edu.pucminas.moedaestudantil.model.enums.TipoTransacao;
import br.edu.pucminas.moedaestudantil.model.estado.EstadoResgate;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

/**
 * Contexto do padrão State (Funcionalidade 2.3): os eventos do ciclo de vida
 * (gerarCupom, confirmar, cancelar, expirar) são delegados ao objeto de estado atual.
 */
@Entity
@Table(name = "cupons_resgate")
public class CupomResgate {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "codigo_gerado", nullable = false, unique = true, length = 60)
    private String codigoGerado;

    @Column(name = "data_geracao", nullable = false)
    private LocalDateTime dataGeracao = LocalDateTime.now();

    // Mantido por compatibilidade com a Release 2; é derivado do status (true = CONFIRMADO).
    @Column(nullable = false)
    private Boolean utilizado = false;

    // Coluna anulável no banco para que o ddl-auto=update consiga adicioná-la a tabelas com dados;
    // o DataSeeder preenche os registros antigos.
    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private StatusResgate status = StatusResgate.SOLICITADO;

    @Column(name = "data_expiracao")
    private LocalDateTime dataExpiracao;

    @Column(name = "data_utilizacao")
    private LocalDateTime dataUtilizacao;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "aluno_id", nullable = false)
    private Aluno aluno;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "vantagem_id", nullable = false)
    private Vantagem vantagem;

    @OneToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "transacao_id", nullable = false, unique = true)
    private Transacao transacao;

    // Transação compensatória criada no cancelamento (a original nunca é apagada).
    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "transacao_estorno_id", unique = true)
    private Transacao transacaoEstorno;

    public CupomResgate() {
    }

    public CupomResgate(String codigoGerado, Aluno aluno, Vantagem vantagem, Transacao transacao) {
        this.codigoGerado = codigoGerado;
        this.dataGeracao = LocalDateTime.now();
        this.utilizado = false;
        this.status = StatusResgate.SOLICITADO;
        this.aluno = aluno;
        this.vantagem = vantagem;
        this.transacao = transacao;
    }

    public static String gerarCodigoUnico() {
        return "MOEDA-" + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }

    // ---------------------------------------------------------------- eventos (delegados ao estado)

    public EstadoResgate estadoAtual() {
        return status.getEstado();
    }

    public void gerarCupom(int validadeDias) {
        estadoAtual().gerarCupom(this, validadeDias, LocalDateTime.now());
    }

    public void confirmar() {
        estadoAtual().confirmar(this, LocalDateTime.now());
    }

    public void cancelar() {
        estadoAtual().cancelar(this, LocalDateTime.now());
    }

    public void expirar(LocalDateTime agora) {
        estadoAtual().expirar(this, agora);
    }

    // ---------------------------------------------------------------- operações usadas pelos estados

    public void transicionarPara(StatusResgate novoStatus) {
        this.status = novoStatus;
        this.utilizado = novoStatus == StatusResgate.CONFIRMADO;
    }

    public void definirExpiracao(LocalDateTime dataExpiracao) {
        this.dataExpiracao = dataExpiracao;
    }

    public void registrarUtilizacao(LocalDateTime quando) {
        this.dataUtilizacao = quando;
    }

    public boolean estaVencidoEm(LocalDateTime agora) {
        return dataExpiracao != null && agora.isAfter(dataExpiracao);
    }

    // Devolve as moedas ao aluno e cria a transação compensatória ligada à original.
    public void registrarEstorno() {
        int valor = transacao != null && transacao.getValorMoedas() != null
                ? transacao.getValorMoedas()
                : vantagem.getCustoMoedas();
        aluno.adicionarMoedas(valor);
        Transacao estorno = new Transacao(
                valor, "Estorno do resgate: " + vantagem.getTitulo(),
                TipoTransacao.ESTORNO_RESGATE, null, aluno, vantagem);
        estorno.setTransacaoOrigem(transacao);
        this.transacaoEstorno = estorno;
    }

    // Preenche status e validade de cupons criados antes da Release 3.
    public boolean migrarDadosLegados(int validadeDias) {
        boolean alterado = false;
        if (status == null) {
            transicionarPara(Boolean.TRUE.equals(utilizado)
                    ? StatusResgate.CONFIRMADO
                    : StatusResgate.AGUARDANDO_UTILIZACAO);
            alterado = true;
        }
        if (dataExpiracao == null) {
            dataExpiracao = dataGeracao.plusDays(validadeDias);
            alterado = true;
        }
        return alterado;
    }

    // ---------------------------------------------------------------- getters

    public Long getId() {
        return id;
    }

    public String getCodigoGerado() {
        return codigoGerado;
    }

    public LocalDateTime getDataGeracao() {
        return dataGeracao;
    }

    public Boolean getUtilizado() {
        return utilizado;
    }

    public StatusResgate getStatus() {
        return status;
    }

    public LocalDateTime getDataExpiracao() {
        return dataExpiracao;
    }

    public LocalDateTime getDataUtilizacao() {
        return dataUtilizacao;
    }

    public Aluno getAluno() {
        return aluno;
    }

    public Vantagem getVantagem() {
        return vantagem;
    }

    public Transacao getTransacao() {
        return transacao;
    }

    public Transacao getTransacaoEstorno() {
        return transacaoEstorno;
    }
}
