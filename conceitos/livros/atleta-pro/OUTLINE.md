# Backend Local-First na Raça, com SDD e IA: Construindo o Motor do App Atleta Pro

**Subtítulo:** Da fundação de um Workspace reutilizável ao processamento geoespacial com Node.js 22, Fastify 5, Drizzle ORM, SQLite e Engenharia de Prompt — um guia prático para arquitetar qualquer backend do zero.

**Stack Oficial do Livro:**
- **Runtime & Linguagem:** Node.js (ESM), TypeScript `7.0.2`, `tsx` `4.23.15`, `tsup` `9.0.0`
- **HTTP & Validação:** Fastify `5.12.8`, Zod `4.6.7`
- **Banco & ORM:** Drizzle ORM `0.45.4`, `drizzle-kit` `0.31.11`, `@libsql/client` `0.18.0` (SQLite/LibSQL)
- **Qualidade & Testes:** Biome `2.6.9`, Vitest `5.1.2`
- **Utilitários:** `dayjs` `1.11.23`, `bcryptjs` `3.0.3`, `dotenv` `18.0.10`

---

## Prefácio — Por que este livro existe?

Hoje qualquer pessoa consegue pedir para uma Inteligência Artificial gerar uma API em segundos. O problema aparece cinco minutos depois: quando a requisição falha silenciosamente, o banco trava por concorrência, o cálculo de GPS explode em memória ou o código gerado vira um castelo de cartas que ninguém sabe manter.

Este livro existe para resolver essa dor com uma abordagem em **dois trilhos complementares**:
1. **Projeto 1 — Na Unha ("Na Raça"):** Vamos construir, linha por linha e sem atalhos mágicos, o **Backend Local-First do App Atleta Pro** (baseado em `requisitos_funcionais_clone_nrc_futebol_pro.md`). Você vai entender Fastify, Drizzle, SQLite, máquina de estados de fila, SOLID, Kalman, Homografia 2D e Douglas-Peucker na prática.
2. **Projeto 2 — Com IA, SDD e `AGENTS.md`:** Em paralelo, vamos construir um **Módulo/API Complementar (Gestor de Peladas e Desafios Semanais)** aplicando **Spec-Driven Development (SDD)** e **Prompt Engineering**, auditando criticamente o código gerado pela IA com o olhar de quem sabe construir na mão.

> *"Antes de comandar um estaleiro com centenas de carpinteiros (ou agentes de IA), você precisa saber bater cada prego do casco com as próprias mãos."*

---

## Mapa de Progressão Pedagógica (Bloom's Taxonomy)

| Capítulos | Foco | Nível de Bloom | Metáfora One Piece |
| :--- | :--- | :--- | :--- |
| **Cap. 1 – 2** | Workspace Reutilizável, SDD, `AGENTS.md` e Prompt Engineering | Lembrar → Compreender | Estaleiro de Water 7 & Plantas do Navio |
| **Cap. 3 – 5** | Local-First, Fila, Drizzle/SQLite, Fastify, Zod e SOLID | Aplicar | Going Merry, Log Pose & Galley-La |
| **Cap. 6 – 8** | Futebol Pro, Filtragem GPS, Métricas Z1–Z5 e Homografia 2D | Analisar → Avaliar | Enies Lobby (Buster Call) & Haki da Observação |
| **Cap. 9 – 10** | Douglas-Peucker, IA Fake, Dashboard, Vitest e Projeto 2 com IA | Criar | Novo Mundo & Mestre Carpinteiro |

---

## Especificação dos Capítulos

### Capítulo 1 — O Estaleiro Universal: Criando um Workspace Backend Reutilizável
- **Dor real & Metáfora One Piece:** Começar todo projeto copiando pastas aleatórias e brigando com ESLint/TSConfig é como zarpar com um barco remendado de madeira podre no East Blue. Vamos construir um **Estaleiro Padrão (Template de Workspace)** que economiza horas em qualquer backend futuro.
- **Objetivo de aprendizado:** Configurar do zero um workspace Node.js ESM + TypeScript `7.0.2` + Biome `2.6.9` + Vitest `5.1.2` + Drizzle `0.45.4` + Fastify `5.12.8`, estruturado em camadas e pronto para virar template.
- **Pré-requisitos:** Noções básicas de JavaScript/TypeScript e terminal.
- **Tópicos:**
  - Anatomia de um workspace profissional (`src/http`, `src/use-cases`, `src/repositories`, `src/db`, `src/errors`, `src/lib`, `conceitos/`, `diario/`).
  - `package.json` ESM (`"type": "module"`), scripts de produtividade (`dev`, `build`, `test`, `test:coverage`).
  - `tsconfig.json` estrito, `biome.json` (lint + format em milissegundos) e `vitest.config.ts` com `vite-tsconfig-paths`.
  - `.env` + validação de variáveis de ambiente com Zod (`env/index.ts`) — falhar rápido na partida.
  - Como transformar o workspace em template reutilizável para futuros projetos.
