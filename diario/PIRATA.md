# 🏴‍☠️ Ficha do Pirata: O Capitão da Grand Line

**Capitão / Aprendiz:** Felipe Neneu  
**Mentor:** Silvers Rayleigh  
**Mar Atual:** Grand Line — Em **Water 7** (Estaleiro da Galley-La)  
**Navio Atual:** Going Merry com Casco Reforçado, Canhões E2E e Cozinha do Baratie  
**Recompensa Atual (Bounty):** ฿ 275.000.000 Berries _(O Mestre Construtor de Water 7)_

---

## 📊 Atributos de Haki (Status de Engenharia)

```
[▓▓▓▓▓▓▓░░░] Haki da Observação (Kenbunshoku) - Nv. 7 [LEVEL UP!]
  ↳ Domínio pleno de testes automatizados E2E, Vitest, Supertest, simulação de requisições e antecipação de bugs.

[▓▓▓▓▓▓▓▓░░] Haki do Armamento (Busoshoku) - Nv. 8 [LEVEL UP!]
  ↳ Desacoplamento arquitetural (app vs server), isolamento de ambientes com .env.test e automação de migrations com rollback/latest.

[▓▓▓░░░░░░░] Haki do Conquistador (Haoshoku) - Nv. 3 [LEVEL UP!]
  ↳ Capacidade de diagnosticar bugs sutis de auto-import, sobrecarga de tipos e condução de suítes de testes autônomas.
```

---

## 🏆 Árvore de Habilidades

### ⚓ Arco 1: East Blue (Fundamentos Nativos) — 100% CONCLUÍDO!

- [x] **Comunicação por Pombos-Correio (HTTP Nativo):** Servidor puro com `node:http`.
- [x] **Sinais Semânticos (Status Codes):** Diferenciação de `200`, `201`, `204`, `400` e `404`.
- [x] **Cargas na Memória:** Ciclo de vida da memória RAM vs Disco.
- [x] **O Rio de Dados (Streams & Chunks):** Readable, Writable e Transform streams com `.pipe()`.
- [x] **Alocação de Baixo Nível (Buffers):** Criação e conversão binária (`Buffer`).
- [x] **O Baú Físico (Persistência com `node:fs`):** Banco de dados baseado em arquivo.
- [x] **A Bússola das Rotas (Regex Routing):** Extração dinâmica de parâmetros na URL.
- [x] **Boss Fight do East Blue (O Baratie):** ⚔️ **DERROTADO COM SUCESSO!**

---

### 🧭 Arco 2: Alabasta (Fastify, TypeScript, REST & Cookies) — 100% CONCLUÍDO!

- [x] **A Chegada a Nanohana:** Setup de Fastify com TypeScript, TSX & ESLint.
- [x] **As Catacumbas Reais (Knex, SQLite & Migrations):** Banco de dados relacional e controle de versão de banco.
- [x] **O Log Pose do Esquema:** Validação estrita de contratos e schemas de ambiente com Zod.
- [x] **A Água no Deserto (Cookies & Contexto):** Identificação de usuários sem login via Cookies e `preHandler`.
- [x] **O Teste dos Guerreiros (Testes Automatizados):** Testes e2e com Vitest e Supertest contra a Baroque Works.
- [x] **A Conquista dos Céus (Preparação para Deploy):** Build de produção ESM com `tsup` (`--format esm`), isolamento da pasta `dist/` e execução nativa em Node.js (deploy remoto no Render dispensado pelo Capitão).
- [x] **Boss Fight de Alabasta (O Golpe de Estado do Crocodile):** ⚔️ **DERROTADO COM SUCESSO!**

---

### 🚢 Arco 3: Water 7 (SOLID, Arquitetura em Camadas & Desacoplamento) — EM ANDAMENTO

- [x] **A Fundação do Estaleiro:** Setup Fastify, versões exatas no NPM (`.npmrc`), Zod Env, Biome (`2.6.9`) com estilo Rocketseat e Path Aliases (`@/*`) no `tsconfig.json`.
- [x] **Ferramentaria Moderna & UUID:** Migração de ESLint/Prisma RC para Biome + Drizzle (`@libsql/client`) com schemas modulares e geração de UUID na aplicação.
- [x] **Modelagem Relacional (Drizzle):** Schemas `users`, `gyms` e `check_ins` com Foreign Keys (`.references`) e `relations()` tipadas.
- [x] **Caso de Uso & SOLID (DIP):** Separação `register-controller.ts` vs `RegisterService`, contrato puro `UsersRepository`, `DrizzleUsersRepository` e erro de domínio `UserAlreadyExistisError`.
- [x] **Handler de Erros Global:** `app.setErrorHandler` no Fastify com `z.treeifyError` (Zod v4), `throw err` nos controllers e observabilidade condicional por `NODE_ENV`.
- [x] **Testes Unitários & In-Memory Repository:** Suíte `RegisterService` no Vitest (`3/3`), `MemoryUsersRepository`, `@vitest/ui` e `@vitest/coverage-v8`.
- [x] **Autenticação, Factories & Perfil:** `AuthenticateService` (prevenção de User Enumeration), `make-*` Factories, `GetUserProfileService` (`ResourceNotFoundError`) e `8/8` testes unitários passando.
- [x] **Caso de Uso de Check-In & Diagnóstico de Runtime:** `CheckInService`, `CheckInsRepository` (`validated_at?` opcional), `MemoryCheckInsRepository`, resolução de `ReferenceError` por `import type` e `9/9` testes passando.
- [x] **Regras de Check-In, TDD & Fake Timers:** `GymsRepository`, cálculo de distância máxima (`0.1 km`), trava de 1 check-in por dia com `dayjs`, `vi.useFakeTimers()`/`vi.setSystemTime()` e `12/12` testes unitários passando.
- [x] **Casos de Uso Completos & `DrizzleCheckInsRepository`:** Services de academias, métricas, histórico e validação (`22/22` testes), tradução Prisma → Drizzle (`update` + `.returning()`, `$count`, `limit`/`offset`, `and`/`gte`/`lte`) e Sabatina de Paginação aprovada.
- [x] **JWT, Refresh Token, RBAC & Suíte E2E Completa:** Enum `role` (`'ADMIN' | 'MEMBER'`) no Drizzle SQLite, `FastifyJWT` augmentation, cookie `httpOnly` de `refreshToken`, `verifyUserRole` e `11/11` testes E2E passando com `vitest-environment-drizzle`.
- [x] **CI/CD com GitHub Actions:** Workflow `run-unit-tests.yml` com `npm ci` e alinhamento de paridade para Node 24 (`10/10` unit + `11/11` e2e verdes).
- [ ] **Boss Fight de Water 7:** ⚔️ *Desbloqueada — aguardando Sabatina Final!*

