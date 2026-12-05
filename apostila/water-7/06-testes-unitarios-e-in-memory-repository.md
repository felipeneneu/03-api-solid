# Capítulo 6 — Testes Unitários de Casos de Uso & In-Memory Repository

**Arco:** Water 7 (SOLID & Testabilidade)  
**Tema:** `MemoryUsersRepository`, Vitest, `.rejects` Assíncrono e Cobertura

---

## 1. Por que o DIP (Inversão de Dependência) destrava os Testes Unitários?

Como o `RegisterService` depende apenas da interface `UsersRepository` (e não diretamente do `DrizzleUsersRepository`), nos testes unitários nós trocamos o banco real por um repositório em memória (`MemoryUsersRepository`) que guarda registros em um array `items: User[]`.

Resultado:
- **Velocidade extrema:** 3 testes rodam em ~27ms, sem I/O de disco nem migrations.
- **Isolamento total:** Cada `it(...)` cria sua própria instância de `MemoryUsersRepository` e `RegisterService`, evitando que um teste suje o estado do outro.
- **Testes de Rejeição Assíncrona:** Para validar erros lançados por métodos `async`, use `await expect(promise).rejects.toBeInstanceOf(Erro)` (ou `await expect(() => promise).rejects...` com retorno implícito).

---

## 2. Quadro de Transcrição para o Caderno (1 Página)

```text
+------------------------------------------------------------------------------+
| DATA: 2026-12-05 | ARCO: WATER 7 | CONCEITO: TESTES UNITARIOS & IN-MEMORY    |
+------------------------------------------------------------------------------+
| 1. O PROBLEMA REAL (A DOR)                                                   |
| - Testar regras de negocio direto no banco real e lento e acoplado.          |
| - Se o teste quebra porque o banco caiu, voce nao sabe se falhou a regra     |
|   de negocio ou a infraestrutura.                                            |
+------------------------------------------------------------------------------+
| 2. A METAFORA DE ONE PIECE                                                   |
| - MemoryUsersRepository e o tanque de testes da Galley-La em Water 7:        |
|   testamos a regra do casco em agua controlada antes de ir ao mar real (DB). |
+------------------------------------------------------------------------------+
| 3. DIAGRAMA DE FLUXO (INJECAO NO TESTE UNITARIO)                             |
|                                                                              |
|  [ register-service.spec.ts ]                                                |
|         |                                                                    |
|         +--> new MemoryUsersRepository()  (array items: User[] em RAM)       |
|         |           |                                                        |
|         |           v (implementa UsersRepository)                           |
|         +--> new RegisterService(usersRepository)                            |
|                     |                                                        |
|                     +--> 1) cria usuario -> user.id (String)                 |
|                     +--> 2) bcrypt compare -> hash valido                    |
|                     +--> 3) email duplicado -> await expect().rejects        |
+------------------------------------------------------------------------------+
| 4. LICAO DE SANGUE (GOTCHA DE TESTE ASSINCRONO NO VITEST)                    |
| - NUNCA esqueca o `await` antes de `expect(...).rejects...`!                 |
| - CUIDADO com `() => { asyncFn() }`: chaves sem `return` devolvem            |
|   `undefined`, gerando Unhandled Rejection fora do expect().                 |
| - Prefira `await expect(asyncFn()).rejects.toBeInstanceOf(...)` ou           |
|   `await expect(() => asyncFn()).rejects...` (sem chaves = retorno implicito)|
+------------------------------------------------------------------------------+
```
