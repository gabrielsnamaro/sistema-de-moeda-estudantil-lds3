package br.edu.pucminas.moedaestudantil.dto;

import br.edu.pucminas.moedaestudantil.model.Aluno;
import br.edu.pucminas.moedaestudantil.model.CupomResgate;
import br.edu.pucminas.moedaestudantil.model.EmpresaParceira;
import br.edu.pucminas.moedaestudantil.model.Vantagem;
import br.edu.pucminas.moedaestudantil.model.enums.StatusResgate;

import java.time.LocalDateTime;

public record CupomResponseDTO(
        Long id,
        String codigoGerado,
        LocalDateTime dataGeracao,
        Boolean utilizado,
        StatusResgate status,
        String statusDescricao,
        LocalDateTime dataExpiracao,
        LocalDateTime dataUtilizacao,
        Long vantagemId,
        String vantagemTitulo,
        Integer custoMoedas,
        Long alunoId,
        String alunoNome,
        String alunoEmail,
        Long empresaId,
        String empresaNome,
        String empresaEmail,
        Integer saldoRestanteAluno
) {
    public static CupomResponseDTO fromEntity(CupomResgate cupom) {
        Vantagem vantagem = cupom.getVantagem();
        Aluno aluno = cupom.getAluno();
        EmpresaParceira empresa = vantagem.getEmpresaParceira();
        Integer custo = cupom.getTransacao() != null && cupom.getTransacao().getValorMoedas() != null
                ? cupom.getTransacao().getValorMoedas()
                : vantagem.getCustoMoedas();
        return new CupomResponseDTO(
                cupom.getId(),
                cupom.getCodigoGerado(),
                cupom.getDataGeracao(),
                cupom.getUtilizado(),
                cupom.getStatus(),
                cupom.getStatus() != null ? cupom.estadoAtual().descricao() : null,
                cupom.getDataExpiracao(),
                cupom.getDataUtilizacao(),
                vantagem.getId(),
                vantagem.getTitulo(),
                custo,
                aluno.getId(),
                aluno.getNome(),
                aluno.getEmail(),
                empresa.getId(),
                empresa.getNome(),
                empresa.getEmail(),
                aluno.getSaldoMoedas()
        );
    }
}
