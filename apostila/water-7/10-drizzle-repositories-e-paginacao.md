# Capítulo 10 — Drizzle Repositories, Queries Compostas e Paginação

**Arco:** Water 7 (SOLID & Camada de Persistência)  
**Tema:** Implementação de `DrizzleCheckInsRepository` (`update`, `$count`, `limit`/`offset`, `and`/`gte`/`lte`) e Trade-offs de Paginação

---

## 1. Pontos-Chave Consolidados na Sabatina
- **Drizzle é SQL explícito:** Diferente do Prisma (que retorna um objeto no `update` e faz `AND` implícito em objetos), o Drizzle retorna arrays em `.returning()` (exigindo `const [checkIn] = ...` + guarda `if (!checkIn)`), usa `and(...)` explícito para combinar filtros e adota `limit`/`offset` no lugar de `take`/`skip`.
- **Segurança vs Paginação:** Quem impede vazamento de dados de outros usuários é o filtro `WHERE user_id = ...` (autorização); `LIMIT` protege contra esgotamento de memória (OOM), serialização gigante e latência.
- **Regra de Paginação:** Use `LIMIT` defensivo por padrão (dispensando paginação apenas quando o domínio impõe um teto físico pequeno e previsível). Adote `OFFSET` para navegação rasa/numérica e *Cursor Pagination* (com índice composto determinístico) para leitura sequencial profunda ou alta taxa de escrita.

---

## 2. Quadro de Transcrição para o Caderno (1 Página)

```text
+------------------------------------------------------------------------------+
| DATA: 2026-12-26 | ARCO: WATER 7 | CONCEITO: DRIZZLE REPO & PAGINACAO        |
+------------------------------------------------------------------------------+
| 1. O PROBLEMA REAL (A DOR)                                                   |
| - Listagem sem LIMIT derruba RAM/JSON com power users e acumulo de anos.     |
| - OFFSET alto varre N linhas descartadas O(N) e sofre drift sob escritas.    |
+------------------------------------------------------------------------------+
| 2. A METAFORA DE ONE PIECE                                                   |
| - Repository = Casco trocavel (Prisma -> Drizzle sem mudar o Service).       |
| - LIMIT 20 = Limite de carga por viagem para nao afundar o Going Merry.      |
+------------------------------------------------------------------------------+
| 3. DIAGRAMA DE FLUXO (DRIZZLE CHECK-INS REPOSITORY)                          |
|                                                                              |
|  [ Service ] ---> CheckInsRepository (Contrato)                              |
|                        |                                                     |
|                        v                                                     |
|           [ DrizzleCheckInsRepository ]                                      |
|             |- save(): update.set({validated_at}).where(eq).returning() ->[0]|
|             |- countByUserId(): db.$count(table, eq(user_id, id)) -> number  |
|             |- findManyByUserId(): findMany({ limit: 20, offset: (p-1)*20 }) |
|             '- findByUserIdOnDate(): findFirst({ where: and(eq, gte, lte) }) |
+------------------------------------------------------------------------------+
| 4. LICAO DE SANGUE (GOTCHAS PRISMA -> DRIZZLE & ESCALA)                      |
| - .returning() SEMPRE devolve array: sem [item], `if (![] )` nunca dispara!  |
| - Nunca passe o objeto inteiro em .set(data): atualize so campos mutaveis.   |
| - Paginacao nao evita vazamento de dados (autorizacao e WHERE user_id = ?).  |
+------------------------------------------------------------------------------+
```
