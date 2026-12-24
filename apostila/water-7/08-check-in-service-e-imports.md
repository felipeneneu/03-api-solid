# Capítulo 8 — Check-In Service, `import type` vs Runtime & Contratos Opcionais

**Arco:** Water 7 (SOLID & Testes Unitários)  
**Tema:** `CheckInService`, `CheckInsRepository`, `MemoryCheckInsRepository`, `import type` em runtime e asserções síncronas

---

## 1. Pontos-Chave Consolidados na Sabatina
- **`import type` desaparece no JavaScript:** Só use `import type` para interfaces, types e assinaturas usadas apenas em checagem estática. Qualquer classe instanciada com `new` precisa de `import` normal para existir em runtime.
- **Contratos de Entrada Limpos (`CheckInInput`):** Campos que não existem no nascimento da entidade (como `validated_at`) devem ser opcionais (`validated_at?: Date | null`) no input de criação, evitando acoplar o Service a detalhes de colunas nulas.
- **`await` no lugar certo:** `await` resolve a `Promise` da chamada `sut.execute(...)`. O `expect(checkIn.id).toEqual(...)` já recebe o valor resolvido e roda de forma síncrona (diferente de `await expect(promise).rejects...`).

---

## 2. Quadro de Transcrição para o Caderno (1 Página)

```text
+------------------------------------------------------------------------------+
| DATA: 2026-12-13 | ARCO: WATER 7 | CONCEITO: CHECK-IN SERVICE & IMPORT TYPE  |
+------------------------------------------------------------------------------+
| 1. O PROBLEMA REAL (A DOR)                                                   |
| - Auto-import com `import type` em classes gera ReferenceError em runtime.   |
| - Input de criacao com campos futuros obrigatorios polui o Service com null. |
+------------------------------------------------------------------------------+
| 2. A METAFORA DE ONE PIECE                                                   |
| - `import type` = planta no papel (some ao navegar).                         |
| - `import` real = madeira da Arvore Adam (existe na agua / runtime).         |
+------------------------------------------------------------------------------+
| 3. DIAGRAMA DE FLUXO (COMPILE-TIME vs RUNTIME NO TESTE UNITARIO)             |
|                                                                              |
|  TypeScript (.ts)               Transpilacao (Vitest/Node)     Runtime       |
|  ----------------               --------------------------     -------       |
|  import type { Repo }   ------> (APAGADO do JS gerado!) -----> ReferenceError|
|  import { Repo }        ------> import { Repo }         -----> new Repo() OK |
|                                                                              |
|  [ check-in-service.spec.ts ] --> await sut.execute({ userId, gymId })       |
|                                     '-- expect(checkIn.id).toEqual(...)      |
+------------------------------------------------------------------------------+
| 4. LICAO DE SANGUE (GOTCHAS DE TYPESCRIPT & TESTES)                          |
| - Se tem `new Classe()`, NUNCA use `import type { Classe }`.                 |
| - Campos que nascem depois (validated_at) ficam opcionais (`?:`) no Input.   |
| - `await` vai na Promise (`sut.execute` ou `expect().rejects`), nao no valor.|
+------------------------------------------------------------------------------+
```
