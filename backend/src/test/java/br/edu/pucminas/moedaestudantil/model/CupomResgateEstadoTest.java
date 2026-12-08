package br.edu.pucminas.moedaestudantil.model;

import br.edu.pucminas.moedaestudantil.exception.TransicaoInvalidaException;
import br.edu.pucminas.moedaestudantil.model.enums.StatusResgate;
import br.edu.pucminas.moedaestudantil.model.enums.TipoTransacao;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CupomResgateEstadoTest {

    private Aluno aluno;
    private Vantagem vantagem;

    @BeforeEach
    void setUp() {
        InstituicaoEnsino instituicao = new InstituicaoEnsino("PUC Minas", "17.178.195/0001-67", "Av. Dom José Gaspar, 500");
        aluno = new Aluno("Ana Silva", "ana@pucminas.br", "ana.silva", "senha123",
                "123.456.789-00", "MG-12.345.678", "Rua A, 10", "Engenharia de Software", instituicao);
        aluno.setId(1L);
        aluno.adicionarMoedas(500);

        EmpresaParceira empresa = new EmpresaParceira("Livraria Campus", "contato@livraria.com",
                "livraria", "senha123", "11.222.333/0001-44", "Livros acadêmicos");
        empresa.setId(2L);

        vantagem = new Vantagem(10L, "Vale Livro", "Desconto de 20%", "http://img.com/livro.png", 100, true, empresa);
    }

    @Test
    void fluxoFelizSolicitadoParaAguardandoUtilizacaoEConfirmado() {
        CupomResgate cupom = aluno.resgatarVantagem(vantagem);

        assertEquals(StatusResgate.SOLICITADO, cupom.getStatus());
        assertFalse(cupom.getUtilizado());
        assertEquals(400, aluno.getSaldoMoedas());

        cupom.gerarCupom(30);

        assertEquals(StatusResgate.AGUARDANDO_UTILIZACAO, cupom.getStatus());
        assertNotNull(cupom.getDataExpiracao());
        assertFalse(cupom.getUtilizado());

        cupom.confirmar();

        assertEquals(StatusResgate.CONFIRMADO, cupom.getStatus());
        assertTrue(cupom.getUtilizado());
        assertNotNull(cupom.getDataUtilizacao());
    }

    @Test
    void cancelamentoEstornaMoedasECriaTransacaoCompensatoriaLigadaAOriginal() {
        CupomResgate cupom = aluno.resgatarVantagem(vantagem);
        Transacao originalTransacao = cupom.getTransacao();
        cupom.gerarCupom(30);

        cupom.cancelar();

        assertEquals(StatusResgate.CANCELADO, cupom.getStatus());
        assertFalse(cupom.getUtilizado());
        assertEquals(500, aluno.getSaldoMoedas());

        Transacao estorno = cupom.getTransacaoEstorno();
        assertNotNull(estorno);
        assertEquals(TipoTransacao.ESTORNO_RESGATE, estorno.getTipo());
        assertEquals(100, estorno.getValorMoedas());
        assertSame(originalTransacao, estorno.getTransacaoOrigem());
    }

    @Test
    void expiracaoSoOcorreAposPrazoESemEstorno() {
        CupomResgate cupom = aluno.resgatarVantagem(vantagem);
        cupom.gerarCupom(30);

        LocalDateTime agoraAntes = cupom.getDataExpiracao().minusMinutes(1);
        assertThrows(TransicaoInvalidaException.class, () -> cupom.expirar(agoraAntes));
        assertEquals(StatusResgate.AGUARDANDO_UTILIZACAO, cupom.getStatus());

        LocalDateTime agoraDepois = cupom.getDataExpiracao().plusMinutes(1);
        cupom.expirar(agoraDepois);

        assertEquals(StatusResgate.EXPIRADO, cupom.getStatus());
        assertFalse(cupom.getUtilizado());
        assertNull(cupom.getTransacaoEstorno());
        assertEquals(400, aluno.getSaldoMoedas());
    }

    @Test
    void cupomVencidoBloqueiaConfirmacaoECancelamento() {
        CupomResgate cupom = aluno.resgatarVantagem(vantagem);
        cupom.gerarCupom(30);
        cupom.definirExpiracao(LocalDateTime.now().minusHours(1));

        assertThrows(TransicaoInvalidaException.class, cupom::confirmar);
        assertThrows(TransicaoInvalidaException.class, cupom::cancelar);

        assertEquals(StatusResgate.AGUARDANDO_UTILIZACAO, cupom.getStatus());
        assertNull(cupom.getTransacaoEstorno());
        assertEquals(400, aluno.getSaldoMoedas());
    }

    @Test
    void estadosFinaisRejeitamTodosOsEventos() {
        CupomResgate confirmado = aluno.resgatarVantagem(vantagem);
        confirmado.gerarCupom(30);
        confirmado.confirmar();

        CupomResgate cancelado = aluno.resgatarVantagem(vantagem);
        cancelado.gerarCupom(30);
        cancelado.cancelar();

        CupomResgate expirado = aluno.resgatarVantagem(vantagem);
        expirado.gerarCupom(30);
        expirado.expirar(expirado.getDataExpiracao().plusDays(1));

        for (CupomResgate cupomFinal : List.of(confirmado, cancelado, expirado)) {
            assertThrows(TransicaoInvalidaException.class, () -> cupomFinal.gerarCupom(30));
            assertThrows(TransicaoInvalidaException.class, cupomFinal::confirmar);
            assertThrows(TransicaoInvalidaException.class, cupomFinal::cancelar);
            assertThrows(TransicaoInvalidaException.class, () -> cupomFinal.expirar(LocalDateTime.now().plusDays(60)));
        }
    }
}
