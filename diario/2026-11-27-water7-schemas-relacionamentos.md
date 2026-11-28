# Diário de Bordo da Grand Line

**Data:** 2026-11-27  
**Arco Atual:** Water 7  
**Conceito Central:** Schemas Modulares (`users`, `gyms`, `check_ins`), Foreign Keys vs `relations()` no Drizzle  
**Instrutor:** Silvers Rayleigh  
**Status do Aprendiz:** Treinando Haki  

---

## 1. O Conceito Técnico no Backend
- **Integridade Referencial (`.references()`):** Cria a `FOREIGN KEY` física no SQLite durante a migration, impedindo registros órfãos em `check_ins`.
- **Mapeamento Relacional (`relations()`):** Recurso puramente de camada de aplicação (TypeScript) para habilitar queries relacionais (`db.query.*.findMany({ with: ... })`) sem emitir DDL no banco.
- **Modelagem de Estado (`validated_at`):** Campos de confirmação assíncrona nascem `null` e jamais recebem valor padrão automático na criação.

---

## 2. A Metáfora de One Piece
*"`.references()` é o ferrolho de ferro no casco do Thousand Sunny — se tentarem embarcar uma caixa sem dono no porão, a tranca física bloqueia. Já `relations()` é a planta do navio na mão do Franky: ajuda a tripulação a encontrar o caminho entre os compartimentos no código, sem alterar uma única tábua do casco."*

---

## 3. O Ponto Cego / Lição Aprendida
1. Identificado e corrigido copy-paste em `gym.ts` onde `relations(userTable, ...)` estava apontando para `userTable` em vez de `gymTable`.
2. Corrigido o risco de domínio em `check-in.ts` onde `validated_at` tinha `$defaultFn(() => new Date())`, o que faria todo check-in nascer já validado.

---

## 4. Diagrama Mental do Fluxo

```mermaid
flowchart TD
    U["users (PK: UUID)"] -->|1:N via .references| C["check_ins (FK: user_id, gym_id)"]
    G["gyms (PK: UUID)"] -->|1:N via .references| C
    R["relations() em TS"] -.->|Habilita with: {} no db.query| C
```

---

## 5. O Desafio de Fixação Concluído
- **O Desafio:** Modelar `users`, `gyms` e `check_ins` em arquivos separados com chaves estrangeiras, `relations()` e reexportação centralizada em `src/db/index.ts`.
- **Resultado:** Tipagem (`npx tsc --noEmit`) 100% validada e conceitos de `.references()` vs `relations()` assimilados. Próximo passo: aplicar migration no `app.db` e iniciar o Caso de Uso `RegisterUseCase` (`POST /users`).