- **Projeto prático:** **Estaleiro Base (`backend-template`)** — repositório mínimo que sobe um `/health` no Fastify `5.12.8`, passa no `biome check` e executa 1º teste no Vitest `5.1.2`.
- **Exercícios:**
  1. Adicionar uma nova variável obrigatória no schema `env` e observar o erro explícito ao iniciar sem ela.
  2. Configurar um path alias `@/*` no `tsconfig.json` e validar no Vitest.
  3. Criar um script de inicialização que valida Biome + TypeScript + Vitest em um único comando.
- **Armadilhas comuns:** Esquecer `"type": "module"` com imports ESM; não validar `.env` na inicialização; misturar código de rota com lógica de negócio já no `server.ts`.
- **Quadro de Transcrição para o Caderno (ASCII):** Incluído ao final do capítulo.
- **Resumo (TL;DR):** 5 bullets consolidando o estaleiro reutilizável.

---

### Capítulo 2 — Descoberta, Entrevista de PRD, SDD e `AGENTS.md`
- **Dor real & Metáfora One Piece:** Pedir "crie um backend completo" ou escrever uma `SPEC` rasa de 4 linhas sem levantar contexto, métricas, RNFs e riscos é navegar sem cartas náuticas na Grand Line. Aqui ensinamos a **Entrevista Estruturada de PRD em 12 Etapas** (com Saída Dual Markdown + JSON), **SDD**, **`AGENTS.md` (Contract-First)** e o **Projeto 2 completo (Desafios de Pelada)**.
- **Objetivo de aprendizado:** Conduzir entrevista de PRD em 12 etapas com checagens de consistência e defaults inteligentes, produzir PRD Dual (Markdown + JSON) e implementar + auditar uma fatia vertical completa (`FR-002`) seguindo `AGENTS.md`.
- **Pré-requisitos:** Capítulo 1 concluído.
- **Tópicos:**
  - Entrevista de PRD em 12 etapas (1 pergunta por vez, resumo de confirmação, marcação de `[HIPÓTESE]`, Defaults Inteligentes).
  - RFs com fluxo principal, fluxos alternativos/exceções, erros previstos e prioridade; RNFs mensuráveis; Trade-offs; Dependências; Riscos com múltiplas mitigações e contingência.
  - Checagens de consistência e Saída Dual (Markdown + JSON Schema estrito).
  - **`AGENTS.md` (Contract-First)** + **Projeto 2 Completo (API de Desafios de Pelada)** com auditoria humana e `vi.useFakeTimers()`.
- **Quadro de Transcrição para o Caderno (ASCII):** Incluído ao final do capítulo.

### Capítulo 2B — Prompt Engineering Avançado, Structured Outputs e Evals
- **Dor real & Metáfora One Piece:** Prompt sem técnica nem avaliação (Eval) é loteria em produção: quebra JSON, alucina arquitetura e regride a cada edição manual. Técnicas de raciocínio são o combate; Evals são o Haki da Observação.
- **Objetivo de aprendizado:** Dominar Zero-shot, Few-shot, Chain of Thought (CoT), ReAct e Tree of Thought (ToT), blindar System Prompts com Structured Outputs e rodar o ciclo **Pull → Refactor → Eval → Push** com Zod + Vitest.
- **Pré-requisitos:** Capítulo 2 concluído.
- **Tópicos:**
  - Quando usar Zero-shot, Few-shot, CoT, ReAct e ToT no backend.
  - Anatomia de System Prompts blindados (Persona, Estado Interno Oculto, Restrições Negativas e JSON Schema).
  - Prompt Evals com métricas objetivas (*Schema Compliance*, *Correctness*, *Zero Hallucination*, *Constraint Adherence*) e suíte automatizada em Vitest.
- **Quadro de Transcrição para o Caderno (ASCII):** Incluído ao final do capítulo.

---

