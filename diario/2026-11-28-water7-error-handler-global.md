# Diário de Bordo da Grand Line

**Data:** 2026-11-28  
**Arco Atual:** Water 7 (com defesa de Enies Lobby)  
**Conceito Central:** Handler de Erros Global (`app.setErrorHandler`), `ZodError` no Zod v4 (`z.treeifyError`) e Propagação de Erros (`throw err`)  
**Instrutor:** Silvers Rayleigh  
**Status do Aprendiz:** Em Sabatina de Travessia

---

## 1. O Conceito Técnico no Backend
- **Error Handler Global (`app.setErrorHandler`):** Centraliza o tratamento de erros não capturados (ou relançados) das rotas Fastify em `src/app.ts`.
- **Erros de Validação (`ZodError` -> `400`):** `registerBodySchema.parse(request.body)` fica fora do `try/catch` nos controllers; quando falha, a `ZodError` sobe automaticamente para o `setErrorHandler`, que retorna `400` com `z.treeifyError(error)` (padrão do Zod v4 em substituição ao depreciado `.format()`).
- **Erros de Domínio vs Inesperados:** No `catch` do controller, erros conhecidos de regra de negócio (`UserAlreadyExistisError`) são tratados localmente (`409`); erros desconhecidos são relançados (`throw err`) para não serem engolidos.
- **Observabilidade por Ambiente:** Em `env.NODE_ENV !== 'production'`, imprime o erro completo via `console.error(error)`; em produção, reserva ponto de integração para ferramentas externas (Sentry/DataDog/NewRelic) e devolve `500` genérico sem vazar stack trace para o cliente.

---

## 2. A Metáfora de One Piece
*"O `app.setErrorHandler` é o sistema de comportas estanque do Thousand Sunny contra o Buster Call: se uma falha de validação (`ZodError`) ou um rombo inesperado acontecer em qualquer cabine (controller), a água é desviada para o canal central de drenagem — o cliente recebe um sinal limpo (`400` ou `500`) sem nunca enxergar as entranhas do casco."*

---

## 3. O Ponto Cego / Lição Aprendida
1. Corrigido `reply.send(400).send(...)` para `reply.status(400).send(...)` em `src/app.ts` (`.send(400)` despachava o número `400` como corpo com status `200`).
2. Migrado `error.format()` (depreciado no Zod v4) para `z.treeifyError(error)`.

---

## 4. Diagrama Mental do Fluxo

```mermaid
flowchart TD
    REQ["POST /users"] --> ZOD{"registerBodySchema.parse()"}
    ZOD -->|"Falha"| ERR_H["app.setErrorHandler (src/app.ts)"]
    ZOD -->|"Sucesso"| TRY["try: RegisterService.execute()"]
    TRY -->|"UserAlreadyExistisError"| C409["Controller: 409 Conflict"]
    TRY -->|"Erro inesperado (ex: DB offline)"| THROW["catch: throw err"]
    THROW --> ERR_H
    ERR_H -->|"instanceof ZodError"| R400["400 + z.treeifyError(error)"]
    ERR_H -->|"Outro erro"| R500["500 + log em dev / Sentry em prod"]
```

---

## 5. Registro de Verificação
- **Typecheck (`npx tsc --noEmit`):** Passou sem erros em `2026-11-28`.
- **Próximo passo:** Concluir Sabatina Socrática para liberar autorização de partida ao próximo módulo.
