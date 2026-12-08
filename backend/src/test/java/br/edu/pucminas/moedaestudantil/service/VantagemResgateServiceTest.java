package br.edu.pucminas.moedaestudantil.service;

import br.edu.pucminas.moedaestudantil.config.GerenciadorConfiguracoes;
import br.edu.pucminas.moedaestudantil.dto.CupomResponseDTO;
import br.edu.pucminas.moedaestudantil.dto.UsuarioAutenticado;
import br.edu.pucminas.moedaestudantil.dto.VantagemRequestDTO;
import br.edu.pucminas.moedaestudantil.exception.AcessoNegadoException;
import br.edu.pucminas.moedaestudantil.model.Aluno;
import br.edu.pucminas.moedaestudantil.model.CupomResgate;
import br.edu.pucminas.moedaestudantil.model.EmpresaParceira;
import br.edu.pucminas.moedaestudantil.model.InstituicaoEnsino;
import br.edu.pucminas.moedaestudantil.model.Transacao;
import br.edu.pucminas.moedaestudantil.model.Vantagem;
import br.edu.pucminas.moedaestudantil.model.enums.StatusResgate;
import br.edu.pucminas.moedaestudantil.model.enums.TipoPerfil;
import br.edu.pucminas.moedaestudantil.repository.AlunoRepository;
import br.edu.pucminas.moedaestudantil.repository.CupomResgateRepository;
import br.edu.pucminas.moedaestudantil.repository.EmpresaParceiraRepository;
import br.edu.pucminas.moedaestudantil.repository.TransacaoRepository;
import br.edu.pucminas.moedaestudantil.repository.VantagemRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class VantagemResgateServiceTest {

    @Mock
    private VantagemRepository vantagemRepository;
    @Mock
    private EmpresaParceiraRepository empresaParceiraRepository;
    @Mock
    private AlunoRepository alunoRepository;
    @Mock
    private TransacaoRepository transacaoRepository;
    @Mock
    private CupomResgateRepository cupomResgateRepository;
    @Mock
    private GerenciadorConfiguracoes configuracoes;

    @InjectMocks
    private VantagemResgateService service;

    @Test
    void listarDaEmpresaBuscaSomenteVantagensAtivasNoRepositorio() {
        UsuarioAutenticado usuario = new UsuarioAutenticado(
                42L, "Empresa", "empresa@example.com", TipoPerfil.EMPRESA_PARCEIRA);
        Vantagem vantagem = new Vantagem();
        when(vantagemRepository.findByEmpresaParceiraIdAndAtivaTrue(42L))
                .thenReturn(List.of(vantagem));

        var resultado = service.listarDaEmpresa(usuario);

        assertEquals(1, resultado.size());
        verify(vantagemRepository).findByEmpresaParceiraIdAndAtivaTrue(42L);
    }

    @Test
    void criarRejeitaCustoAcimaDoMaximoConfigurado() {
        UsuarioAutenticado usuario = new UsuarioAutenticado(
                42L, "Empresa", "empresa@example.com", TipoPerfil.EMPRESA_PARCEIRA);
        EmpresaParceira empresa = criarEmpresa(42L);
        VantagemRequestDTO dto = new VantagemRequestDTO(
                "Notebook", "Desconto especial", "http://img.com/notebook.png", 501);
        when(empresaParceiraRepository.findById(42L)).thenReturn(Optional.of(empresa));
        when(configuracoes.getCustoMaximoVantagem()).thenReturn(500);

        assertThrows(IllegalArgumentException.class, () -> service.criar(usuario, dto));
        verify(vantagemRepository, never()).save(any());
    }

    @Test
    void resgatarUsaValidadeConfiguradaTransicionaParaAguardandoESalvaEntidades() {
        UsuarioAutenticado usuario = new UsuarioAutenticado(
                10L, "Aluno", "aluno@example.com", TipoPerfil.ALUNO);
        Aluno aluno = criarAluno(10L, 300);
        EmpresaParceira empresa = criarEmpresa(42L);
        Vantagem vantagem = new Vantagem(5L, "Cafe", "Cafe expresso", "http://img.com/cafe.png", 100, true, empresa);

        when(alunoRepository.findById(10L)).thenReturn(Optional.of(aluno));
        when(vantagemRepository.findById(5L)).thenReturn(Optional.of(vantagem));
        when(configuracoes.getValidadeCupomDias()).thenReturn(15);
        when(cupomResgateRepository.save(any(CupomResgate.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        CupomResponseDTO resposta = service.resgatar(usuario, 5L);

        assertEquals(StatusResgate.AGUARDANDO_UTILIZACAO, resposta.status());
        assertNotNull(resposta.dataExpiracao());
        assertEquals(15L, ChronoUnit.DAYS.between(resposta.dataGeracao(), resposta.dataExpiracao()));
        assertEquals(200, resposta.saldoRestanteAluno());
        verify(configuracoes).getValidadeCupomDias();
        verify(transacaoRepository).save(any(Transacao.class));
        verify(alunoRepository).save(aluno);
        verify(cupomResgateRepository).save(any(CupomResgate.class));
    }

    @Test
    void cancelarRejeitaQuandoCupomPertenceAOutroAluno() {
        UsuarioAutenticado outroAluno = new UsuarioAutenticado(
                99L, "Outro", "outro@example.com", TipoPerfil.ALUNO);
        Aluno dono = criarAluno(10L, 300);
        Vantagem vantagem = new Vantagem(5L, "Cafe", "Cafe expresso", "http://img.com/cafe.png", 100, true, criarEmpresa(42L));
        CupomResgate cupom = dono.resgatarVantagem(vantagem);
        cupom.gerarCupom(30);

        when(cupomResgateRepository.findById(7L)).thenReturn(Optional.of(cupom));

        assertThrows(AcessoNegadoException.class, () -> service.cancelar(outroAluno, 7L));
        verify(transacaoRepository, never()).save(any());
        verify(alunoRepository, never()).save(any());
        verify(cupomResgateRepository, never()).save(any());
    }

    @Test
    void cancelarSalvaTransacaoDeEstornoQuandoCupomEDoAluno() {
        UsuarioAutenticado usuarioDono = new UsuarioAutenticado(
                10L, "Aluno", "aluno@example.com", TipoPerfil.ALUNO);
        Aluno aluno = criarAluno(10L, 300);
        Vantagem vantagem = new Vantagem(5L, "Cafe", "Cafe expresso", "http://img.com/cafe.png", 100, true, criarEmpresa(42L));
        CupomResgate cupom = aluno.resgatarVantagem(vantagem);
        cupom.gerarCupom(30);

        when(cupomResgateRepository.findById(7L)).thenReturn(Optional.of(cupom));
        when(cupomResgateRepository.save(any(CupomResgate.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        CupomResponseDTO resposta = service.cancelar(usuarioDono, 7L);

        assertEquals(StatusResgate.CANCELADO, resposta.status());
        assertEquals(300, resposta.saldoRestanteAluno());
        assertNotNull(cupom.getTransacaoEstorno());
        verify(transacaoRepository).save(cupom.getTransacaoEstorno());
        verify(alunoRepository).save(aluno);
        verify(cupomResgateRepository).save(cupom);
    }

    @Test
    void confirmarUsoRejeitaQuandoCupomPertenceAOutraEmpresa() {
        UsuarioAutenticado outraEmpresa = new UsuarioAutenticado(
                88L, "Outra Empresa", "outra@example.com", TipoPerfil.EMPRESA_PARCEIRA);
        Aluno aluno = criarAluno(10L, 300);
        Vantagem vantagem = new Vantagem(5L, "Cafe", "Cafe expresso", "http://img.com/cafe.png", 100, true, criarEmpresa(42L));
        CupomResgate cupom = aluno.resgatarVantagem(vantagem);
        cupom.gerarCupom(30);

        when(cupomResgateRepository.findByCodigoGerado(cupom.getCodigoGerado())).thenReturn(Optional.of(cupom));

        assertThrows(AcessoNegadoException.class,
                () -> service.confirmarUso(outraEmpresa, cupom.getCodigoGerado().toLowerCase()));
        verify(cupomResgateRepository, never()).save(any());
    }

    @Test
    void confirmarUsoTransicionaParaConfirmadoQuandoPertenceAEmpresa() {
        UsuarioAutenticado empresaDona = new UsuarioAutenticado(
                42L, "Empresa", "empresa@example.com", TipoPerfil.EMPRESA_PARCEIRA);
        Aluno aluno = criarAluno(10L, 300);
        Vantagem vantagem = new Vantagem(5L, "Cafe", "Cafe expresso", "http://img.com/cafe.png", 100, true, criarEmpresa(42L));
        CupomResgate cupom = aluno.resgatarVantagem(vantagem);
        cupom.gerarCupom(30);

        when(cupomResgateRepository.findByCodigoGerado(cupom.getCodigoGerado())).thenReturn(Optional.of(cupom));
        when(cupomResgateRepository.save(any(CupomResgate.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        CupomResponseDTO resposta = service.confirmarUso(empresaDona, " " + cupom.getCodigoGerado().toLowerCase() + " ");

        assertEquals(StatusResgate.CONFIRMADO, resposta.status());
        assertTrue(resposta.utilizado());
        assertNotNull(resposta.dataUtilizacao());
        verify(cupomResgateRepository).save(cupom);
    }

    @Test
    void expirarCuponsVencidosExpiraTodosERetornaQuantidade() {
        Aluno aluno = criarAluno(10L, 500);
        Vantagem vantagem = new Vantagem(5L, "Cafe", "Cafe expresso", "http://img.com/cafe.png", 100, true, criarEmpresa(42L));
        CupomResgate cupom1 = aluno.resgatarVantagem(vantagem);
        cupom1.gerarCupom(30);
        cupom1.definirExpiracao(LocalDateTime.now().minusDays(2));

        CupomResgate cupom2 = aluno.resgatarVantagem(vantagem);
        cupom2.gerarCupom(30);
        cupom2.definirExpiracao(LocalDateTime.now().minusHours(3));

        when(cupomResgateRepository.findByStatusAndDataExpiracaoBefore(
                eq(StatusResgate.AGUARDANDO_UTILIZACAO), any(LocalDateTime.class)))
                .thenReturn(List.of(cupom1, cupom2));

        int expirados = service.expirarCuponsVencidos();

        assertEquals(2, expirados);
        assertEquals(StatusResgate.EXPIRADO, cupom1.getStatus());
        assertEquals(StatusResgate.EXPIRADO, cupom2.getStatus());
        verify(cupomResgateRepository).save(cupom1);
        verify(cupomResgateRepository).save(cupom2);
    }

    private Aluno criarAluno(Long id, int saldoInicial) {
        InstituicaoEnsino instituicao = new InstituicaoEnsino("PUC Minas", "17.178.195/0001-67", "Av. Dom José Gaspar, 500");
        Aluno aluno = new Aluno("Aluno", "aluno@example.com", "aluno", "senha123",
                "123.456.789-00", "MG-12.345.678", "Rua A, 10", "Engenharia de Software", instituicao);
        aluno.setId(id);
        aluno.adicionarMoedas(saldoInicial);
        return aluno;
    }

    private EmpresaParceira criarEmpresa(Long id) {
        EmpresaParceira empresa = new EmpresaParceira(
                "Empresa", "empresa@example.com", "empresa", "senha123", "12.345.678/0001-99", "Parceira");
        empresa.setId(id);
        return empresa;
    }
}