### Capítulo 3 — Arquitetura Local-First, Rede Wi-Fi e Máquina de Estados da Fila
- **Dor real & Metáfora One Piece:** No mar (quadra ou rua), não há sinal confiável. O Going Merry precisa guardar mantimentos offline e só descarregar quando atracar no porto (PC na rede Wi-Fi).
- **Objetivo de aprendizado:** Projetar a separação de responsabilidades (App vs. Node.js vs. Internet), expor o servidor na rede local com QR Code e implementar a máquina de estados da fila de sincronização com idempotência.
- **Pré-requisitos:** Capítulos 1 e 2.
- **Tópicos:**
  - Local-First / Offline-First: por que o backend nunca pode bloquear o usuário em campo.
  - Descoberta na rede local Wi-Fi: `host: '0.0.0.0'`, detecção de IP local via `node:os` e impressão de QR Code no terminal (`http://<ip-local>:<porta>`).
  - Máquina de Estados da Fila: `LOCAL_OFFLINE` → `PENDENTE_SYNC` → `AGUARDANDO_PROCESSAMENTO` → `CONCLUIDO` / `ERRO_TENTAR_NOVAMENTE`.
  - Idempotência com `client_activity_id` (UUID): evitando duplicação quando o Wi-Fi cai no meio do `POST /sync`.
- **Projeto prático:** **Endpoint `/sync/activities` + Máquina de Estados** com garantia de idempotência e QR Code de conexão local no boot do servidor.
- **Exercícios:**
  1. Implementar o detector de IPv4 da interface Wi-Fi em `node:os`.
  2. Simular duas requisições idênticas com o mesmo `client_activity_id` e garantir que apenas 1 registro seja criado.
  3. Modelar a transição de `ERRO_TENTAR_NOVAMENTE` de volta para `AGUARDANDO_PROCESSAMENTO`.
- **Armadilhas comuns:** Subir o Fastify em `127.0.0.1` (impedindo o celular de conectar pela rede); não usar chave idempotente na sincronização.
- **Quadro de Transcrição para o Caderno (ASCII):** Incluído ao final do capítulo.
- **Resumo (TL;DR):** 5 bullets.

---

### Capítulo 4 — Modelagem Relacional com Drizzle ORM + SQLite e Perfil do Atleta (`RF01`–`RF03`)
- **Dor real & Metáfora One Piece:** Na Guerra dos Maiorais (Marineford), perder dados ou gravar pesos e calorias inconsistentes destrói a confiança no sistema.
- **Objetivo de aprendizado:** Modelar schemas relacionais modulares com Drizzle ORM `0.45.4` + `@libsql/client` `0.18.0`, rodar migrations com `drizzle-kit` e implementar os casos de uso de perfil físico, IMC, gasto calórico (MET) e evolução de peso.
- **Pré-requisitos:** Capítulo 3.
- **Tópicos:**
  - Configuração de `drizzle.config.ts` e conexão SQLite local (`file:./app.db`).
  - Schemas modulares: `athletes`, `weight_logs`, `sync_queue`, `activities`.
  - Regras de domínio puro (`RF01`–`RF03`): cálculo de IMC e fórmula $\text{Calorias} = \text{MET} \times \text{Peso (kg)} \times \text{Duração (h)}$.
  - Histórico de evolução de peso cruzado com volume de treinos.
- **Projeto prático:** **Módulo `athletes` completo** (schemas Drizzle, migrations, endpoints `POST /athletes`, `POST /athletes/weight`, `GET /athletes/:id/summary`).
- **Exercícios:**
  1. Criar uma função pura para cálculo de IMC com classificação e testes unitários.
  2. Implementar o cálculo de calorias por MET para corrida, caminhada, futebol e calistenia.
  3. Consultar a variação de peso dos últimos 30 dias usando `dayjs` e Drizzle.
- **Armadilhas comuns:** Armazenar peso em string ou float sem padronizar unidade; misturar regras de cálculo de MET dentro da rota HTTP.
- **Quadro de Transcrição para o Caderno (ASCII):** Incluído ao final do capítulo.
- **Resumo (TL;DR):** 5 bullets.

---

