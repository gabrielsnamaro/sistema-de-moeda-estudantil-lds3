package br.edu.pucminas.moedaestudantil.model;

import br.edu.pucminas.moedaestudantil.exception.CampoInvalidoException;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

// Registro único (id = 1) com os parâmetros globais do sistema.
// O acesso é sempre feito por GerenciadorConfiguracoes, nunca diretamente.
@Entity
@Table(name = "configuracoes_sistema")
public class ConfiguracaoSistema {

    public static final Long ID_UNICO = 1L;

    public static final int PADRAO_MOEDAS_SEMESTRAIS = 1000;
    public static final int PADRAO_VALIDADE_CUPOM_DIAS = 30;
    public static final int PADRAO_CUSTO_MAXIMO_VANTAGEM = 5000;
    public static final int PADRAO_VALOR_MAXIMO_ENVIO = 1000;

    // Limites máximos aceitos (os mesmos são aplicados no DTO e no front-end).
    public static final int MAX_MOEDAS_SEMESTRAIS = 100_000;
    public static final int MAX_VALIDADE_CUPOM_DIAS = 365;
    public static final int MAX_CUSTO_VANTAGEM = 1_000_000;
    public static final int MAX_VALOR_ENVIO = 100_000;

    @Id
    private Long id = ID_UNICO;

    @Column(name = "moedas_semestrais_professor", nullable = false)
    private Integer moedasSemestraisProfessor = PADRAO_MOEDAS_SEMESTRAIS;

    @Column(name = "validade_cupom_dias", nullable = false)
    private Integer validadeCupomDias = PADRAO_VALIDADE_CUPOM_DIAS;

    @Column(name = "custo_maximo_vantagem", nullable = false)
    private Integer custoMaximoVantagem = PADRAO_CUSTO_MAXIMO_VANTAGEM;

    @Column(name = "valor_maximo_envio_transacao", nullable = false)
    private Integer valorMaximoEnvioPorTransacao = PADRAO_VALOR_MAXIMO_ENVIO;

    public ConfiguracaoSistema() {
    }

    public ConfiguracaoSistema(Integer moedasSemestraisProfessor, Integer validadeCupomDias,
                               Integer custoMaximoVantagem, Integer valorMaximoEnvioPorTransacao) {
        this.id = ID_UNICO;
        this.moedasSemestraisProfessor = moedasSemestraisProfessor;
        this.validadeCupomDias = validadeCupomDias;
        this.custoMaximoVantagem = custoMaximoVantagem;
        this.valorMaximoEnvioPorTransacao = valorMaximoEnvioPorTransacao;
    }

    public static ConfiguracaoSistema padrao() {
        return new ConfiguracaoSistema(PADRAO_MOEDAS_SEMESTRAIS, PADRAO_VALIDADE_CUPOM_DIAS,
                PADRAO_CUSTO_MAXIMO_VANTAGEM, PADRAO_VALOR_MAXIMO_ENVIO);
    }

    public void validar() {
        exigirFaixa("moedasSemestraisProfessor", moedasSemestraisProfessor,
                "A quantidade de moedas semestrais", MAX_MOEDAS_SEMESTRAIS);
        exigirFaixa("validadeCupomDias", validadeCupomDias,
                "A validade do cupom (dias)", MAX_VALIDADE_CUPOM_DIAS);
        exigirFaixa("custoMaximoVantagem", custoMaximoVantagem,
                "O custo máximo de uma vantagem", MAX_CUSTO_VANTAGEM);
        exigirFaixa("valorMaximoEnvioPorTransacao", valorMaximoEnvioPorTransacao,
                "O valor máximo por envio", MAX_VALOR_ENVIO);
    }

    private static void exigirFaixa(String campo, Integer valor, String rotulo, int maximo) {
        if (valor == null || valor <= 0) {
            throw new CampoInvalidoException(campo, rotulo + " deve ser um inteiro maior que zero.");
        }
        if (valor > maximo) {
            throw new CampoInvalidoException(campo, rotulo + " deve ser no máximo " + maximo + ".");
        }
    }

    public Long getId() {
        return id;
    }

    public Integer getMoedasSemestraisProfessor() {
        return moedasSemestraisProfessor;
    }

    public Integer getValidadeCupomDias() {
        return validadeCupomDias;
    }

    public Integer getCustoMaximoVantagem() {
        return custoMaximoVantagem;
    }

    public Integer getValorMaximoEnvioPorTransacao() {
        return valorMaximoEnvioPorTransacao;
    }
}
