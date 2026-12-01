package br.edu.pucminas.moedaestudantil.service;

import br.edu.pucminas.moedaestudantil.config.GerenciadorConfiguracoes;
import br.edu.pucminas.moedaestudantil.dto.UsuarioAutenticado;
import br.edu.pucminas.moedaestudantil.model.Vantagem;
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

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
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
}