### Capítulo 5 — Fastify, Zod e Arquitetura em Camadas (SOLID) para Corrida, Caminhada e Calistenia (`RF09`–`RF15`)
- **Dor real & Metáfora One Piece:** Em Water 7, a Galley-La não mistura o carpinteiro do casco com o navegador. Se o Controller acessa o banco diretamente, o navio racha na primeira mudança de requisito.
- **Objetivo de aprendizado:** Aplicar Inversão de Dependência (DIP) e Responsabilidade Única (SRP) com Repositories (interface + `InMemory` + `Drizzle`), Use Cases e Controllers Fastify + Zod `4.6.7` para `run`, `walk` (com marcadores manuais) e `workout` (calistenia).
- **Pré-requisitos:** Capítulo 4.
- **Tópicos:**
  - Contratos de entrada com Zod `4.6.7`: discriminando `mode: 'run' | 'walk' | 'workout' | 'football'`.
  - Ingestão de pontos GPS de corrida/caminhada, splits por km e marcadores manuais (`RF09`–`RF11`).
  - Persistência de sessões de calistenia: foco, nível (*Iniciante → Intermediário → Atleta*), checklist de séries e percepção de esforço (`Fácil / Médio / Difícil`, `RF13`–`RF15`).
  - Padrão Repository com `InMemoryActivitiesRepository` (para testes rápidos) e `DrizzleActivitiesRepository`.
- **Projeto prático:** **Pipeline de Ingestão de Treinos (`run`, `walk`, `workout`)** com SOLID completo e testes unitários em memória.
- **Exercícios:**
  1. Validar com Zod que `walk` aceita marcadores manuais opcionais com coordenadas e nota curta.
  2. Implementar o `InMemoryActivitiesRepository` e testar o `CreateActivityUseCase` sem tocar no SQLite.
  3. Adicionar filtro por `mode` na listagem paginada de atividades.
- **Armadilhas comuns:** Acoplar o Use Case diretamente ao `db` do Drizzle; esquecer validação de tipos em arrays grandes de coordenadas.
- **Quadro de Transcrição para o Caderno (ASCII):** Incluído ao final do capítulo.
- **Resumo (TL;DR):** 5 bullets.

---

### Capítulo 6 — Modo Futebol Pro na API (`RF04`–`RF08`)
- **Dor real & Metáfora One Piece:** Cada campo de pelada tem um tamanho e orientação diferente — é preciso calibrar o Log Pose para os 4 cantos da arena antes de medir quem correu mais.
- **Objetivo de aprendizado:** Modelar espaços esportivos (`futsal`, `society`, `field`), templates de 4 cantos com detecção automática de proximidade (`~100m`), ingestão de GPS de alta frequência + acelerômetro e controle de períodos da partida.
- **Pré-requisitos:** Capítulo 5.
- **Tópicos:**
  - Tipos de espaço (`RF04`) e faixas de velocidade/dimensões de referência.
  - Armazenamento de templates de 4 cantos (`lat`, `lng` ordenados) no SQLite (`RF05`).
  - Cálculo da **Fórmula de Haversine** em TypeScript puro para sugerir reuso de campo a `< 100m` (`RF06`).
  - Contrato de ingestão de pacotes de alta frequência (GPS `~1s` + acelerômetro `x, y, z`) e marcação de períodos (`1º tempo`, `intervalo`, `2º tempo`, `RF07`–`RF08`).
- **Projeto prático:** **Módulo `pitches` (Campos/Quadras) + Ingestão de Partida de Futebol** com endpoint de busca por proximidade (`GET /pitches/nearby?lat=...&lng=...`).
- **Exercícios:**
  1. Implementar a função `calculateHaversineDistanceMeters` e testá-la com coordenadas reais conhecidas.
  2. Validar que um template de campo sempre possui exatamente 4 coordenadas válidas.
  3. Estruturar o endpoint de períodos para separar timestamps do 1º e 2º tempo.
- **Armadilhas comuns:** Misturar ordem de `(latitude, longitude)` vs. `(x, y)`; não indexar/filtrar corretamente campos próximos.
- **Quadro de Transcrição para o Caderno (ASCII):** Incluído ao final do capítulo.
- **Resumo (TL;DR):** 5 bullets.

---

### Capítulo 7 — O Buster Call dos Dados Sujos: Erros Globais e Filtragem de GPS
- **Dor real & Metáfora One Piece:** Em Enies Lobby, o navio sofre bombardeio constante. No backend esportivo, o bombardeio vem de GPS com `accuracy: 45m`, saltos impossíveis de teleporte e payloads corrompidos.
- **Objetivo de aprendizado:** Implementar tratamento centralizado de erros no Fastify (`AppError` + `setErrorHandler`), descartar ruído grosseiro (`accuracy > 15m`) e aplicar suavização de série temporal (Média Móvel e Filtro de Kalman 1D/2D).
- **Pré-requisitos:** Capítulo 6.
- **Tópicos:**
  - Hierarquia de `AppError` (erros de domínio vs. erros de validação Zod vs. falhas inesperadas).
  - Pipeline de sanitização de GPS: descarte de `accuracy > 15m` e filtro de velocidade fisicamente impossível (ex.: > 40 km/h em quadra).
  - Suavização com **Média Móvel Ponderada** vs. **Filtro de Kalman** em TypeScript puro (sem caixa-preta).
