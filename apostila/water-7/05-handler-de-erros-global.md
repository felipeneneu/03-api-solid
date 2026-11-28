# Capítulo 5 — Handler de Erros Global no Fastify + Zod v4

**Arco:** Water 7 (Blindagem de Aplicação)  
**Tema:** Centralização de Erros, `ZodError` (`z.treeifyError`) e Observabilidade  

---

## 1. O Fluxo de Erros em Camadas

Em vez de repetir tratamento de `ZodError` e `500` em todo controller:

1. **Validação na entrada (`controller`):** `schema.parse(request.body)` fica **fora** do `try/catch`. Se falhar, a `ZodError` sobe direto para o `app.setErrorHandler`.
2. **Erro de domínio (`controller`):** Dentro do `try/catch`, apenas erros conhecidos de negócio (`instanceof UserAlreadyExistisError`) viram respostas específicas (`409`). Qualquer outro erro faz **`throw err`** para subir ao handler global.
3. **Handler Global (`src/app.ts`):**
   - `error instanceof ZodError` → `reply.status(400).send({ message: 'Validation error', issues: z.treeifyError(error) })`
   - Erro inesperado → loga `console.error(error)` se `env.NODE_ENV !== 'production'` (ou envia para Sentry/DataDog em produção) e retorna `500` genérico (`{ message: 'Internal server error.' }`), **sem vazar stack trace para o cliente**.

---

## 2. Quadro de Transcrição para o Caderno (1 Página)

```text
+------------------------------------------------------------------------------+
| DATA: 2026-11-28 | ARCO: WATER 7 | CONCEITO: GLOBAL ERROR HANDLER (FASTIFY)  |
+------------------------------------------------------------------------------+
| 1. O PROBLEMA REAL (A DOR)                                                   |
| - Tratar ZodError e erro 500 dentro de cada rota gera codigo duplicado.      |
| - Engolir erro inesperado no catch oculta bugs criticos (ex: banco caiu).    |
| - Retornar error.message/stack em producao vaza detalhes internos do servidor.|
+------------------------------------------------------------------------------+
| 2. A METAFORA DE ONE PIECE                                                   |
| - app.setErrorHandler e o sistema de comportas do Thousand Sunny:            |
|   se um rombo acontece em qualquer rota, o erro sobe para o canal central,   |
|   registra no diario do engenheiro (log) e responde 400 ou 500 ao cliente.   |
+------------------------------------------------------------------------------+
| 3. DIAGRAMA DE FLUXO (SUBIDA DE ERROS)                                       |
|                                                                              |
|  [ Zod .parse() falha ] ------------------------\                            |
|                                                  v                           |
|  [ Controller catch ] --(UserAlreadyExists)--> [ 409 Conflict ]              |
|         |                                        ^                           |
|         +--(throw err: erro desconhecido)------->|                           |
|                                                  v                           |
|                                       [ app.setErrorHandler ]                |
|                                         |-- ZodError --> 400 + treeifyError  |
|                                         +-- Outro -----> Log(dev) + 500      |
+------------------------------------------------------------------------------+
| 4. LICAO DE SANGUE (GOTCHA DE ENTREVISTA + FASTIFY + ZOD V4)                 |
| - NUNCA confundir reply.send(400) com reply.status(400).send(...)!           |
|   send(400) envia "400" como body com status HTTP 200.                       |
| - No Zod v4, error.format() foi depreciado: use z.treeifyError(error).       |
+------------------------------------------------------------------------------+
```
