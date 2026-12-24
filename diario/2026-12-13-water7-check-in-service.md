# Diário de Bordo da Grand Line

**Data:** 2026-12-13  
**Arco Atual:** Water 7 (SOLID, Casos de Uso & Testes Unitários)  
**Conceito Central:** `CheckInService`, `CheckInsRepository`, `MemoryCheckInsRepository`, `import` vs `import type` em Runtime e Contratos Opcionais  
**Instrutor:** Silvers Rayleigh  
**Status do Aprendiz:** Aprovado na Sabatina Instantânea — Autorizado a Zarpar

---

## 1. O Conceito Técnico no Backend
- **Caso de Uso (`CheckInService`):** Orquestra a criação de um check-in recebendo `userId` e `gymId` e delegando a persistência para a abstração `CheckInsRepository`.
- **Contrato de Entrada (`CheckInInput`):** Ajuste de `validated_at?: Date | null` como campo opcional na interface de criação, pois o check-in nasce sem validação e só é validado em momento posterior.
- **Armadilha de `import type` (Runtime vs Compile-time):** O TypeScript apaga declarações `import type` na transpilação para JavaScript. Usar `import type` para classes instanciadas com `new` (`MemoryCheckInsRepository`, `CheckInService`) provoca `ReferenceError: ... is not defined` em tempo de execução no Vitest.
- **Asserções Síncronas vs Assíncronas:** `await sut.execute(...)` resolve a `Promise` antes da asserção; logo, `expect(checkIn.id).toEqual(expect.any(String))` é síncrono e dispensa `await` (reservado para matchers como `rejects` / `resolves`).
- **Testes Unitários:** Suíte `check-in-service.spec.ts` passando (`1/1`), somando **9/9 testes passando** no Vitest (`4/4` arquivos).

---

## 2. A Metáfora de One Piece
*"Usar `import type` para tentar dar `new` em uma classe é como tentar navegar até a Ilha dos Tritões usando apenas a planta do Thousand Sunny desenhada no papel: na hora de cair na água (runtime), a madeira da Árvore Adam simplesmente não existe! Já deixar `validated_at` opcional na criação é respeitar o ciclo do combate: o marinheiro primeiro atraca no porto (`created_at`), e só depois o fiscal valida a entrada (`validated_at`)."*

---

## 3. Pontos de Atenção para as Próximas Ilhas
1. **Regras de Negócio do Check-in:** Nas próximas aulas de Water 7, o `CheckInService` receberá regras críticas (não permitir 2 check-ins no mesmo dia, distância máxima até a academia usando `GymsRepository` e cálculo geográfico, e `vi.useFakeTimers()` nos testes).
2. **Limpeza no `CheckInService`:** Como `validated_at?: Date | null` agora é opcional em `CheckInInput`, o `CheckInService` nem precisa mais enviar `validated_at: null` explicitamente se preferir delegar o default ao repositório.

---

## 4. Diagrama Mental do Fluxo

```mermaid
flowchart LR
    SPEC["check-in-service.spec.ts (import real)"] -->|"new"| MEM["MemoryCheckInsRepository"]
    SPEC -->|"new"| SVC["CheckInService"]
    SVC -->|"create({ user_id, gym_id })"| REPO["CheckInsRepository (Contrato)"]
    REPO -.->|"Implementado em teste por"| MEM
```
