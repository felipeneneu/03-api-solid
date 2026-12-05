# Diário de Bordo da Grand Line

**Data:** 2026-12-05  
**Arco Atual:** Water 7 (SOLID, Testes Unitários & Desacoplamento)  
**Conceito Central:** Testes Unitários de Caso de Uso (`RegisterService`), `MemoryUsersRepository` (In-Memory Repository Pattern), Vitest + `@vitest/ui` + `@vitest/coverage-v8`  
**Instrutor:** Silvers Rayleigh  
**Status do Aprendiz:** Aprovado na Sabatina — Autorizado a Zarpar

---

## 1. O Conceito Técnico no Backend
- **Teste Unitário Isolado do Banco:** Em vez de depender do SQLite/Drizzle para testar regras de negócio do `RegisterService`, injetamos o `MemoryUsersRepository` (que implementa o mesmo contrato `UsersRepository` usando um array em memória `items: User[]`).
- **Os 3 Cenários Cobertos em `src/services/register-service.spec.ts`:**
  1. Cadastro de usuário com sucesso retornando `user.id` (`expect.any(String)`).
  2. Criptografia da senha com `bcryptjs` (`compare('123456', user.password_hash)` -> `true`).
  3. Bloqueio de e-mail duplicado lançando `UserAlreadyExistisError` (`await expect(() => registerService.execute(...)).rejects.toBeInstanceOf(UserAlreadyExistisError)`).
- **Ferramentaria Vitest:** Configuração de `vite.config.ts` com `vite-tsconfig-paths`, scripts `test`, `test:watch`, `test:ui` e `test:coverage` no `package.json`.

---

## 2. A Metáfora de One Piece
*"O `MemoryUsersRepository` é o tanque de testes do estaleiro da Galley-La em Water 7: antes de jogar o Thousand Sunny no oceano real (banco de dados Drizzle/SQLite), você testa cada peça do casco em água controlada. Se o leme (`RegisterService`) quebrar no tanque, você descobre em milissegundos sem afundar o navio."*

---

## 3. O Ponto Cego / Lição Aprendida
1. **Rejeição Assíncrona no Vitest (`expect(...).rejects`):** Sem `await` antes do `expect(...)`, o teste encerra antes da `Promise` rejeitar. Além disso, `() => { fn() }` com chaves `{ }` e sem `return` devolve `undefined` (causando *Unhandled Rejection*); sem chaves (`() => fn()`), há retorno implícito da `Promise`.
2. **Vitest UI v5 Authentication:** O servidor do `--ui` exige o parâmetro `?token=...` impresso no terminal e que o processo permaneça ativo (sem `Ctrl+C`).

---

## 4. Diagrama Mental do Fluxo

```mermaid
flowchart LR
    TEST["register-service.spec.ts (Vitest)"] -->|"Injeta"| MEM["MemoryUsersRepository (items: User[])"]
    TEST -->|"Instancia"| SVC["RegisterService"]
    SVC -->|"Depende apenas da interface"| REPO["UsersRepository (Contrato)"]
    REPO -.->|"Implementado em teste por"| MEM
    REPO -.->|"Implementado em prod por"| DRZ["DrizzleUsersRepository (SQLite)"]
```

---

## 5. Registro de Verificação
- **Typecheck (`npx tsc --noEmit`):** Passou sem erros em `2026-12-05`.
- **Testes Unitários (`npm test`):** `1 passed (1)` | `3 passed (3)` em `src/services/register-service.spec.ts`.
- **Próximo passo:** Responder à Sabatina Socrática de travessia para liberar a partida rumo a `3_Implementando o SOLID / 5_Implementando casos de uso`.

---

## 6. Registro da Sabatina Socrática

1. **Pergunta (DIP):** Por que o `RegisterService` aceitou o `MemoryUsersRepository` no lugar do `DrizzleUsersRepository` sem alterar uma única linha dentro do `RegisterService`?
   - **Resposta do Aprendiz:** Porque o `RegisterService` não conhece nem depende da implementação concreta do repositório para funcionar (Inversão de Dependência); podemos criar inúmeros repositórios diferentes que o service continuará funcionando igualmente.
   - **Avaliação do Mentor:** Aprovado! Reforçado que ele depende apenas da abstração/contrato (`UsersRepository`), não das implementações concretas.

2. **Pergunta (Isolamento de Testes):** Por que instanciar `new MemoryUsersRepository()` dentro de cada `it(...)` em vez de compartilhar uma única instância no topo do `describe`?
   - **Resposta do Aprendiz:** Cada `it` sobe e derruba seu próprio "banco" em memória para que um teste não interfira no outro.
   - **Avaliação do Mentor:** Aprovado com ajuste conceitual! Corrigida a inversão na explicação: se a instância fosse compartilhada fora dos `it(...)`, os dados **vazariam** de um teste para o outro (ex.: o e-mail criado no teste 1 faria o teste 2 falhar com `UserAlreadyExistisError`).
