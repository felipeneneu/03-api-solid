# ⚔️ Boss Fight — Arco Water 7: Motor Local-First do Atleta Pro

**Mentor:** Silvers Rayleigh  
**Arco:** Water 7 (SOLID, Arquitetura em Camadas, Drizzle + SQLite, JWT, RBAC, Testes Unitários/E2E & CI)  
**Base de Domínio:** [requisitos_funcionais_clone_nrc_futebol_pro.md](../../conceitos/livros/requisitos_funcionais_clone_nrc_futebol_pro.md)  
**Recompensa em Jogo:** + ฿ 50.000.000 Berries + Liberação para **Enies Lobby**

---

## 🎯 Contexto da Missão

Chegou a hora de tirar o **Atleta Pro** do papel e construir o casco real do seu backend **Local-First** do zero!

Nesta Boss Fight de Water 7, você vai construir o **núcleo fundacional do Atleta Pro** (Autenticação/RBAC, Perfil Físico & MET, Fila de Sincronização Idempotente e Quadras/Campos salvos), aplicando **100% da arquitetura SOLID**, **Drizzle ORM + SQLite**, **JWT + Refresh Token**, **Testes Unitários + E2E isolados** e **GitHub Actions CI**.

*(Os cálculos pesados de Kalman, Homografia 2D e Douglas-Peucker entram nos próximos arcos — aqui o foco é provar domínio absoluto de arquitetura, contratos, segurança e testes.)*

---

## 📋 Requisitos Funcionais (RFs)

- [ ] **RF01 — Cadastro e Perfil do Atleta (`POST /users`, `GET /me`):**
  - Cadastrar atleta com `name`, `email`, `password` (cargo padrão `'MEMBER'`), `weight_kg`, `height_cm`, `age` e `goal` (`'CUTTING' | 'STAMINA' | 'EXPLOSION'`).
  - Retornar perfil do atleta autenticado sem expor `password_hash`, já incluindo o **IMC calculado** (`weight_kg / (height_m ** 2)`).
- [ ] **RF02 — Autenticação & Refresh (`POST /sessions`, `PATCH /token/refresh`):**
  - Login retornando `token` JWT (curto) no body e `refreshToken` em cookie `httpOnly`, ambos carregando `role`.
  - Renovação do token via cookie `httpOnly`.
- [ ] **RF03 — Registro de Evolução de Peso (`POST /athletes/weight`, `GET /athletes/weight`):**
  - Permitir ao atleta registrar pesagens (`weight_kg`, `recorded_at`) e listar seu histórico paginado.
- [ ] **RF04 — Quadras e Campos Salvos (`POST /venues`, `GET /venues/nearby`, `GET /venues/search`):**
  - Somente `'ADMIN'` (ou gestor de arena) pode cadastrar novos locais (`name`, `type: 'FUTSAL' | 'SOCIETY' | 'FIELD'`, `latitude`, `longitude`).
  - Qualquer atleta autenticado pode buscar locais por nome (paginado) ou listar locais próximos em até **10 km** (e detectar locais a até **100 m** para sugestão automática de calibração).
- [ ] **RF05 — Sincronização Local-First de Atividades (`POST /sync/activities`):**
  - Receber uma atividade offline (`client_activity_id` UUID, `mode: 'FOOTBALL' | 'RUN' | 'WALK' | 'WORKOUT'`, `duration_minutes`, `venue_id?`, `started_at`) e enfileirá-la com status inicial `'AGUARDANDO_PROCESSAMENTO'`, calculando as calorias estimadas por **MET** ($\text{Calorias} = \text{MET} \times \text{Peso (kg)} \times \text{Duração (h)}$).
- [ ] **RF06 — Histórico, Métricas e Conclusão da Fila (`GET /activities/history`, `GET /activities/metrics`, `PATCH /activities/:id/complete`):**
  - Listar histórico paginado de atividades do atleta e suas métricas consoladas (total de atividades e total de calorias queimadas).
  - Permitir que `'ADMIN'` (ou worker autenticado como `'ADMIN'`) marque uma atividade da fila como `'CONCLUIDO'`.

---

## ⚖️ Regras de Negócio (RNs)

- [ ] **RN01 — Unicidade de E-mail:** Não permitir dois atletas com o mesmo e-mail (`409 Conflict`).
- [ ] **RN02 — Idempotência na Sincronização:** Se o celular reenviar o mesmo `client_activity_id` (ex: Wi-Fi caiu no meio do `POST /sync/activities`), o backend **não pode duplicar** a atividade nem somar calorias duas vezes — deve retornar o registro existente de forma idempotente.
- [ ] **RN03 — Trava de Pesagem Diária:** Um atleta **não pode** registrar mais de **1 pesagem no mesmo dia** (testar com `dayjs` + `vi.useFakeTimers()`).
- [ ] **RN04 — Regra de Proximidade de Quadra:** Ao sincronizar uma atividade `'FOOTBALL'` vinculada a um `venue_id` com coordenadas informadas, se o atleta estiver a mais de **100 metros (`0.1 km`)** do local, lançar erro de domínio específico.
- [ ] **RN05 — Janela de Processamento da Fila:** Uma atividade só pode ser marcada como `'CONCLUIDO'` se estiver no status `'AGUARDANDO_PROCESSAMENTO'` e dentro de **30 minutos** após a sincronização (testar com `vi.useFakeTimers()`).
- [ ] **RN06 — RBAC:** `POST /venues` e `PATCH /activities/:id/complete` devem ser protegidas por `verifyJwt` + `verifyUserRole('ADMIN')`.

---

## 🛠️ Requisitos Não-Funcionais (RNFs)

- [ ] **RNF01 — Arquitetura SOLID:** Separação estrita `controllers` → `services` → `repositories` (interfaces puras + `Drizzle*Repository` + `Memory*Repository`) + `factories`.
- [ ] **RNF02 — Drizzle + SQLite:** Schemas modulares (`users`, `weight_logs`, `venues`, `activities`) com FKs, `relations()`, `text({ enum: [...] })` para `role`, `goal`, `mode`, `type` e `sync_status`, e migrations versionadas via `drizzle-kit`.
- [ ] **RNF03 — Segurança & Erros:** `env` validado com Zod, senha com `bcryptjs`, `setErrorHandler` global no Fastify, zero vazamento de `password_hash`.
- [ ] **RNF04 — Suíte Completa & CI:**
  - Testes unitários cobrindo todos os casos de uso e RNs com `Memory*Repository` + `vi.useFakeTimers()`.
  - Testes E2E cobrindo os fluxos HTTP reais com `vitest-environment-drizzle` (sem travamento de worker no teardown).
  - Workflows no GitHub Actions para `npm test` (push) e `npm run test:e2e` (pull_request).

---

## ✅ Critérios de Aceite para o Code Review do Rayleigh

1. `npx tsc --noEmit`, `npm test` e `npm run test:e2e` passando 100% e encerrando limpos.
2. Idempotência de `client_activity_id` provada em teste unitário e E2E.
3. Nenhum `controller` acessando `db` diretamente.
4. Quando concluir o projeto, me chame para o **Code Review de Engenharia Sênior**!
