package br.edu.pucminas.moedaestudantil.config;

import br.edu.pucminas.moedaestudantil.dto.ConfiguracaoDTO;
import br.edu.pucminas.moedaestudantil.dto.UsuarioAutenticado;
import br.edu.pucminas.moedaestudantil.exception.AcessoNegadoException;
import br.edu.pucminas.moedaestudantil.exception.CampoInvalidoException;
import br.edu.pucminas.moedaestudantil.model.ConfiguracaoSistema;
import br.edu.pucminas.moedaestudantil.model.enums.TipoPerfil;
import br.edu.pucminas.moedaestudantil.repository.ConfiguracaoSistemaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GerenciadorConfiguracoesTest {

    @Mock
    private ConfiguracaoSistemaRepository repository;

    private GerenciadorConfiguracoes gerenciador;

    @BeforeEach
    void setUp() {
        gerenciador = new GerenciadorConfiguracoes(repository);
    }

    @Test
    void carregarCriaRegistroPadraoQuandoBancoEstaVazioEExpoeInstanciaSingleton() {
        when(repository.findById(ConfiguracaoSistema.ID_UNICO)).thenReturn(Optional.empty());
        when(repository.save(any(ConfiguracaoSistema.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        gerenciador.carregar();

        verify(repository).save(any(ConfiguracaoSistema.class));
        assertSame(gerenciador, GerenciadorConfiguracoes.getInstance());
        assertEquals(ConfiguracaoSistema.PADRAO_MOEDAS_SEMESTRAIS, gerenciador.getMoedasSemestraisProfessor());
        assertEquals(ConfiguracaoSistema.PADRAO_VALIDADE_CUPOM_DIAS, gerenciador.getValidadeCupomDias());
        assertEquals(ConfiguracaoSistema.PADRAO_CUSTO_MAXIMO_VANTAGEM, gerenciador.getCustoMaximoVantagem());
        assertEquals(ConfiguracaoSistema.PADRAO_VALOR_MAXIMO_ENVIO, gerenciador.getValorMaximoEnvioPorTransacao());
    }

    @Test
    void carregarCarregaRegistroExistenteSemCriarNovo() {
        ConfiguracaoSistema existente = new ConfiguracaoSistema(2000, 45, 8000, 1500);
        when(repository.findById(ConfiguracaoSistema.ID_UNICO)).thenReturn(Optional.of(existente));

        gerenciador.carregar();

        verify(repository, never()).save(any());
        assertEquals(2000, gerenciador.getMoedasSemestraisProfessor());
        assertEquals(45, gerenciador.getValidadeCupomDias());
        assertEquals(8000, gerenciador.getCustoMaximoVantagem());
        assertEquals(1500, gerenciador.getValorMaximoEnvioPorTransacao());
    }

    @Test
    void atualizarSalvaEAtualizaCacheParaAdministrador() {
        carregarConfiguracaoInicial();
        UsuarioAutenticado admin = new UsuarioAutenticado(
                1L, "Admin", "admin@pucminas.br", TipoPerfil.ADMINISTRADOR);
        ConfiguracaoDTO novoDto = new ConfiguracaoDTO(1500, 60, 10000, 2000);
        when(repository.save(any(ConfiguracaoSistema.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ConfiguracaoDTO resultado = gerenciador.atualizar(admin, novoDto);

        assertEquals(novoDto, resultado);
        assertEquals(novoDto, gerenciador.getConfiguracoes());
        assertEquals(1500, gerenciador.getMoedasSemestraisProfessor());
        assertEquals(60, gerenciador.getValidadeCupomDias());
        assertEquals(10000, gerenciador.getCustoMaximoVantagem());
        assertEquals(2000, gerenciador.getValorMaximoEnvioPorTransacao());
        verify(repository).save(any(ConfiguracaoSistema.class));
    }

    @Test
    void atualizarRejeitaPerfisNaoAdministradoresSemSalvar() {
        carregarConfiguracaoInicial();
        ConfiguracaoDTO anterior = gerenciador.getConfiguracoes();
        ConfiguracaoDTO novoDto = new ConfiguracaoDTO(1500, 60, 10000, 2000);

        for (TipoPerfil perfil : List.of(TipoPerfil.ALUNO, TipoPerfil.PROFESSOR, TipoPerfil.EMPRESA_PARCEIRA)) {
            UsuarioAutenticado usuario = new UsuarioAutenticado(2L, "Usuario", "user@pucminas.br", perfil);
            assertThrows(AcessoNegadoException.class, () -> gerenciador.atualizar(usuario, novoDto));
        }

        verify(repository, never()).save(any());
        assertEquals(anterior, gerenciador.getConfiguracoes());
    }

    @Test
    void atualizarRejeitaValoresInvalidosEPreservaCacheAnterior() {
        carregarConfiguracaoInicial();
        ConfiguracaoDTO anterior = gerenciador.getConfiguracoes();
        UsuarioAutenticado admin = new UsuarioAutenticado(
                1L, "Admin", "admin@pucminas.br", TipoPerfil.ADMINISTRADOR);

        List<ConfiguracaoDTO> invalidos = List.of(
                new ConfiguracaoDTO(0, 30, 5000, 1000),
                new ConfiguracaoDTO(1000, -1, 5000, 1000),
                new ConfiguracaoDTO(1000, 30, 0, 1000),
                new ConfiguracaoDTO(1000, 30, 5000, -5),
                new ConfiguracaoDTO(ConfiguracaoSistema.MAX_MOEDAS_SEMESTRAIS + 1, 30, 5000, 1000),
                new ConfiguracaoDTO(1000, ConfiguracaoSistema.MAX_VALIDADE_CUPOM_DIAS + 1, 5000, 1000),
                new ConfiguracaoDTO(1000, 30, ConfiguracaoSistema.MAX_CUSTO_VANTAGEM + 1, 1000),
                new ConfiguracaoDTO(1000, 30, 5000, ConfiguracaoSistema.MAX_VALOR_ENVIO + 1)
        );

        for (ConfiguracaoDTO dtoInvalido : invalidos) {
            assertThrows(CampoInvalidoException.class, () -> gerenciador.atualizar(admin, dtoInvalido));
        }

        verify(repository, never()).save(any());
        assertEquals(anterior, gerenciador.getConfiguracoes());
    }

    @Test
    void atualizarPreservaCacheAnteriorQuandoRepositorioLancaExcecao() {
        carregarConfiguracaoInicial();
        ConfiguracaoDTO anterior = gerenciador.getConfiguracoes();
        UsuarioAutenticado admin = new UsuarioAutenticado(
                1L, "Admin", "admin@pucminas.br", TipoPerfil.ADMINISTRADOR);
        ConfiguracaoDTO novoDto = new ConfiguracaoDTO(2500, 90, 20000, 3000);
        when(repository.save(any(ConfiguracaoSistema.class)))
                .thenThrow(new RuntimeException("Falha ao persistir configurações"));

        assertThrows(RuntimeException.class, () -> gerenciador.atualizar(admin, novoDto));
        assertEquals(anterior, gerenciador.getConfiguracoes());
    }

    private void carregarConfiguracaoInicial() {
        when(repository.findById(ConfiguracaoSistema.ID_UNICO))
                .thenReturn(Optional.of(ConfiguracaoSistema.padrao()));
        gerenciador.carregar();
        clearInvocations(repository);
    }
}
