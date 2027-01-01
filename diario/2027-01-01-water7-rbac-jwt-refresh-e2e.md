# 📓 Diário de Bordo — 2027-01-01 (Water 7)

**Arco:** Water 7 (SOLID, Arquitetura em Camadas, JWT, RBAC & Testes E2E)  
**Assunto:** Enum de `role` no Drizzle SQLite, Refresh Token via Cookie HttpOnly, Middleware RBAC (`verifyUserRole`) e Suíte E2E Completa (`11/11`)

---

## 🔍 O Que Foi Construído e Auditado

1. **Enum `role` no Drizzle (`sqlite-core`):**
   - Em `src/db/schemas/user.ts`, adicionada a coluna `role: text({ enum: ['ADMIN', 'MEMBER'] }).notNull().default('MEMBER')` com migration `0002_add-role-to-users.sql`.
   - Descoberta prática: `enum` é palavra reservada no JS/TS e SQLite não possui `ENUM` nativo — por isso `drizzle-orm/sqlite-core` usa `text({ enum: [...] })` (passando objeto de configuração, nunca array solto).
2. **Contrato de Domínio & Repositório em Memória:**
   - `User` em `src/repositories/users-repository.ts` atualizado com `role: 'ADMIN' | 'MEMBER'` e `CreateUserInput` com `role?: 'ADMIN' | 'MEMBER'`.
3. **JWT + Refresh Token + RBAC:**
   - `src/@types/fastify-jwt.d.ts` tipando `user: { sub: string; role: 'ADMIN' | 'MEMBER' }` no `@fastify/jwt`.
   - `authenticate-controller.ts` e `refresh-controller.ts` assinando `token` e `refreshToken` (cookie `httpOnly`, `secure`, `sameSite`, `path: '/'`) carregando `role`.
   - `src/http/middlewares/verify-user-role.ts` validando `request.user.role` em rotas administrativas (`POST /gyms/create` e `PATCH /check-ins/:checkInId/validate`).
4. **Suíte de Testes Completa:**
   - `npx tsc --noEmit`: passou sem erros.
   - Testes Unitários (`npm test`): **10 arquivos / 22 testes passando**.
   - Testes E2E (`npm run test:e2e`): **11 arquivos / 11 testes passando** com `vitest-environment-drizzle`.

---

## ⚠️ Pontos de Atenção Encontrados na Auditoria

- **`src/repositories/in-memory-repository/memory-users-repository.ts`:** ajustar `const user: User = { ..., role: data.role ?? 'MEMBER' }` (atualmente estava com `role: 'ADMIN'` fixo, divergindo do `.default('MEMBER')` do SQLite).
- **`src/utils/test/create-and-authenticate-user.ts` (linha 18):** existe um `await request(app.server).post('/users').send({})` residual e sem efeito que pode ser removido.
- **`app.db` local:** a tabela `__drizzle_migrations` estava vazia no banco de dev (`app.db`), impedindo `npx drizzle-kit migrate` de rodar sem recriar `app.db` ou usar `push`.

---

## ⚔️ Sabatina Socrática (Pendente de Resposta para Partir para CI/CD)

1. Por que o `verifyUserRole` precisa ser `async` (retornando `Promise`) para o `onRequest` do Fastify aceitar, mesmo sem fazer nenhuma chamada `await` dentro dele?
2. No `refresh-controller.ts`, se o usuário acabou de ser promovido para `ADMIN` no banco de dados enquanto ainda tinha um `refreshToken` antigo no cookie, qual `role` vai para o novo `token` gerado pelo `/token/refresh` — o do banco ou o do cookie antigo? E o que isso implica em termos de segurança/arquitetura?
