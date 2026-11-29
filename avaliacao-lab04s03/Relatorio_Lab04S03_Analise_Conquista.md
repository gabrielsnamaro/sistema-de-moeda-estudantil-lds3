# Relatório de Análise Crítica e Refatorações GRASP — Projeto Conquista (Lab04S03)

- **Instituição:** Pontifícia Universidade Católica de Minas Gerais (PUC Minas) — Engenharia de Software
- **Disciplina:** Laboratório de Desenvolvimento de Software (Projeto de Software) — 2º Semestre/2026
- **Docente:** Profa. Milena Menezes Adão
- **Equipe avaliadora:** Fabrício Rocha Lopes, Gabriel Silva Neiva Amaro, Otávio Chaves Silva e Samuel Rocha Ferraz Gonçalves Rebula
- **Projeto avaliado:** **Conquista — Sistema de Moeda Estudantil** (`https://github.com/gusLeonardi/moeda-estudantil`, branch `master`, commit base `01cef4d`, front-end em produção em `https://conquista-front.onrender.com`)
- **Pull Request das refatorações GRASP:** [`https://github.com/gusLeonardi/moeda-estudantil/pull/1`](https://github.com/gusLeonardi/moeda-estudantil/pull/1) (fork `https://github.com/gabrielsnamaro/moeda-estudantil`, branch `refactor/grasp-lab04s03`, commits `a16cf8f`, `6baa532` e `11941db`)
- **Data:** 28/11/2026

---

## 1. Arquitetura e Tecnologias Utilizadas

O projeto **Conquista** implementa o sistema de moeda estudantil em uma arquitetura web cliente-servidor separada entre SPA (Single Page Application) e API REST, estruturada em camadas no back-end:

```text
React 18 + TypeScript + Vite + Tailwind + RHF + Zod + Axios (View)
   │  HTTP / JSON + JWT Bearer
   ▼
FastAPI + Pydantic v2 + Uvicorn (Routers / Controller)
   │
   ▼
Services (Regras de negócio, transações e notificações)
   │
   ▼
Repositories (Acesso a dados)
   │
   ▼
SQLAlchemy 2.0 + Alembic + PostgreSQL / Neon (Model / Persistência)
```

### Stack tecnológica por camada

| Camada | Tecnologias e Ferramentas | Evidência no Repositório |
| :--- | :--- | :--- |
| **Front-end (View)** | React 18.3, TypeScript 5.6, Vite 6.0, Tailwind CSS 3.4, React Router DOM 7.1, React Hook Form 7.54, Zod 3.24, Axios 1.7, Lucide React | `frontend/package.json` (`versão 2.0.0`) |
| **Back-end (API / Controller)** | Python 3.13, FastAPI, Pydantic v2, Uvicorn | `backend/app/main.py` (`versão 3.0.0`), `backend/requirements.txt` |
| **Serviços e Segurança** | PyJWT (`HS256`), `pwdlib[argon2]` (Argon2id), `smtplib` / `EmailMessage` | `backend/app/services/auth.py`, `backend/app/services/email_service.py` |
| **Persistência e Migrações** | SQLAlchemy 2.0, Alembic, PostgreSQL (`psycopg`, Neon em produção com `sslmode=require`) | `backend/app/models/entities.py`, `backend/alembic/versions/` |
| **Testes Automatizados** | `pytest` (43 testes no back-end com SQLite em memória) e Vitest + Testing Library + JSDOM (19 testes no front-end) | `backend/tests/`, `frontend/src/**/*.test.*` |
| **Implantação** | Render Web Service (`conquista-api`) e Render Static Site (`conquista-front`) | `render.yaml`, URL `https://conquista-front.onrender.com` |

### Pontos fortes identificados

1. **Segurança de autenticação e hashing:** senhas armazenadas com **Argon2id** (`pwdlib[argon2]`) e autenticação baseada em JWT `HS256` com expiração diferenciada (30 minutos para usuários comuns e 15 minutos para administradores, com `jti` único em cada token).
2. **Rate limiting persistido em banco:** controle de tentativas em `auth_rate_limits` com chaves derivadas por HMAC, protegendo fluxos sensíveis (`login`, `admin-login`, `activation` e provisionamento de professores).
3. **Proteção anti-enumeração na ativação de contas:** `POST /api/auth/activation/request` retorna `202` com mensagem neutra sem revelar se o e-mail existe ou se a conta já foi ativada (`services/auth.py:119-123`).
4. **Validação anti-SSRF em imagens de vantagens:** `backend/app/schemas/vantagem.py:40-62` exige esquema `https`, rejeita credenciais embutidas na URL, bloqueia `localhost`/`.local` e valida endereços IP com `address.is_global`.
5. **Consistência transacional e idempotência:** o débito de moedas e resgates utiliza atualização condicional atômica (`UPDATE ... WHERE saldo >= valor`), evitando saldo negativo sob concorrência, e o resgate de vantagens implementa idempotência por `idempotency_key` com tratamento de colisão via `IntegrityError`.
6. **Cobertura de testes automatizados:** suíte sólida com **43 testes `pytest`** no back-end e **19 testes Vitest** no front-end cobrindo autenticação, ativação, concorrência/idempotência e fluxos principais.

### Problemas e oportunidades arquiteturais

1. **Router monolítico (*Bloated Controller*):** `backend/app/routers/api.py` (538 linhas, 43 endpoints) concentrava 7 contextos distintos (autenticação, autenticação administrativa, alunos, empresas, instituições/dashboard, professores/admin professores, moedas/créditos e vantagens/resgates/cupons). O arquivo duplicava a validação de `ADMIN_CRON_TOKEN` (`import hmac` nas linhas `328-331` e `397-400`), realizava login administrativo inline com `__import__("hmac")` (`linha 100`), acessava o ORM diretamente via `db.get(Usuario, ...)` em 4 rotas admin (`linhas 278, 286, 305, 319`) e duplicava filtragem textual em memória nas rotas `listar_alunos` (`128-134`) e `listar_empresas` (`182-186`).
2. **Violação da camada Repository e código morto:** `BaseRepository` (`backend/app/repositories/base.py`) nunca é herdada nem importada. Em `backend/app/services/crud.py`, `AlunoService`, `EmpresaService` e `InstituicaoService` executavam consultas e comandos (`select`, `self.db.add`, `self.db.delete`) diretamente na `Session` — limitação inclusive reconhecida pela própria equipe em `docs/consistencia-uml.md:53`. Além disso, `services/auth.py:128-165` usava SQL bruto (`text(...)`) na tabela `ativacoes_conta` apesar de a entidade ORM `AtivacaoConta` já existir em `models/entities.py:57-61`, e `MoedasRepository.creditar_semestre` (`repositories/moedas.py:5,108`) acoplava o repositório ao dialeto `postgresql.insert`, incompatível com o SQLite usado nos testes.
3. **Acoplamento de serviços de domínio a SMTP e ao framework HTTP:** `services/email_service.py` chamava `load_dotenv` e lia `os.getenv("SMTP_*")` diretamente fora de `Settings` (`core/config.py`). Além disso, `MoedasService.transferir` (`moedas.py:225`) disparava e-mail **sincronamente** (bloqueando a resposta HTTP por até 8 segundos em caso de latência/timeout SMTP), enquanto `ResgateService.create` (`vantagens.py:287-290`) utilizava `fastapi.BackgroundTasks`, gerando inconsistência entre os fluxos e acoplando o serviço de domínio ao framework web.
4. **Modelo de domínio anêmico e duplicações em serviços:** `models/entities.py` não possuía métodos de comportamento/atualização de estado; `ResgateService.create` (`vantagens.py:201-292`, 92 linhas) duplicava a validação de conflito de `idempotency_key` (`linhas 210-219` e `258-267`) e gerava códigos de cupom inline; `MoedasService.extrato_aluno` (`moedas.py:260-329`) instanciava `VantagemRepository(self.db)` no meio do método e ordenava tuplas posicionais cruas `(data, 0/1, id, dto)`.
5. **Infraestrutura como código (IaC) incompleta:** `render.yaml` declara apenas o Web Service da API (`conquista-api`), omitindo o Static Site do front-end (`conquista-front`) que roda em produção, enquanto mantém `frontend/vercel.json` sem uso efetivo.

---

## 2. Organização do Repositório GitHub

A organização documental do repositório apresenta degradação severa, com troca de nomes e conteúdos em 12 arquivos de `docs/` e `docs/modelagem/`, além de resíduos de sistema operacional e um conflito de merge versionado na branch `master`.

### Arquivos corrompidos ou com nomes/conteúdos trocados

| Arquivo no Repositório | Conteúdo Esperado pelo Nome | Conteúdo Real Encontrado |
| :--- | :--- | :--- |
| `docs/modelagem/diagrama-classes-sprint3.mmd` | Código Mermaid de classes | **PDF binário de 3 páginas** (cópia de `Lab03S03-modelagem-atualizada.pdf`) |
| `docs/modelagem/diagrama-er-sprint3.mmd` | Diagrama Entidade-Relacionamento | Código Mermaid `classDiagram` |
| `docs/modelo-er.md` | Documentação Markdown do modelo ER | Código Mermaid `erDiagram` cru (sem cerca ` ```mermaid `) |
| `docs/persistencia.md` | Documentação Markdown de persistência | Código Mermaid `erDiagram` cru (sem cerca ` ```mermaid `) |
| `docs/apresentacao-sprint3.md` | Roteiro de apresentação da Sprint 3 | Texto `# Modelo Entidade-Relacionamento — Sprint 3` |
| `docs/arquitetura.md` | Documentação de arquitetura | Texto `# Persistência — Sprint 3` |
| `docs/modelo-er.mmd` | Diagrama ER em Mermaid | `sequenceDiagram` de cadastro de aluno |
| `docs/arquitetura-camadas.mmd` | Diagrama de arquitetura em camadas | `classDiagram` |
| `docs/componentes.mmd` | Diagrama de componentes UML | `flowchart LR` de camadas |
| `docs/fluxo-resgate.mmd` | Fluxo de resgate de vantagens | Visão textual/diagramática de implantação |
| `docs/implantacao.mmd` | Diagrama de implantação | Texto Markdown sobre fluxos de moedas |
| `docs/modelo-er-moedas.mmd`, `docs/modelo-classes-moedas.mmd`, `docs/sequencia-cadastro-aluno.mmd` | Diagramas Mermaid de moedas e sequência | Roteiros Markdown de apresentação/demonstração |

### Outros problemas de higiene e histórico Git

- **Conflito de merge Git commitado sem resolução:** `docs/fluxo-moedas.md:1-13` contém marcadores literais `<<<<<<< HEAD`, `=======` e `>>>>>>> e38c69600494b4381d7887e05259c22509c46b80` ativos na branch `master`.
- **Resíduos e duplicatas versionados:**
  - Três arquivos `.DS_Store` commitados (`.DS_Store`, `docs/.DS_Store` e `docs/modelagem/.DS_Store`), ausentes no `.gitignore`.
  - Duplicatas com sufixo `(1)` em `docs/modelagem/` (`Lab03S03-modelagem-atualizada (1).md` e `RELATORIO-ALTERACOES-SPRINT3 (1).md`), quebrando o link de `docs/auditoria-sprint3.md` para `modelagem/Lab03S03-modelagem-atualizada.md`.
  - `package-lock.json` órfão na raiz do repositório, enquanto o `package.json` reside em `frontend/`.
  - `backend/migracoes.sql` estático coexistindo com as migrações versionadas em `backend/alembic/versions/`.
  - PDF consolidado isolado em `output/pdf/` fora de `docs/`.
- **Histórico Git:** desenvolvimento concentrado exclusivamente na branch `master` (sem feature branches nem Pull Requests anteriores), com mensagens genéricas em diversos commits (`delete archives`, `.gitignore`, `Add files via upload`, `feat sprint 1 lab 04`).

---

## 3. Dificuldade para Configuração do Ambiente Seguindo o `README.md`

Ao seguir as instruções do `README.md` para subir o ambiente localmente, identificam-se quatro barreiras relevantes:

1. **Acoplamento exclusivo a Windows PowerShell:** todos os comandos documentados assumem ambiente Windows PowerShell (`.\.venv\Scripts\Activate.ps1`, `Copy-Item .\.env.example .\.env`, `Set-Location .\backend`, `..\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000`), sem comandos equivalentes para Linux/macOS (`bash`/`zsh`).
2. **Ausência de `docker-compose.yml` e `Dockerfile`:** não há conteinerização para subir back-end, front-end e banco com um comando único; o avaliador precisa instalar manualmente Python 3.13, Node.js 22 e PostgreSQL local (ou configurar conta Neon com TLS `sslmode=require`).
3. **Atrito alto no primeiro acesso (seed incompleto):** `backend/app/database/seed.py` popula apenas as 3 instituições de ensino (`PUC Minas`, `UFMG`, `CEFET-MG`), sem cadastrar nenhum professor, aluno ou empresa. Para testar o envio de moedas localmente, é necessário gerar hash com `scripts/hash_admin_password.py`, preencher `ADMIN_UI_USERNAME`, `ADMIN_UI_PASSWORD_HASH` e `ADMIN_CRON_TOKEN` no `.env` e provisionar um professor pela interface administrativa (o que exige servidor SMTP real para entrega do token de ativação) ou via requisição direta `POST /api/professores` autenticada com o cabeçalho `X-Admin-Token`.
4. **Dependências Python sem lockfile:** `backend/requirements.txt` especifica faixas de versões abertas (`>=`, `<`) sem arquivo de trava (`requirements.lock`/`uv.lock`/`poetry.lock`), podendo produzir ambientes distintos ao longo do tempo.

---

## 4. Erros nos Diagramas Desenvolvidos (UML e ER)

### 4.1 Diagrama de Implantação (`docs/modelagem/lab04-diagrama-implantacao.puml`)

- **Divergência entre ambiente planejado e produção real:** o diagrama declara `Vercel PLANEJADO` (referenciando `vercel.json`) e inclui a nota *"Nenhuma URL publica foi verificada; este diagrama nao declara deploy concluido"*, contradizendo o ambiente efetivamente publicado no **Render Static Site** (`https://conquista-front.onrender.com`).
- **Posicionamento incoerente de componente:** coloca `Alembic CLI` dentro do nó `Render`, mesmo afirmando na descrição que as migrações são executadas manualmente fora do processo de inicialização do Render.
- **Estereótipo inadequado:** aplica `<<executionEnvironment>>` ao nó `database "Neon"`, quando o estereótipo apropriado para serviço gerenciado de banco de dados/SGBD em nuvem é `<<database>>` ou `<<device>>`/`<<node>>` específico de persistência.

### 4.2 Diagrama de Visão Geral de Interação (`docs/modelagem/lab04-visao-geral-interacao.puml`)

- **Omissão de fluxos existentes:** omite o cadastro público de Aluno e Empresa (ator visitante) e o fluxo de execução/consulta de Crédito Semestral.
- **Afirmação incorreta de controle de acesso:** descreve *"Consultar catalogo publico de vantagens ativas"* para `ALUNO`, porém `GET /api/vantagens/catalogo` não é público — exige JWT válido com perfil `ALUNO` (`require_role("ALUNO")`).
- **Desvio de notação UML:** utiliza ações comuns no formato `:<<InteractionUse>> ref ...` sem moldura UML padrão `sd` / `ref` e apresenta o ramo `else (EMPRESA)` sem guarda explícita formal `[perfil == EMPRESA]`.

### 4.3 Diagramas de Sequência (`docs/modelagem/lab04-seq-*.puml`)

- **`lab04-seq-cupom.puml` (linhas 24 e 39):** as mensagens de sucesso retornam diretamente `CupomService --> UI`, saltando a lifeline intermediária `API` e omitindo o código de status HTTP `200` (enquanto os ramos de erro retornam corretamente por `API --> UI`).
- **`lab04-seq-autenticacao.puml` e `lab04-seq-admin-professores.puml`:** acessam `DB` diretamente a partir dos serviços sem passar por uma lifeline `Repository` (inconsistente com os demais diagramas de sequência da mesma pasta) e utilizam lifelines inexistentes no código (`Admin Auth Router`, `Admin Professor Router`, `ActivationService`).
- **`lab04-seq-resgate.puml` (linha 35):** modela o envio de e-mail via `SMTP` como etapa síncrona antes de `ResgateService --> API` e `201 + codigo do cupom`, divergindo do código em `master` (`backend/app/services/vantagens.py:290`), onde o despacho é agendado em `BackgroundTasks` após a confirmação da transação.
- **Cobertura incompleta na Sprint 1 do Lab04:** faltam diagramas de sequência dedicados para Cadastro de Aluno, Cadastro de Empresa, Cadastro de Vantagem, Consulta de Extrato e Crédito Semestral.

### 4.4 Diagramas da Release 1 (Casos de Uso, Classes, Modelo ER e Componentes)

- **Casos de Uso (`Lab03S01-modelagem-atualizada.pdf`, pág. 3):** `UC01 Autenticar` aparece isolado sem associação direta com os atores; o ator secundário `Sistema` foi posicionado à esquerda junto aos atores primários; faltam os casos de uso introduzidos na Release 2 (gestão administrativa de professores e ativação de conta legada).
- **Diagrama de Classes (`Lab03S01-modelagem-atualizada.pdf`, pág. 7):** apresenta inconsistência de tipos monetários no mesmo diagrama (`Professor.saldo: int` versus `Aluno.saldo: Decimal`), usa agregação (`◇`) em `EmpresaParceira → Vantagem` onde o vínculo de posse exclusiva e ciclo de vida dependente pede composição (`◆`), e omite entidades da Release 2 (`CreditoSemestral`, `AtivacaoConta`, `AuthRateLimit`). Em `docs/modelagem/`, `diagrama-classes-sprint3.mmd` está corrompido (PDF binário) e `diagrama-er-sprint3.mmd` traz um `classDiagram` incompleto sem métodos nem os novos campos.
- **Modelo Entidade-Relacionamento (`docs/modelo-er.md`):** representa apenas 5 das 11 tabelas reais do banco (faltam `professores`, `transferencias_moedas`, `vantagens`, `resgates_vantagens`, `creditos_semestrais`, `ativacoes_conta` e `auth_rate_limits`).
- **Diagrama de Componentes (`Lab03S01-modelagem-atualizada.pdf`, pág. 9 e `docs/componentes.mmd`):** lista artefatos que não existem ou foram substituídos na implementação final (`AuthRouter`, `ProfessorRouter`, `Extrato/Vantagem`, `bcrypt`, `APScheduler` e `Armazenamento de fotos`), e `docs/componentes.mmd` utiliza `flowchart LR` em vez de notação UML de componentes.

---

## 5. Erros no Alinhamento entre Projeto (Modelos/Requisitos) e Implementação (Código)

| # | Requisito / Modelo | Implementação Real (`master`, `01cef4d`) | Impacto / Classificação |
| :-: | :--- | :--- | :--- |
| 1 | **US08:** Professor só envia moedas a aluno da **mesma instituição** (`Lab03S01`, pág. 5) | `MoedasService.transferir` (`backend/app/services/moedas.py:184-233`) não compara `professor.professor.instituicao_id` com `aluno.aluno.instituicao_id` | **Crítico:** violação direta de regra de negócio |
| 2 | **US10 / UC12:** Crédito semestral automático (`APScheduler`) listado no extrato do professor | Endpoint manual `POST /api/moedas/creditos-semestrais` (`X-Admin-Token`) e histórico em rota separada, ausente de `extrato_professor` | **Alto:** automação e visibilidade divergentes |
| 3 | **US11:** Pré-cadastro de professores pelo sistema / seed | `backend/app/database/seed.py` cadastra apenas as 3 instituições | **Médio:** dificulta validação inicial |
| 4 | **Diagrama de Classes:** Herança (`Usuario ← Aluno/Professor/Empresa`, `Transacao ← Envio/Resgate`, `StatusCupom`, `login`) | Composição 1:1 (`Usuario` + tabelas de perfil), tabelas independentes `TransferenciaMoedas` e `ResgateVantagem`, `utilizado_em` e login por `email` | **Médio:** desalinhamento estrutural modelo × ORM |
| 5 | **Cadastro/Edição de Vantagem:** Foto obrigatória no domínio | `VantagemCreate` exige `imagem_url`, mas `VantagemUpdate` (`schemas/vantagem.py:31`) define `= None`, apagando a foto na edição | **Alto:** perda de dado obrigatório na edição |
| 6 | **Implantação e Docs:** Vercel, sem autenticação/e-mail em docs legadas, versão única | Produção no Render Static Site; `docs/fluxo-moedas.md` e `docs/implantacao.mmd` obsoletos; API `3.0.0` (`main.py:13`) vs Front `2.0.0` (`package.json`) | **Médio:** documentação enganosa para manutenção |

### Detalhamento dos 6 desalinhamentos críticos

1. **Transferência entre instituições distintas (US08):** embora a especificação de requisitos estabeleça que o aluno destinatário deve pertencer à mesma instituição de ensino do professor remetente, `MoedasService.transferir` valida apenas a existência do professor, a existência do aluno e o saldo disponível em `MoedasRepository.transferir`.
2. **Crédito semestral automático × disparo manual:** o modelo arquitetural previa `APScheduler` executando créditos semestrais automaticamente e exibindo esses lançamentos no extrato do professor; o código optou por um endpoint HTTP protegido por `X-Admin-Token` para disparo externo (cron) e manteve a listagem isolada em `GET /api/professores/{professor_id}/creditos-semestrais`.
3. **Seed sem professores pré-cadastrados (US11):** a ausência de professores no `seed.py` contradiz a premissa de que professores já chegam pré-cadastrados para utilização imediata do sistema, exigindo provisionamento manual via painel administrativo ou API protegida.
4. **Herança vs. Composição no modelo de domínio:** enquanto os diagramas de classes da Release 1 assumem herança entre usuários e entre transações, a implementação em SQLAlchemy adota composição 1:1 com chave primária compartilhada (`usuario_id`), desacoplando `TransferenciaMoedas` e `ResgateVantagem` e substituindo `StatusCupom` pelo campo temporal `utilizado_em: datetime | None`.
5. **Sobrescrita silenciosa de `imagem_url` na edição de vantagem:** ao definir `imagem_url: Annotated[str | None, Field(max_length=500)] = None` em `VantagemUpdate` (`schemas/vantagem.py:31`), uma edição parcial ou sem reenvio da URL zera a imagem que era obrigatória em `VantagemCreate`.
6. **Divergências de implantação, documentação e versionamento:** o front-end roda em produção no Render (`https://conquista-front.onrender.com`), mas `lab04-diagrama-implantacao.puml` e `frontend/vercel.json` ainda apontam para Vercel; paralelamente, `backend/app/main.py:13` declara versão `3.0.0` enquanto `frontend/package.json` declara `2.0.0`.

---

## 6. Refatorações Aplicadas com Padrões GRASP (Pull Request `#1`)

As refatorações de código solicitadas na Lab04S03 foram aplicadas diretamente em fork do projeto avaliado e submetidas por meio de **Pull Request único** com três commits atômicos (um por conjunto de refatorações GRASP), mantendo 100% de compatibilidade com os 43 endpoints HTTP e com a suíte de testes existente:

- **Pull Request oficial no GitHub:** [`https://github.com/gusLeonardi/moeda-estudantil/pull/1`](https://github.com/gusLeonardi/moeda-estudantil/pull/1)
- **Branch de origem:** `gabrielsnamaro/moeda-estudantil:refactor/grasp-lab04s03` → `gusLeonardi/moeda-estudantil:master`
- **Escopo total do diff (`master..HEAD`):** `18 files changed, 1223 insertions(+), 731 deletions(-)` — estritamente restrito a arquivos `.py` em `backend/app/`.

### Resumo dos 3 commits de refatoração

| Commit | Padrões GRASP Aplicados | Arquivos Criados / Alterados | Objetivo Principal |
| :---: | :--- | :--- | :--- |
| **`a16cf8f`** | **Controller**, **High Cohesion**, **Low Coupling**, **Indirection** | `routers/deps.py`, `auth.py`, `cadastros.py`, `professores.py`, `moedas.py`, `vantagens.py`, `api.py`, `services/auth.py`, `services/moedas.py` | Decompor o router monolítico (538 linhas / 43 rotas) por domínio, extrair `require_cron_token`, mover `authenticate_admin` para `services/auth.py` e remover `db.get(Usuario, ...)` das rotas admin. |
| **`6baa532`** | **Information Expert**, **Pure Fabrication**, **Low Coupling** | `models/entities.py`, `models/__init__.py`, `repositories/ativacao.py`, `repositories/usuario.py`, `services/crud.py`, `services/auth.py`, `services/moedas.py`, `routers/cadastros.py` | Atribuir métodos de atualização às entidades, concluir migração para `UsuarioRepository` (removendo SQL/ORM direto de `crud.py` e filtro em memória do router) e extrair `AtivacaoContaRepository` para eliminar SQL bruto de `services/auth.py`. |
| **`11941db`** | **Pure Fabrication**, **Protected Variations**, **High Cohesion** | `services/notificacoes.py`, `services/extrato.py`, `services/email_service.py`, `services/vantagens.py`, `services/moedas.py`, `routers/moedas.py`, `routers/vantagens.py` | Introduzir protocolo `NotificadorTransacoes` + `NotificadorEmailSMTP` (unificando envio assíncrono em background nos dois fluxos), extrair `SmtpConfig`, `GeradorCodigoCupom`, `_resolver_resgate_existente` e `MontadorExtratoAluno`. |

---

### 6.1 Refatoração 1 (Commit `a16cf8f`) — Controller, High Cohesion, Low Coupling e Indirection

- **Problema identificado:** `backend/app/routers/api.py` (538 linhas, 43 endpoints) funcionava como um *Bloated Controller*, misturando autenticação, admin, cadastros, professores, moedas e vantagens no mesmo módulo. Além disso, duplicava a checagem de `ADMIN_CRON_TOKEN`, fazia login administrativo inline com `__import__("hmac")` e consultava `db.get(Usuario, ...)` diretamente nas rotas de `/admin/professores`.
- **Padrões GRASP aplicados:**
  - **Controller & High Cohesion:** divisão de `api.py` em cinco routers coesos por subdomínio (`auth.py`, `cadastros.py`, `professores.py`, `moedas.py` e `vantagens.py`), além de `deps.py` para dependências transversais, mantendo `api.py` (14 linhas) apenas como agregador.
  - **Indirection & Low Coupling:** extração da dependência `require_cron_token` em `routers/deps.py`, delegação de `authenticate_admin` para `services/auth.py` e adição de `list_admin`, `get_admin` e `update_admin` em `ProfessorService` (`services/moedas.py`), eliminando acessos diretos ao ORM nos routers.

**Antes (`master:backend/app/routers/api.py`, trechos representativos):**

```python
@router.post("/admin/auth/login", response_model=TokenResponse)
def admin_login(data: AdminLoginRequest, db: Db, request: Request):
    settings = get_settings()
    ip = _request_ip(request)
    enforce_auth_limits(
        db, "admin-login", [("ip", ip, 10), ("email", data.username, 5)],
        15 * 60,
    )
    username_ok = bool(settings.admin_ui_username) and __import__(
        "hmac"
    ).compare_digest(data.username, settings.admin_ui_username)
    password_ok = bool(settings.admin_ui_password_hash) and verify_password(
        data.senha, settings.admin_ui_password_hash
    )
    if not username_ok or not password_ok:
        raise HTTPException(
            401, "Usuário ou senha inválidos",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return TokenResponse(
        access_token=issue_admin_token(settings.admin_ui_username),
        id=0, nome=settings.admin_ui_username, tipo="ADMIN",
    )

@router.get(
    "/admin/professores/{entity_id}",
    response_model=AdminProfessorResponse,
)
def obter_professor_admin(
    entity_id: int, db: Db, _: str = Depends(require_admin)
):
    item = ProfessorService(db).get(entity_id)
    return AdminProfessorResponse(
        **item.model_dump(),
        conta_ativada=bool(db.get(Usuario, item.id).senha_hash),
    )
```

**Depois (`HEAD:backend/app/routers/deps.py`, `auth.py`, `professores.py` e `api.py`):**

```python
# backend/app/routers/deps.py
def require_cron_token(x_admin_token: str | None = Header(None)) -> None:
    expected = get_settings().admin_cron_token
    if (
        not expected
        or not x_admin_token
        or not hmac.compare_digest(expected, x_admin_token)
    ):
        raise HTTPException(404, "Operação indisponível")

# backend/app/routers/auth.py
@router.post("/admin/auth/login", response_model=TokenResponse)
def admin_login(data: AdminLoginRequest, db: Db, request: Request):
    ip = request_ip(request)
    enforce_auth_limits(
        db, "admin-login", [("ip", ip, 10), ("email", data.username, 5)],
        15 * 60,
    )
    admin_username = authenticate_admin(data.username, data.senha)
    return TokenResponse(
        access_token=issue_admin_token(admin_username),
        id=0, nome=admin_username, tipo="ADMIN",
    )

# backend/app/routers/professores.py
@router.get(
    "/admin/professores/{entity_id}", response_model=AdminProfessorResponse
)
def obter_professor_admin(
    entity_id: int, db: Db, _: str = Depends(require_admin)
):
    return ProfessorService(db).get_admin(entity_id)

# backend/app/routers/api.py
router = APIRouter()
router.include_router(auth_router)
router.include_router(cadastros_router)
router.include_router(professores_router)
router.include_router(moedas_router)
router.include_router(vantagens_router)
```

- **Justificativa técnica:** separar as rotas por contexto reduz a superfície de mudança por módulo, elimina código duplicado de autorização (`require_cron_token`), retira regras criptográficas e consultas `db.get` da camada HTTP e preserva exatamente as mesmas URLs, códigos de resposta e ordem de precedência das rotas no FastAPI.

---

### 6.2 Refatoração 2 (Commit `6baa532`) — Information Expert, Pure Fabrication e Low Coupling

- **Problema identificado:** as entidades em `models/entities.py` não encapsulavam a própria mutação de estado; `AlunoService`, `EmpresaService` e `InstituicaoService` em `services/crud.py` executavam queries e `add`/`delete` diretamente na `Session` (pendência documentada pelos autores em `docs/consistencia-uml.md:53`); o router `cadastros.py` ainda fazia busca textual em memória para o perfil próprio; e `services/auth.py` manipulava a tabela `ativacoes_conta` por SQL bruto (`text(...)`).
- **Padrões GRASP aplicados:**
  - **Information Expert:** criação dos métodos `Usuario.atualizar_dados_basicos`, `Endereco.atualizar`, `Aluno.atualizar_dados`, `EmpresaParceira.atualizar_dados` e `Professor.atualizar_dados`, atribuindo às próprias entidades a responsabilidade pela normalização (`strip`/`lower`) e atualização dos seus campos.
  - **Pure Fabrication & Low Coupling:** ampliação de `UsuarioRepository` (`cpf_aluno_exists`, `cnpj_empresa_exists`, `list_instituicoes`, `add`, `delete`, `get_aluno_filtrado`, `get_empresa_filtrada`) e criação de `AtivacaoContaRepository` (`repositories/ativacao.py`), isolando SQLAlchemy Core/ORM e normalização de datas/erros de schema fora dos serviços de negócio.

**Antes (`master:backend/app/services/crud.py` e `master:backend/app/services/auth.py`):**

```python
# master:backend/app/services/crud.py
    def update(self, entity_id: int, data: AlunoUpdate) -> AlunoResponse:
        user = self.repo.get_aluno(entity_id)
        if not user:
            raise NotFoundError("Aluno não encontrado")
        if not self.repo.instituicao(data.instituicao_id):
            raise NotFoundError("Instituição de ensino não encontrada")
        if self.repo.email_exists(str(data.email), entity_id):
            raise ConflictError("E-mail já cadastrado")
        user.nome, user.email = data.nome.strip(), str(data.email).lower()
        user.aluno.rg = data.rg.strip()
        user.aluno.curso = data.curso.strip()
        user.aluno.instituicao_id = data.instituicao_id
        for key, value in data.endereco.model_dump().items():
            setattr(user.endereco, key, value)
        self._commit()
        return self.get(entity_id)

# master:backend/app/services/auth.py
        db.execute(
            text("DELETE FROM ativacoes_conta WHERE usuario_id=:uid"),
            {"uid": user.id},
        )
        db.execute(
            text(
                "INSERT INTO ativacoes_conta "
                "(usuario_id, token_hash, expira_em) "
                "VALUES (:uid,:token,:exp)"
            ),
            {
                "uid": user.id,
                "token": token_hash,
                "exp": now + timedelta(minutes=15),
            },
        )
        db.commit()
```

**Depois (`HEAD:backend/app/models/entities.py`, `services/crud.py` e `services/auth.py`):**

```python
# HEAD:backend/app/models/entities.py
    def atualizar_dados_basicos(self, *, nome: str, email: str) -> None:
        self.nome = nome.strip()
        self.email = email.lower()

# HEAD:backend/app/services/crud.py
    def update(self, entity_id: int, data: AlunoUpdate) -> AlunoResponse:
        user = self.repo.get_aluno(entity_id)
        if not user:
            raise NotFoundError("Aluno não encontrado")
        if not self.repo.instituicao(data.instituicao_id):
            raise NotFoundError("Instituição de ensino não encontrada")
        if self.repo.email_exists(str(data.email), entity_id):
            raise ConflictError("E-mail já cadastrado")
        user.atualizar_dados_basicos(nome=data.nome, email=str(data.email))
        user.aluno.atualizar_dados(
            rg=data.rg,
            curso=data.curso,
            instituicao_id=data.instituicao_id,
        )
        user.endereco.atualizar(**data.endereco.model_dump())
        _commit_or_conflict(self.db)
        return self.get(entity_id)

# HEAD:backend/app/services/auth.py
    ativacoes = AtivacaoContaRepository(db)
    ativacoes.replace_token(
        user.id, token_hash, now + timedelta(minutes=15)
    )
```

- **Justificativa técnica:** a camada de serviços passa a coordenar casos de uso e delimitar transações sem acoplar-se a detalhes de SQL bruto, filtros manuais em Python ou mutação direta de atributos internos de múltiplas entidades, resolvendo inclusive a aderência parcial ao padrão Repository apontada pela equipe em `docs/consistencia-uml.md`.

---

### 6.3 Refatoração 3 (Commit `11941db`) — Pure Fabrication, Protected Variations e High Cohesion

- **Problema identificado:** `ResgateService.create` (`services/vantagens.py`) possuía 92 linhas, dependia diretamente de `fastapi.BackgroundTasks`, gerava códigos de cupom inline e duplicava integralmente o bloco de validação de `idempotency_key`. Paralelamente, `MoedasService.transferir` enviava e-mail sincronamente (inconsistente com o resgate), `MoedasService.extrato_aluno` instanciava `VantagemRepository(self.db)` no corpo do método e ordenava tuplas posicionais cruas, e `email_service.py` lia variáveis SMTP de ambiente de forma dispersa.
- **Padrões GRASP aplicados:**
  - **Protected Variations & Pure Fabrication:** criação do protocolo `NotificadorTransacoes` e do adaptador `NotificadorEmailSMTP` (`services/notificacoes.py`), além de `SmtpConfig` (`services/email_service.py`). Os serviços de domínio passam a depender de uma abstração estável, enquanto os routers `moedas.py` e `vantagens.py` injetam `NotificadorEmailSMTP(despachante=background_tasks.add_task)` — tornando também o envio de e-mail da transferência não bloqueante.
  - **High Cohesion & Pure Fabrication:** extração de `MontadorExtratoAluno` (`services/extrato.py`), de `GeradorCodigoCupom` e de `_resolver_resgate_existente` (`services/vantagens.py`).

**Antes (`master:backend/app/services/vantagens.py` e `master:backend/app/services/moedas.py`):**

```python
# master:backend/app/services/vantagens.py
        if background_tasks is None:
            notificar_resgate(**notificacao)
        else:
            background_tasks.add_task(notificar_resgate, **notificacao)

# master:backend/app/services/moedas.py
        movimentos_ordenaveis = [
            (
                item.criado_em,
                0,
                item.id,
                MovimentoAlunoResponse(
                    tipo="RECEBIMENTO",
                    data=item.criado_em,
                    quantidade=item.quantidade,
                    descricao=item.justificativa,
                    professor_nome=item.professor.usuario.nome,
                ),
            )
            for item in items
        ]
        resgates = VantagemRepository(self.db).list_resgates_aluno(aluno_id)
        ...
        movimentos_ordenaveis.sort(
            key=lambda entry: (entry[0], entry[1], entry[2]),
            reverse=True,
        )
```

**Depois (`HEAD:backend/app/services/notificacoes.py`, `extrato.py`, `vantagens.py` e `moedas.py`):**

```python
# HEAD:backend/app/services/notificacoes.py
class NotificadorTransacoes(Protocol):
    def notificar_transferencia(
        self,
        *,
        email_aluno: str,
        nome_aluno: str,
        nome_professor: str,
        quantidade: Decimal,
        justificativa: str,
    ) -> None: ...

    def notificar_resgate(
        self,
        *,
        email_aluno: str,
        nome_aluno: str,
        email_empresa: str,
        nome_empresa: str,
        nome_vantagem: str,
        codigo_cupom: str,
        custo: Decimal,
    ) -> None: ...

# HEAD:backend/app/services/vantagens.py
    def create(self, data: ResgateCreate) -> ResgateResponse:
        existente = self._resolver_resgate_existente(data)
        if existente is not None:
            return existente
        ...
        codigo = self.gerador_codigo.gerar()
        ...
        self.notificador.notificar_resgate(
            email_aluno=persisted.aluno.usuario.email,
            nome_aluno=persisted.aluno.usuario.nome,
            email_empresa=persisted.empresa.usuario.email,
            nome_empresa=persisted.empresa.usuario.nome,
            nome_vantagem=persisted.vantagem.nome,
            codigo_cupom=persisted.codigo_cupom,
            custo=Decimal(persisted.custo),
        )
        return resposta

# HEAD:backend/app/services/moedas.py
    def extrato_aluno(self, aluno_id: int) -> ExtratoAlunoResponse:
        aluno = self.repo.get_aluno_user(aluno_id)
        if not aluno:
            raise NotFoundError("Aluno não encontrado")
        transferencias = self.repo.list_transferencias_aluno(aluno_id)
        resgates = self.vantagens.list_resgates_aluno(aluno_id)
        return self.montador_extrato.montar(
            aluno_id=aluno_id,
            saldo=aluno.aluno.saldo,
            transferencias=transferencias,
            resgates=resgates,
        )
```

- **Justificativa técnica:** o domínio deixa de conhecer detalhes de `FastAPI` ou `smtplib`, passa a permitir injeção de dublês de teste para notificações e geração de cupom, unifica o comportamento assíncrono pós-commit entre transferência e resgate e elimina ordenação baseada em índices mágicos de tupla.

---

### 6.4 Validação e Regressão

Após os três commits na branch `refactor/grasp-lab04s03`, foram executadas as seguintes checagens no repositório do PR:

1. **Suíte automatizada completa do back-end:** execução de `python -m pytest -q` em contêiner `docker.io/library/python:3.13-slim` (alinhado à versão Python do projeto), com resultado **`43 passed`** e zero falhas ou modificações nos arquivos de teste.
2. **Integridade das rotas HTTP:** inspeção por AST confirmando **43/43 rotas** preservadas com exatamente os mesmos caminhos, métodos HTTP, códigos de status e ordem de registro de `master`.
3. **Escopo e limpeza do diff:** `git diff --stat master` confirma alterações estritamente em `backend/app/*.py` (18 arquivos), `git diff --check` limpo e compilação sintática (`py_compile`) sem erros.

---

## 7. Considerações Finais e Recomendações Priorizadas

O projeto **Conquista** demonstra excelente maturidade técnica em segurança aplicada e confiabilidade transacional — com destaque para Argon2id, rate limit persistido em banco com chaves HMAC, proteção anti-enumeração e anti-SSRF, atomicidade no débito de saldo, idempotência no resgate e 62 testes automatizados distribuídos entre back-end e front-end. As fragilidades encontradas concentram-se na organização documental do repositório Git, no desalinhamento de alguns requisitos/diagramas em relação ao código evoluído na Release 2 e em acoplamentos arquiteturais no back-end (os quais foram diretamente endereçados no [PR #1](https://github.com/gusLeonardi/moeda-estudantil/pull/1)).

### Plano de recomendações priorizadas

| Prioridade | Ação Recomendada | Justificativa |
| :---: | :--- | :--- |
| **Alta** | Validar na transferência (`MoedasService.transferir`) se `professor.instituicao_id == aluno.instituicao_id` | Corrige violação direta da regra de negócio US08. |
| **Alta** | Tornar `imagem_url` opcional preservando o valor atual em `VantagemUpdate` (ou exigir novo envio válido) | Impede perda silenciosa da foto obrigatória ao editar vantagens. |
| **Alta** | Reorganizar `docs/` e `docs/modelagem/`, corrigindo os 12 arquivos trocados/corrompidos e resolvendo `docs/fluxo-moedas.md` | Restaura confiabilidade da documentação e elimina conflito de merge commitado. |
| **Média** | Revisar o PR `#1` e mesclar as refatorações GRASP | Reduz acoplamento e melhora testabilidade e coesão do back-end sem quebra de contrato. |
| **Média** | Atualizar os diagramas UML/ER (`lab04-diagrama-implantacao.puml`, `lab04-visao-geral-interacao.puml`, `lab04-seq-*.puml` e `docs/modelo-er.md`) | Alinha a modelagem ao estado real da produção no Render, às 11 tabelas e aos fluxos assíncronos atuais. |
| **Média** | Incluir ao menos um professor de demonstração no `seed.py` (ou script de bootstrap documentado) e comandos Linux/macOS no `README.md` | Reduz drasticamente o atrito para avaliadores e novos desenvolvedores subirem o projeto. |
| **Baixa** | Adicionar `docker-compose.yml`, lockfile Python, `.DS_Store` no `.gitignore` e completar `render.yaml` com o Static Site | Padroniza o ambiente local e completa a infraestrutura como código. |
