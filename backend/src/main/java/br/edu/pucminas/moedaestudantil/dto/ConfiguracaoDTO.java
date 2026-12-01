package br.edu.pucminas.moedaestudantil.dto;

import br.edu.pucminas.moedaestudantil.model.ConfiguracaoSistema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

// Usado tanto na consulta quanto na atualização das configurações.
// Por ser um record, é imutável: serve também como "fotografia" segura do cache.
public record ConfiguracaoDTO(
        @NotNull(message = "Informe a quantidade de moedas semestrais.")
        @Positive(message = "A quantidade de moedas semestrais deve ser maior que zero.")
        Integer moedasSemestraisProfessor,

        @NotNull(message = "Informe a validade do cupom.")
        @Positive(message = "A validade do cupom deve ser maior que zero.")
        Integer validadeCupomDias,

        @NotNull(message = "Informe o custo máximo de uma vantagem.")
        @Positive(message = "O custo máximo de uma vantagem deve ser maior que zero.")
        Integer custoMaximoVantagem,

        @NotNull(message = "Informe o valor máximo por envio.")
        @Positive(message = "O valor máximo por envio deve ser maior que zero.")
        Integer valorMaximoEnvioPorTransacao
) {
    public static ConfiguracaoDTO fromEntity(ConfiguracaoSistema entity) {
        return new ConfiguracaoDTO(
                entity.getMoedasSemestraisProfessor(),
                entity.getValidadeCupomDias(),
                entity.getCustoMaximoVantagem(),
                entity.getValorMaximoEnvioPorTransacao());
    }

    public ConfiguracaoSistema toEntity() {
        return new ConfiguracaoSistema(moedasSemestraisProfessor, validadeCupomDias,
                custoMaximoVantagem, valorMaximoEnvioPorTransacao);
    }
}