---

## 📜 Histórico de Conquistas e Batalhas

| Data           | Batalha / Conquista                                                      | Recompensa Ganha          | Registro     |
| :------------- | :----------------------------------------------------------------------- | :------------------------ | :----------- |
| **2026-11-21** | Vitória sobre Streams, Buffers e o erro `duplex: 'half'` no Node 24      | + ฿ 5.000.000 Berries     | East Blue    |
| **2026-11-22** | O Cofre do Navio: Persistência em disco (`node:fs`) e UUIDs nativos      | + ฿ 3.500.000 Berries     | East Blue    |
| **2026-11-22** | A Bússola das Rotas: Roteador Nativo com Regex e Query Params            | + ฿ 5.000.000 Berries     | East Blue    |
| **2026-11-22** | Vitória na Boss Fight 01: O Restaurante Baratie                          | + ฿ 30.000.000 Berries    | East Blue    |
| **2026-11-22** | A Fundação de Alabasta: Fastify, TypeScript, TSX & Domínio do ESLint     | + ฿ 5.000.000 Berries     | Alabasta     |
| **2026-11-22** | As Catacumbas Reais: Knex, SQLite, Migrations & Blindagem Zod            | + ฿ 10.000.000 Berries    | Alabasta     |
| **2026-11-23** | O Livro-Razão de Alabasta: Rotas REST, Zod Params & Tipagem Knex         | + ฿ 10.000.000 Berries    | Alabasta     |
| **2026-11-23** | A Marca no Braço: Cookies de Sessão, Hooks preHandler & Isolamento       | + ฿ 15.000.000 Berries    | Alabasta     |
| **2026-11-24** | **O Teste dos Guerreiros: 4/4 Testes E2E com Vitest, Supertest & Knex**  | **+ ฿ 15.000.000 Berries**| **Alabasta** |
| **2026-11-24** | **Preparação para Deploy: Build ESM com `tsup` & Diagnóstico CJS vs ESM** | **+ ฿ 10.000.000 Berries**| **Alabasta** |
| **2026-11-26** | **Vitória na Boss Fight 02: O Golpe de Estado do Crocodile (Alabasta)**  | **+ ฿ 40.000.000 Berries**| **Alabasta** |
| **2026-11-27** | **Desembarque em Water 7: Fundação do Estaleiro (`03-api-solid`)**       | **+ ฿ 5.000.000 Berries** | **Water 7**  |
| **2026-11-27** | **Modernização do Estaleiro: Biome no TS 7, Drizzle + SQLite & UUIDs**   | **+ ฿ 5.000.000 Berries** | **Water 7**  |
| **2026-11-27** | **Modelagem de Water 7: Schemas Modulares, FKs e `relations()`**         | **+ ฿ 5.000.000 Berries** | **Water 7**  |
| **2026-11-28** | **Implementando SOLID: Caso de Uso, Repository Pattern e DIP**           | **+ ฿ 10.000.000 Berries**| **Water 7**  |
| **2026-11-28** | **Handler de Erros Global: `setErrorHandler` Fastify & `z.treeifyError`** | **+ ฿ 5.000.000 Berries** | **Water 7**  |
| **2026-12-05** | **Testes Unitários de Caso de Uso: Vitest & `MemoryUsersRepository`**     | **+ ฿ 5.000.000 Berries** | **Water 7**  |
| **2026-12-06** | **Autenticação, Factories (`make-*`) & `GetUserProfileService` (8/8)**    | **+ ฿ 25.000.000 Berries**| **Water 7**  |
| **2026-12-13** | **Check-In Service, Contratos Opcionais & `import type` em Runtime (9/9)** | **+ ฿ 5.000.000 Berries** | **Water 7**  |
| **2026-12-24** | **Regras de Check-In (100m & 1/dia), `GymsRepository` & Fake Timers (12/12)** | **+ ฿ 10.000.000 Berries** | **Water 7**  |
| **2026-12-26** | **Services de Academias/Métricas/Validação (22/22) & `DrizzleCheckInsRepository`** | **+ ฿ 15.000.000 Berries** | **Water 7**  |
| **2027-01-01** | **RBAC, JWT + Refresh Token (`httpOnly`), Enum SQLite & Suíte E2E (`11/11`)** | **+ ฿ 20.000.000 Berries** | **Water 7**  |
| **2027-01-01** | **CI/CD com GitHub Actions (`run-unit-tests.yml`) & Conclusão das Aulas de Water 7** | **+ ฿ 15.000.000 Berries** | **Water 7**  |