- **Projeto prático:** **Sanitizador e Filtro de Kalman de GPS** integrado ao pipeline de processamento assíncrono do backend.
- **Exercícios:**
  1. Criar um `ZodError` formatado no `setErrorHandler` do Fastify retornando HTTP `400` estruturado.
  2. Escrever um teste com série de GPS contendo 3 picos de ruído (`accuracy > 15m` e salto de 200m em 1s) e verificar a limpeza.
  3. Comparar a distância total bruta vs. distância após filtro de Kalman.
- **Armadilhas comuns:** `catch` vazio engolindo erros; aplicar média móvel que "corta" curvas em sprints de mudança de direção sem calibrar a janela.
- **Quadro de Transcrição para o Caderno (ASCII):** Incluído ao final do capítulo.
- **Resumo (TL;DR):** 5 bullets.

---

### Capítulo 8 — Motor de Métricas Esportivas e Homografia 2D (Mapa de Calor)
- **Dor real & Metáfora One Piece:** Com o Haki da Observação, enxergamos cada movimento do jogador no campo. Vamos transformar latitude/longitude bruta em zonas de velocidade, sprints, fadiga e um mapa de calor 2D perfeito sobre os 4 cantos.
- **Objetivo de aprendizado:** Calcular zonas de velocidade (`Z1–Z5`), sprints (com fusão de acelerômetro + velocidade), `m/min`, queda de rendimento (fadiga) e **projeção por Homografia 2D** para coordenadas normalizadas `[0..1, 0..1]` da quadra/campo.
- **Pré-requisitos:** Capítulo 7.
- **Tópicos:**
  - Cálculo de velocidade instantânea, `m/min`, zonas `Z1–Z5` e detecção de sprints (limiar de velocidade + duração mínima).
  - Análise de fadiga: comparação primeiros 15 min vs. últimos 15 min e 1º tempo vs. 2º tempo.
  - Matemática prática da **Homografia 2D** (matriz $3 \times 3$ resolvendo 4 pontos de GPS → retângulo 2D da quadra) implementada em TypeScript puro.
  - Geração da grade de **Mapa de Calor** e **Posição Média** do atleta.
- **Projeto prático:** **FootballAnalyticsService** — dado um array de pontos GPS + 4 cantos, retorna JSON com sprints, zonas Z1–Z5, fadiga, posição média e matriz de calor.
- **Exercícios:**
  1. Testar a matriz de homografia mapeando os 4 cantos exatos para `(0,0)`, `(1,0)`, `(1,1)` e `(0,1)`.
  2. Simular uma queda de 20% na distância entre o 1º e o 2º tempo e verificar o indicador de fadiga.
  3. Ajustar o tamanho da grade do mapa de calor (ex.: `20x12`) e contar frequência por célula.
- **Armadilhas comuns:** Inverter eixo latitude/longitude na matriz de homografia; contar ruído de 1 segundo como sprint.
- **Quadro de Transcrição para o Caderno (ASCII):** Incluído ao final do capítulo.
- **Resumo (TL;DR):** 5 bullets.

---

### Capítulo 9 — Rotas Leves, Ruas Exploradas, "IA Fake" (`RF16`–`RF18`) e Exportação
- **Dor real & Metáfora One Piece:** No Novo Mundo, mapas pesados travam o navegador e dados sem diagnóstico não guiam o próximo treino. Vamos simplificar rotas, gerar relatórios semanais inteligentes e exportar formatos abertos.
- **Objetivo de aprendizado:** Implementar simplificação de polilinhas com **Douglas-Peucker**, sobreposição de rotas ("Ruas exploradas"), motor de regras da **"IA Fake"** para o Relatório Semanal (`RF18`), exportação `.gpx`/`.json` e clientes HTTP para recursos online opcionais.
- **Pré-requisitos:** Capítulo 8.
- **Tópicos:**
  - Algoritmo de **Douglas-Peucker** em TypeScript (reduzindo milhares de pontos de corrida/caminhada sem perder o formato da rua).
  - Agregação de "Ruas exploradas" para o mapa acumulado da cidade.
  - **IA Fake (Motor de Regras Determinístico):** cruzando volume semanal, calorias, evolução de peso e equilíbrio cardio/futebol/calistenia (`RF18`), além dos templates de feedback (`RF16`–`RF17`).
  - Exportação `.gpx` (XML padrão) e `.json` com streaming/download no Fastify.
  - Integrações online opcionais no backend: cache de tiles OSM, geocodificação reversa e histórico de clima (com fallback gracioso se estiver sem internet).
