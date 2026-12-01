package br.edu.pucminas.moedaestudantil.config;

import br.edu.pucminas.moedaestudantil.model.Administrador;
import br.edu.pucminas.moedaestudantil.model.Aluno;
import br.edu.pucminas.moedaestudantil.model.CupomResgate;
import br.edu.pucminas.moedaestudantil.model.EmpresaParceira;
import br.edu.pucminas.moedaestudantil.model.InstituicaoEnsino;
import br.edu.pucminas.moedaestudantil.model.Professor;
import br.edu.pucminas.moedaestudantil.model.Transacao;
import br.edu.pucminas.moedaestudantil.model.enums.TipoTransacao;
import br.edu.pucminas.moedaestudantil.repository.AdministradorRepository;
import br.edu.pucminas.moedaestudantil.repository.AlunoRepository;
import br.edu.pucminas.moedaestudantil.repository.CupomResgateRepository;
import br.edu.pucminas.moedaestudantil.repository.EmpresaParceiraRepository;
import br.edu.pucminas.moedaestudantil.repository.InstituicaoEnsinoRepository;
import br.edu.pucminas.moedaestudantil.repository.ProfessorRepository;
import br.edu.pucminas.moedaestudantil.repository.TransacaoRepository;
import br.edu.pucminas.moedaestudantil.repository.UsuarioRepository;
import br.edu.pucminas.moedaestudantil.service.VantagemResgateService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(DataSeeder.class);

    private final InstituicaoEnsinoRepository instituicaoEnsinoRepository;
    private final ProfessorRepository professorRepository;
    private final AlunoRepository alunoRepository;
    private final EmpresaParceiraRepository empresaParceiraRepository;
    private final TransacaoRepository transacaoRepository;
    private final AdministradorRepository administradorRepository;
    private final UsuarioRepository usuarioRepository;
    private final CupomResgateRepository cupomResgateRepository;
    private final VantagemResgateService vantagemResgateService;
    private final GerenciadorConfiguracoes configuracoes;
    private final JdbcTemplate jdbcTemplate;

    public DataSeeder(
            InstituicaoEnsinoRepository instituicaoEnsinoRepository,
            ProfessorRepository professorRepository,
            AlunoRepository alunoRepository,
            EmpresaParceiraRepository empresaParceiraRepository,
            TransacaoRepository transacaoRepository,
            AdministradorRepository administradorRepository,
            UsuarioRepository usuarioRepository,
            CupomResgateRepository cupomResgateRepository,
            VantagemResgateService vantagemResgateService,
            GerenciadorConfiguracoes configuracoes,
            JdbcTemplate jdbcTemplate) {
        this.instituicaoEnsinoRepository = instituicaoEnsinoRepository;
        this.professorRepository = professorRepository;
        this.alunoRepository = alunoRepository;
        this.empresaParceiraRepository = empresaParceiraRepository;
        this.transacaoRepository = transacaoRepository;
        this.administradorRepository = administradorRepository;
        this.usuarioRepository = usuarioRepository;
        this.cupomResgateRepository = cupomResgateRepository;
        this.vantagemResgateService = vantagemResgateService;
        this.configuracoes = configuracoes;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(String... args) {
        removerChecksDeEnumAntigos();

        if (instituicaoEnsinoRepository.count() == 0) {
            InstituicaoEnsino pucMinas = new InstituicaoEnsino(
                    "Pontifícia Universidade Católica de Minas Gerais (PUC Minas)",
                    "17.178.195/0001-67",
                    "Av. Dom José Gaspar, 500 - Coração Eucarístico, Belo Horizonte - MG");
            InstituicaoEnsino ufmg = new InstituicaoEnsino(
                    "Universidade Federal de Minas Gerais (UFMG)",
                    "17.217.985/0001-04",
                    "Av. Pres. Antônio Carlos, 6627 - Pampulha, Belo Horizonte - MG");
            InstituicaoEnsino cefetMg = new InstituicaoEnsino(
                    "Centro Federal de Educação Tecnológica de Minas Gerais (CEFET-MG)",
                    "17.220.203/0001-96",
                    "Av. Amazonas, 5253 - Nova Suíça, Belo Horizonte - MG");

            instituicaoEnsinoRepository.saveAll(List.of(pucMinas, ufmg, cefetMg));
        }

        if (professorRepository.count() == 0) {
            InstituicaoEnsino pucMinas = buscarPucMinas();

            Professor profMilena = new Professor(
                    "Profa. Milena Menezes Adão",
                    "milena.adao@pucminas.br",
                    "milena.adao",
                    "prof123",
                    "111.222.333-44",
                    "Engenharia de Software",
                    pucMinas);
            int cotaSemestral = configuracoes.getMoedasSemestraisProfessor();
            profMilena.setSaldoMoedas(cotaSemestral);

            Professor profCarlos = new Professor(
                    "Prof. Carlos Eduardo Almeida",
                    "carlos.almeida@pucminas.br",
                    "carlos.almeida",
                    "prof123",
                    "555.666.777-88",
                    "Ciência da Computação",
                    pucMinas);
            profCarlos.setSaldoMoedas(cotaSemestral);

            List<Professor> salvos = professorRepository.saveAll(List.of(profMilena, profCarlos));

            for (Professor professor : salvos) {
                transacaoRepository.save(new Transacao(
                        cotaSemestral,
                        "Crédito semestral inicial (" + cotaSemestral + " moedas)",
                        TipoTransacao.CREDITO_SEMESTRAL,
                        professor,
                        null,
                        null));
            }
        }

        if (alunoRepository.count() == 0) {
            InstituicaoEnsino pucMinas = buscarPucMinas();

            Aluno alunoAna = new Aluno(
                    "Ana Clara Ferreira",
                    "ana.ferreira@sga.pucminas.br",
                    "ana.ferreira",
                    "aluno123",
                    "222.333.444-55",
                    "MG-18.456.789",
                    "Rua Coração Eucarístico de Jesus, 210 - Coração Eucarístico, Belo Horizonte - MG",
                    "Engenharia de Software",
                    pucMinas);

            alunoRepository.save(alunoAna);
        }

        if (empresaParceiraRepository.count() == 0) {
            EmpresaParceira cafeteria = new EmpresaParceira(
                    "Cafeteria Campus Coração",
                    "contato@cafeteriacampus.com.br",
                    "cafeteria.campus",
                    "empresa123",
                    "24.680.135/0001-42",
                    "Cafeteria e lanchonete parceira próxima ao campus Coração Eucarístico da PUC Minas em Belo Horizonte.");

            empresaParceiraRepository.save(cafeteria);
        }

        criarAdministrador();
        migrarCuponsLegados();
    }

    // Release 3: o administrador gerencia as configurações globais.
    private void criarAdministrador() {
        if (administradorRepository.count() == 0 && !usuarioRepository.existsByLogin("admin")) {
            administradorRepository.save(new Administrador(
                    "Administrador do Sistema",
                    "admin@moedaestudantil.com.br",
                    "admin",
                    "admin123"));
        }
    }

    // Cupons criados antes da Release 3 não têm status nem validade.
    private void migrarCuponsLegados() {
        int validade = configuracoes.getValidadeCupomDias();
        for (CupomResgate cupom : cupomResgateRepository.findByStatusIsNullOrDataExpiracaoIsNull()) {
            if (cupom.migrarDadosLegados(validade)) {
                cupomResgateRepository.save(cupom);
            }
        }
        vantagemResgateService.expirarCuponsVencidos();
    }

    // O Hibernate 6 cria CHECK constraints para colunas @Enumerated, e o ddl-auto=update não as
    // atualiza quando o enum ganha valores (ADMINISTRADOR, ESTORNO_RESGATE). Removemos as antigas;
    // a validação continua garantida pelo próprio enum na aplicação.
    private void removerChecksDeEnumAntigos() {
        String[] comandos = {
                "ALTER TABLE usuarios DROP CONSTRAINT IF EXISTS usuarios_tipo_perfil_check",
                "ALTER TABLE transacoes DROP CONSTRAINT IF EXISTS transacoes_tipo_check",
                "ALTER TABLE cupons_resgate DROP CONSTRAINT IF EXISTS cupons_resgate_status_check"
        };
        for (String comando : comandos) {
            try {
                jdbcTemplate.execute(comando);
            } catch (RuntimeException ex) {
                logger.warn("Não foi possível executar '{}': {}", comando, ex.getMessage());
            }
        }
    }

    private InstituicaoEnsino buscarPucMinas() {
        return instituicaoEnsinoRepository
                .findByCnpj("17.178.195/0001-67")
                .orElseGet(() -> instituicaoEnsinoRepository.findAll().get(0));
    }
}
