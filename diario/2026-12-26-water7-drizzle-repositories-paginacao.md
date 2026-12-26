# Diário de Bordo da Grand Line

**Data:** 2026-12-26  
**Arco Atual:** Water 7 (SOLID, Casos de Uso & Repositórios)  
**Conceito Central:** Casos de Uso de Academias/Métricas/Histórico/Validação (`22/22` testes), `DrizzleCheckInsRepository` & Paginação (`LIMIT`/`OFFSET` vs Cursor)  
**Instrutor:** Silvers Rayleigh  
**Status do Aprendiz:** Aprovado na Sabatina Encadeada — Autorizado a Zarpar

---

## 1. O Conceito Técnico no Backend
- **Repository Pattern na Prática (`DrizzleCheckInsRepository`):** O domínio e os services (`ValidateCheckInService`, `FetchUserCheckInsHistoryService`, `GetUserMetricsService`) consomem `CheckInsRepository` sem saber se os dados vêm de memória ou SQLite/Drizzle.
- **Tradução Prisma → Drizzle ORM:**
  - **`update` (`save`):** No Query Builder do Drizzle, `db.update(checkInTable).set({ validated_at }).where(eq(checkInTable.id, data.id)).returning()` devolve um **array** (`CheckIn[]`), exigindo desestruturação `const [checkIn] = ...` e guarda `if (!checkIn)` para cumprir `Promise<CheckIn>`. Além disso, `.set(...)` deve atualizar apenas campos mutáveis (`validated_at`), evitando sobrescrever `id` ou `created_at`.
  - **`count` (`countByUserId`):** `db.$count(checkInTable, eq(checkInTable.user_id, userId))` recebe a **tabela** e o **filtro**, devolvendo `number` diretamente.
  - **Paginação (`findManyByUserId`):** O Drizzle usa os nomes reais do SQL (`limit: 20` e `offset: (page - 1) * 20`) em vez de `take`/`skip`.
  - **Filtros compostos (`findByUserIdOnDate`):** Na Relational Query API, condições múltiplas exigem `and(eq(...), gte(...), lte(...))` explicitamente e `return checkIn ?? null`.
- **Paginação & Escala (Sabatina Níveis 2 e 3):**
  - Toda listagem deve ter `LIMIT` defensivo por padrão para evitar esgotamento de memória/OOM e latência sob *power users*, integrações ou acúmulo histórico.
  - `OFFSET` tem custo $O(N)$ e sofre com *drift* sob escritas concorrentes; **Cursor Pagination** (com índice composto determinístico, ex.: `(created_at, id)`) resolve fluxos contínuos em grande escala, mas vira *over-engineering* quando o sistema exige salto numérico de página ou ordenação dinâmica multi-critério sobre datasets rasos.

---

## 2. A Metáfora de One Piece
*"Trocar Prisma por Drizzle mantendo o mesmo `CheckInsRepository` é como trocar os canhões do navio sem mexer na cabine do Capitão: as ordens (`ValidateCheckInService`) continuam idênticas, enquanto o Franky adapta as engrenagens no casco. E paginar com `LIMIT` é impedir que o Going Merry tente carregar 500 toneladas de ouro numa única viagem só porque um usuário acumulou anos de histórico."*

---

## 3. Pontos de Atenção para as Próximas Ilhas
1. **Lint do Biome:** Remover o import não utilizado `gte` na linha 2 de `src/repositories/drizzle/drizzle-check-ins-repository.ts` (o `gte` usado em `findByUserIdOnDate` vem injetado pelo callback).
2. **Demais Repositórios Drizzle:** Implementar `DrizzleGymsRepository` (incluindo busca por nome e busca de academias próximas com Haversine/SQL) seguindo o mesmo contrato de `GymsRepository`.

---

## 4. Diagrama Mental do Fluxo

```mermaid
flowchart LR
    SVC["Services (22/22 Testes)"] -->|"Contrato CheckInsRepository"| DRZ["DrizzleCheckInsRepository"]
    DRZ -->|"save(): update().set().where().returning()"| SQL["SQLite / LibSQL"]
    DRZ -->|"countByUserId(): db.$count(tabela, eq)"| SQL
    DRZ -->|"findManyByUserId(): limit(20) + offset"| SQL
    DRZ -->|"findByUserIdOnDate(): and(eq, gte, lte)"| SQL
```