- **Projeto prático:** **Relatório Semanal + Exportador `.gpx`/`.json` + Simplificador Douglas-Peucker** com fallback offline.
- **Exercícios:**
  1. Comprimir uma rota de 500 pontos com Douglas-Peucker e medir a taxa de redução.
  2. Gerar um arquivo `.gpx` válido a partir de uma corrida salva no SQLite.
  3. Escrever 3 regras novas no motor de "IA Fake" (ex.: alerta de sobrecarga quando houver 3 jogos intensos sem dia de mobilidade).
- **Armadilhas comuns:** Quebrar o backend inteiro quando uma API externa (geocodificação/clima) está offline; gerar XML `.gpx` sem escapar caracteres especiais.
- **Quadro de Transcrição para o Caderno (ASCII):** Incluído ao final do capítulo.
- **Resumo (TL;DR):** 5 bullets.

---

### Capítulo 10 — Contratos do Dashboard, Vitest Completo e o Guia para Criar Qualquer Backend
- **Dor real & Metáfora One Piece:** Chegamos a Laugh Tale como mestres carpinteiros: agora consolidamos os contratos para o Dashboard Web, blindamos tudo com testes e fechamos o **Projeto 2 (com IA + SDD)** comparando o desenvolvimento na raça vs. assistido por IA.
- **Objetivo de aprendizado:** Expor endpoints consolidados para o Dashboard Web Local, cobrir Use Cases e rotas com Vitest `5.1.2` (In-Memory, Fake Timers e integração) e dominar um framework universal para arquitetar qualquer backend do zero.
- **Pré-requisitos:** Capítulos 1 a 9.
- **Tópicos:**
  - Endpoints consolidados do Dashboard (`/dashboard/overview`, `/dashboard/heatmap/:id`, `/dashboard/explored-streets`).
  - Testes unitários com `vi.useFakeTimers()` (testando virada de semana da "IA Fake" e regras temporais) + testes de integração HTTP com `fastify.inject()`.
  - **Fechamento do Projeto 2 (Com IA + SDD):** Finalizando e auditando o **Módulo de Desafios de Pelada** gerado com IA usando tudo o que foi aprendido na raça nos Capítulos 1–9.
  - **Framework Universal (O Mapa de Qualquer Backend):** 7 passos para sair de qualquer ideia/requisito e construir um backend sólido, testável e escalável — com ou sem IA.
- **Projeto prático:** **Suíte de Testes Completa (Vitest) + Projeto 2 Auditado + Checklist de Arquitetura Universal**.
- **Exercícios:**
  1. Escrever um teste de integração com `fastify.inject()` cobrindo o fluxo completo: criar atleta → sincronizar partida → consultar dashboard.
  2. Usar `vi.useFakeTimers()` para testar o relatório semanal na mudança de mês.
  3. Usar o *Framework Universal* para esboçar a arquitetura de um novo backend à sua escolha (ex.: e-commerce, agenda médica ou IoT).
- **Armadilhas comuns:** Testar apenas o "caminho feliz"; depender de horário real do relógio em testes; confiar cegamente em código gerado por IA sem testes de contrato.
- **Quadro de Transcrição para o Caderno (ASCII):** Incluído ao final do capítulo.
- **Resumo (TL;DR):** 5 bullets.

---

## Apêndices

- **Apêndice A — Setup Completo & Rede Local:** Instalação do Node.js 22, configuração de IP estático / reserva DHCP no roteador e comandos de diagnóstico no Windows/Linux.
- **Apêndice B — Glossário Técnico:** Tradução direta entre conceitos de Engenharia Backend e as metáforas de One Piece usadas no livro.
- **Apêndice C — Kit SDD, `AGENTS.md` e Biblioteca de Prompts:** Templates prontos para copiar, adaptar e usar em qualquer novo projeto backend.
