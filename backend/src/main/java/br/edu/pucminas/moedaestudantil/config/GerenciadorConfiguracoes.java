package br.edu.pucminas.moedaestudantil.config;

import br.edu.pucminas.moedaestudantil.dto.ConfiguracaoDTO;
import br.edu.pucminas.moedaestudantil.dto.UsuarioAutenticado;
import br.edu.pucminas.moedaestudantil.model.ConfiguracaoSistema;
import br.edu.pucminas.moedaestudantil.model.enums.TipoPerfil;
import br.edu.pucminas.moedaestudantil.repository.ConfiguracaoSistemaRepository;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Padrão Singleton (GoF) — Funcionalidade 2.1.
 *
 * Ponto único de acesso às configurações globais. Todos os módulos leem os valores
 * desta mesma instância, então nunca existem duas cópias com valores diferentes.
 *
 * - O contêiner Spring cria o bean com escopo singleton (uma instância por aplicação).
 * - {@link #getInstance()} expõe essa mesma instância para código que não recebe injeção
 *   de dependência, no estilo clássico do GoF.
 * - Os valores ficam em cache (um record imutável) e só são trocados depois que a
 *   gravação no banco dá certo; uma falha mantém os valores anteriores.
 */
@Component
public class GerenciadorConfiguracoes {

    private static final Logger logger = LoggerFactory.getLogger(GerenciadorConfiguracoes.class);

    private static volatile GerenciadorConfiguracoes instancia;

    private final ConfiguracaoSistemaRepository repository;

    private volatile ConfiguracaoDTO cache;

    GerenciadorConfiguracoes(ConfiguracaoSistemaRepository repository) {
        this.repository = repository;
    }

    public static GerenciadorConfiguracoes getInstance() {
        if (instancia == null) {
            throw new IllegalStateException("GerenciadorConfiguracoes ainda não foi inicializado.");
        }
        return instancia;
    }

    @PostConstruct
    void carregar() {
        ConfiguracaoSistema configuracao = repository.findById(ConfiguracaoSistema.ID_UNICO)
                .orElseGet(() -> {
                    logger.info("Configurações não encontradas; criando registro com valores padrão.");
                    return repository.save(ConfiguracaoSistema.padrao());
                });
        this.cache = ConfiguracaoDTO.fromEntity(configuracao);
        instancia = this;
    }

    public ConfiguracaoDTO getConfiguracoes() {
        return cache;
    }

    public synchronized ConfiguracaoDTO atualizar(UsuarioAutenticado usuario, ConfiguracaoDTO dto) {
        usuario.exigirPerfil(TipoPerfil.ADMINISTRADOR);

        ConfiguracaoSistema nova = dto.toEntity();
        nova.validar();

        // Só atualiza o cache depois que o banco confirmou a gravação.
        ConfiguracaoSistema salva = repository.save(nova);
        this.cache = ConfiguracaoDTO.fromEntity(salva);
        logger.info("Configurações atualizadas por {}: {}", usuario.email(), cache);
        return cache;
    }

    public int getMoedasSemestraisProfessor() {
        return cache.moedasSemestraisProfessor();
    }

    public int getValidadeCupomDias() {
        return cache.validadeCupomDias();
    }

    public int getCustoMaximoVantagem() {
        return cache.custoMaximoVantagem();
    }

    public int getValorMaximoEnvioPorTransacao() {
        return cache.valorMaximoEnvioPorTransacao();
    }
}
