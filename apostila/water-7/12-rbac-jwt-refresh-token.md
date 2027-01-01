# Capítulo 12 — RBAC, JWT com Refresh Token e Enums no Drizzle (SQLite)

**Arco:** Water 7 (Segurança, Autorização & Testes E2E)  
**Tema:** `text({ enum })` no SQLite, Module Augmentation no `@fastify/jwt`, Refresh Token em Cookie `httpOnly` e Middleware RBAC (`verifyUserRole`)

---

## 1. O Problema Real (A Dor)
Autenticar um usuário (saber **quem** ele é — *Authentication*) não basta quando a aplicação possui ações privilegiadas como cadastrar academias ou validar check-ins. É preciso controlar **o que** ele pode fazer (*Authorization / RBAC — Role-Based Access Control*).

Além disso, um `access_token` JWT de curta duração expira rápido para reduzir o raio de dano caso vaze. O cliente precisa renovar o acesso sem pedir senha de novo a cada poucos minutos — papel do **Refresh Token** guardado em cookie `httpOnly`.

---

## 2. Armadilhas Críticas do Estaleiro

1. **`enum` no `drizzle-orm/sqlite-core`:**
   - `enum` é palavra reservada em JS/TS e SQLite não possui `CREATE TYPE ... AS ENUM`.
   - Sempre use **`text({ enum: ['ADMIN', 'MEMBER'] })`** (objeto de configuração, **não** `text(['ADMIN', 'MEMBER'])` — pois array solto compila silenciosamente, mas perde a inferência literal `'ADMIN' | 'MEMBER'`).
2. **Hook `onRequest` no Fastify:**
   - O Fastify exige que o hook retorne `void` ou `Promise<unknown>`. Se um middleware síncrono fizer `return reply.status(401).send(...)`, o TypeScript rejeita porque `FastifyReply` não é `void` nem `Promise`. Tornar a função `async` resolve o contrato.
3. **Alinhamento Domínio vs Banco (`MemoryUsersRepository`):**
   - O repositório em memória deve respeitar o mesmo contrato (`User.role: 'ADMIN' | 'MEMBER'`) e o mesmo default do banco (`data.role ?? 'MEMBER'`), senão os testes unitários passam simulando um mundo invertido.

---

## 3. Quadro de Transcrição para o Caderno (1 Página)

```text
+------------------------------------------------------------------------------+
| DATA: 2027-01-01 | ARCO: WATER 7 | CONCEITO: RBAC, JWT & REFRESH TOKEN       |
+------------------------------------------------------------------------------+
| 1. O PROBLEMA REAL (A DOR)                                                   |
| - Saber QUEM e o usuario (AuthN) nao garante O QUE ele pode fazer (AuthZ).   |
| - JWT curto precisa de renovacao sem re-login; rotas admin exigem cargo.     |
+------------------------------------------------------------------------------+
| 2. A METAFORA DE ONE PIECE                                                   |
| - JWT = Cartaz de Procurado assinado pela Marinha (carrega `sub` e `role`).  |
| - Refresh Token (cookie httpOnly) = Passe secreto no cofre do navio.         |
| - `verifyJwt` = Guarda do portao; `verifyUserRole('ADMIN')` = So Capitao.    |
+------------------------------------------------------------------------------+
| 3. DIAGRAMA DE FLUXO (AUTH + RBAC)                                           |
|                                                                              |
|  [POST /sessions] --> valida senha --> gera:                                 |
|     |-- Access Token (body, curto, { sub, role })                            |
|     +-- Refresh Token (cookie httpOnly, 7d, { sub, role })                   |
|                                                                              |
|  [Rota Protegida] --> onRequest: [ verifyJwt, verifyUserRole('ADMIN') ]      |
|     |-- verifyJwt: valida assinatura + popula `request.user`                 |
|     +-- verifyUserRole: `request.user.role === 'ADMIN'` ? 200/201 : 401/403  |
+------------------------------------------------------------------------------+
| 4. A LICAO DE SANGUE (GOTCHAS DE ENGENHARIA)                                 |
| - SQLite Drizzle: `text({ enum: [...] })`, NUNCA `text([...])` (vira string).|
| - Fastify hook com `return reply.send()` precisa ser `async` (Promise).      |
| - Refresh le `role` do token antigo: mudanca de cargo exige re-login/lookup. |
+------------------------------------------------------------------------------+
```
