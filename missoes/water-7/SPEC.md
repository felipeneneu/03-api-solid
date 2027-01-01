# ⚔️ Boss Fight — Arco Water 7: Estaleiro da Galley-La (API de Docas e Inspeções)

**Mentor:** Silvers Rayleigh  
**Arco:** Water 7 (SOLID, Arquitetura em Camadas, JWT, RBAC, Testes Unitários/E2E & CI)  
**Recompensa em Jogo:** + ฿ 50.000.000 Berries + Liberação para **Enies Lobby**

---

## 🎯 Contexto da Missão

Os piratas precisam de um sistema real para gerenciar os **reparos de navios no Estaleiro da Galley-La**. Você deve construir essa API **do zero**, em um projeto próprio (ou pasta separada), sem copiar e colar código das aulas — aplicando arquitetura limpa, inversão de dependência e cobertura de testes unitários e E2E.

---

## 📋 Requisitos Funcionais (RFs)

- [ ] **RF01 — Cadastro de Carpinteiro (`POST /users`):** Deve ser possível cadastrar um novo usuário com `name`, `email` e `password` (cargo padrão `'MEMBER'`).
- [ ] **RF02 — Autenticação & Refresh (`POST /sessions` e `PATCH /token/refresh`):** Deve ser possível autenticar com e-mail e senha recebendo `token` JWT (curta duração) no body e `refreshToken` em cookie `httpOnly`, além de renovar o token via cookie.
- [ ] **RF03 — Perfil do Usuário (`GET /me`):** Usuário autenticado deve conseguir visualizar seu próprio perfil (sem expor `password_hash`).
- [ ] **RF04 — Cadastro de Navio/Doca (`POST /ships`):** Somente usuários com cargo `'ADMIN'` (Mestre da Galley-La) podem cadastrar um navio (`name`, `captain`, `damage_level: 'LOW' | 'MEDIUM' | 'CRITICAL'`, `latitude`, `longitude`).
- [ ] **RF05 — Busca de Navios (`GET /ships/search` e `GET /ships/nearby`):** Usuários autenticados podem buscar navios por nome (paginado) ou listar navios próximos em um raio de até **10 km**.
- [ ] **RF06 — Solicitação de Inspeção (`POST /ships/:shipId/inspections`):** Um carpinteiro autenticado pode registrar uma inspeção em um navio informando suas coordenadas (`latitude`, `longitude`).
- [ ] **RF07 — Histórico e Métricas (`GET /inspections/history` e `GET /inspections/metrics`):** O carpinteiro pode consultar seu histórico paginado de inspeções e o total de inspeções realizadas.
- [ ] **RF08 — Aprovação de Inspeção (`PATCH /inspections/:inspectionId/approve`):** Somente `'ADMIN'` pode aprovar/concluir uma inspeção.

---

## ⚖️ Regras de Negócio (RNs)

- [ ] **RN01:** Não é permitido cadastrar dois usuários com o mesmo e-mail (`409 Conflict`).
- [ ] **RN02:** A senha deve ser armazenada com hash seguro (`bcryptjs`) e nunca retornada em nenhuma resposta HTTP.
- [ ] **RN03:** Um carpinteiro **não pode** realizar mais de **1 inspeção no mesmo dia** (use `dayjs` + `vi.useFakeTimers()` nos testes unitários).
- [ ] **RN04:** Um carpinteiro só pode inspecionar um navio se estiver a no máximo **100 metros (0.1 km)** de distância dele.
- [ ] **RN05:** Uma inspeção só pode ser aprovada (`approve`) até **30 minutos** após sua criação; depois disso, o caso de uso deve lançar erro de domínio específico.
- [ ] **RN06:** Rotas de `POST /ships` e `PATCH /inspections/:inspectionId/approve` devem bloquear usuários `'MEMBER'` via middleware RBAC (`verifyUserRole('ADMIN')`).

---

## 🛠️ Requisitos Não-Funcionais (RNFs)

- [ ] **RNF01 — Arquitetura SOLID:** Separação estrita em `controllers` -> `services` (casos de uso) -> `repositories` (interfaces puras + implementações `Drizzle*` e `Memory*`) + `factories`.
- [ ] **RNF02 — Banco de Dados:** Drizzle ORM + SQLite (`@libsql/client`) com migrations versionadas (`drizzle-kit generate` / `migrate`) e enums via `text({ enum: [...] })`.
- [ ] **RNF03 — Tratamento de Erros e Env:** Validação estrita de `.env` com Zod (`src/env`) e handler global de erros no Fastify (`setErrorHandler`).
- [ ] **RNF04 — Qualidade & Automação:**
  - Suíte **unitária** cobrindo todos os casos de uso e regras de negócio com `Memory*Repository`.
  - Suíte **E2E** cobrindo os endpoints com `vitest-environment-drizzle` isolado (sem travamento de worker no teardown!).
  - Workflow no **GitHub Actions** rodando `npx tsc --noEmit`, `npm test` e `npm run test:e2e`.

---

## ✅ Critérios de Aceite para o Code Review do Rayleigh

1. `npx tsc --noEmit` sem erros.
2. `npm test` e `npm run test:e2e` 100% verdes e encerrando limpos.
3. Nenhum `controller` acessando `db` diretamente (sempre via `Service` + `Repository`).
4. Nenhum `catch` vazio ou vazamento de `password_hash`.
5. Quando concluir, me chame para o **Code Review de Engenharia Sênior**!
