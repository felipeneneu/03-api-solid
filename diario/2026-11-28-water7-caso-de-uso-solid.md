# Diário de Bordo da Grand Line

**Data:** 2026-11-28  
**Arco Atual:** Water 7  
**Conceito Central:** Caso de Uso (`RegisterService`), Repository Pattern, Inversão de Dependência (SOLID - DIP) e Erro de Domínio  
**Instrutor:** Silvers Rayleigh  
**Status do Aprendiz:** Em Sabatina de Travessia

---

## 1. O Conceito Técnico no Backend
- **Separação de Camadas:** `register-controller.ts` cuida apenas do protocolo HTTP (Fastify, Zod no `request.body`, status codes `201`/`409`), enquanto `RegisterService` concentra a regra de negócio pura (hash com `bcryptjs`, verificação de e-mail duplicado).
- **Contrato Agnóstico (`UsersRepository`):** Interface em TypeScript puro (`User`, `CreateUserInput`, `findByEmail`, `create`) sem acoplamento com `userTable` ou `drizzle-orm`.
- **Inversão de Dependência (DIP) & Injeção de Dependência:** `RegisterService` recebe `UsersRepository` via `constructor` em vez de instanciar `DrizzleUsersRepository` diretamente.
- **Adaptação de Infraestrutura (`DrizzleUsersRepository`):** Implementa `UsersRepository`, adaptando `findFirst` (`undefined` -> `user ?? null`) e `insert().values().returning()` (extraindo `[user]` com guarda para `noUncheckedIndexedAccess`).
- **Erro de Domínio (`UserAlreadyExistisError`):** O serviço lança um erro semântico de domínio sem conhecer HTTP, e o controller traduz `instanceof` para `409 Conflict`.

---

## 2. A Metáfora de One Piece
*"No estaleiro da Galley-La, o `RegisterService` é o mestre carpinteiro que sabe montar o mastro, sem se importar se a madeira veio da Ilha dos Tambores ou do Mercado Negro. O `UsersRepository` é o contrato de especificações da madeira, e o `DrizzleUsersRepository` é o fornecedor que entrega as tábuas no tamanho exato do contrato (`null` quando não acha, `.returning()` quando entrega)."*

---

## 3. O Ponto Cego / Pontos de Atenção na Auditoria
1. **`memory-users-repository.ts` ainda incompleto:** Ainda usa `users: any[] = []`, importa `userTable` de `@/db` e ainda não implementa `UsersRepository` (`findByEmail` e retorno `Promise<User>`).
2. **Typo de nomenclatura:** `UserAlreadyExistisError` / `user-already-existis-error.ts` / `'E-mail already existis.'` (`Existis` -> `Exists`).
3. **`TODO` no Controller:** `return reply.status(500).send() // TODO fix error` em `register-controller.ts` aguardando tratamento global de erros.

---

## 4. Diagrama Mental do Fluxo

```mermaid
flowchart LR
    HTTP["register-controller.ts (Fastify + Zod)"] -->|"execute({ name, email, password })"| UC["RegisterService (Regra de Negócio)"]
    UC -->|"Depende apenas da Interface"| REPO["UsersRepository (Contrato TS Puro)"]
    DRIZZLE["DrizzleUsersRepository (Drizzle + LibSQL)"] -.->|"implements"| REPO
    MEM["MemoryUsersRepository (Testes Unitários)"] -.->|"implements"| REPO
```

---

## 5. Registro de Verificação
- **Typecheck (`npx tsc --noEmit`):** Passou sem erros em `2026-11-28`.
- **Próximo passo:** Concluir Sabatina Socrática para liberar autorização de partida ao próximo módulo (Design Patterns / Testes Unitários & Error Handler).
