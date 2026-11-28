# Capítulo 4 — Caso de Uso, Repository Pattern e Inversão de Dependência (SOLID)

**Arco:** Water 7 (Arquitetura SOLID)  
**Tema:** Desacoplando Regra de Negócio, HTTP e Banco de Dados  

---

## 1. A Arquitetura em 3 Camadas na Prática

Ao separar a criação de usuário em camadas, cada arquivo passa a ter **uma única razão para mudar** (SRP):

1. **Controller HTTP (`src/http/controllers/register-controller.ts`):**
   - Conhece Fastify (`FastifyRequest`, `FastifyReply`) e validação de entrada HTTP (`zod`).
   - Instancia as dependências, chama `registerService.execute(...)` e traduz erros de domínio (`UserAlreadyExistisError`) para status HTTP (`409 Conflict`) e sucesso para `201 Created`.
2. **Caso de Uso / Service (`src/services/register-service.ts`):**
   - **Não conhece HTTP** (`fastify`, `request`, `reply`) e **não conhece banco** (`drizzle`, `db`, `userTable`).
   - Recebe `usersRepository: UsersRepository` pelo `constructor` (**Injeção de Dependência**).
   - Executa a regra de negócio: gera o hash da senha (`bcryptjs`), verifica e-mail duplicado e cria o usuário.
3. **Contrato + Implementação (`UsersRepository` & `DrizzleUsersRepository`):**
   - `src/repositories/users-repository.ts`: interface TypeScript pura (`User`, `CreateUserInput`, `findByEmail`, `create`).
   - `src/repositories/drizzle/drizzle-users-repository.ts`: implementa `UsersRepository` traduzindo o comportamento do Drizzle (`user ?? null` no `findFirst` e `.returning()` no `insert`).

---

## 2. Por que o Contrato não deve importar `userTable`?

Pelo **Princípio da Inversão de Dependência (D do SOLID)**: módulos de alto nível (regras de negócio) não devem depender de módulos de baixo nível (ORM/banco). Ambos devem depender de **abstrações** (interfaces puras).

Se `UsersRepository` importar `userTable` do Drizzle, qualquer teste em memória (`MemoryUsersRepository`) ou troca futura de ORM fica presa ao Drizzle.

---

## 3. Quadro de Transcrição para o Caderno (1 Página)

```text
+------------------------------------------------------------------------------+
| DATA: 2026-11-28 | ARCO: WATER 7 | CONCEITO: USE CASE + REPOSITORY + DIP     |
+------------------------------------------------------------------------------+
| 1. O PROBLEMA REAL (A DOR)                                                   |
| - Colocar regra de negocio + SQL dentro da rota HTTP trava testes unitarios, |
|   impede reuso (CLI/filas) e prende o sistema ao ORM para sempre.            |
+------------------------------------------------------------------------------+
| 2. A METAFORA DE ONE PIECE                                                   |
| - Controller = Porteiro do navio (fala HTTP com quem chega no cais).         |
| - UseCase    = Mestre Carpinteiro (executa a regra sem saber de HTTP/SQL).   |
| - Repository = Contrato da Galley-La (define O QUE precisa, nao COMO salva). |
+------------------------------------------------------------------------------+
| 3. DIAGRAMA DE FLUXO (INVERSAO DE DEPENDENCIA - DIP)                         |
|                                                                              |
|  [ Controller ] ---> [ RegisterService ] ---> <<interface UsersRepository>>  |
|                            (UseCase)                    ^                    |
|                                                         | implements         |
|                                              [ DrizzleUsersRepository ]      |
|                                              [ MemoryUsersRepository  ]      |
+------------------------------------------------------------------------------+
| 4. LICAO DE SANGUE (GOTCHA DE ENTREVISTA + DRIZZLE)                          |
| - Inversao de Dependencia != Injecao de Dependencia:                         |
|   DIP e o principio (depender de interface); DI e passar via constructor.    |
| - Drizzle findFirst retorna undefined (use ?? null se contrato pede null).   |
| - Drizzle insert() nao retorna linha sem .returning()!                       |
+------------------------------------------------------------------------------+
```
