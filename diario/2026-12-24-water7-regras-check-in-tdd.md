# Diário de Bordo da Grand Line

**Data:** 2026-12-24  
**Arco Atual:** Water 7 (SOLID, Casos de Uso & Testes Unitários)  
**Conceito Central:** Regras de Negócio no `CheckInService` (100m & 1/dia), `GymsRepository`, TDD & `vi.useFakeTimers()`  
**Instrutor:** Silvers Rayleigh  
**Status do Aprendiz:** Aprovado na Sabatina Encadeada — Autorizado a Zarpar

---

## 1. O Conceito Técnico no Backend
- **Regra de Negócio no Lugar Certo (`CheckInService`):** A validação de distância máxima (`MAX_DISTANCE_IN_KILOMETERS = 0.1`, via `getDistanceBetweenCoordinates`) e a trava de 1 check-in por dia (`findByUserIdOnDate`) vivem exclusivamente no Service.
  - **Por que não no Controller?** Porque outros pontos de entrada (jobs agendados, CLI, filas, workers) não passam pelo Controller HTTP — colocar regra lá gera duplicação e brechas.
  - **Por que não no Repository?** Porque o Repository só persiste e consulta dados. Misturar regra de negócio nele viola o **SRP (Single Responsibility Principle)**.
- **Testes Determinísticos com `vi.useFakeTimers()`:** Sem controle do relógio, testes dependentes de data/hora viram *flaky tests* (passam às 14h e quebram na virada da meia-noite, como 23:55 -> 00:15). Com `vi.useFakeTimers()` e `vi.setSystemTime()`, o tempo vira uma entrada controlada do teste.
- **TDD (Red, Green, Refactor):** Ciclo aplicado no `check-in-service.spec.ts`, validando: check-in simples, bloqueio no mesmo dia, permissão em dias diferentes e bloqueio por distância acima de 100m (**4 arquivos / 12 testes passando**).

---

## 2. A Metáfora de One Piece
*"Deixar regra de negócio no Controller ou no Repository é como deixar o Franky decidir a rota do navio enquanto o Luffy opera os canhões: se o mar mudar (de 100m para 150m), você vai ter que reformar o casco inteiro em vez de dar uma única ordem na cabine do Capitão (`CheckInService`). E testar sem `vi.useFakeTimers()` é navegar sem Log Pose: o seu navio funciona de dia, mas afunda quando bate meia-noite."*

---

## 3. Pontos de Atenção para as Próximas Ilhas
1. **Erros de Domínio Específicos:** Trocar os `new Error(...)` genéricos em `CheckInService` (distância máxima e limite diário) por classes de erro de domínio (ex.: `MaxDistanceError`, `MaxNumberOfCheckInsError`) para que o `setErrorHandler` global devolva o status HTTP adequado (`400`) em vez de `500`.
2. **Limpeza de Contratos:** Remover `import type { gymTable }` não utilizado e a interface `CreateUserInput` perdida em `src/repositories/gym-repository.ts`.
3. **Borda de Meia-Noite no In-Memory:** Avaliar `!checkInDate.isBefore(startOfTheDay) && !checkInDate.isAfter(endOfTheDay)` (inclusivo) em `MemoryCheckInsRepository.findByUserIdOnDate` para não perder o milissegundo exato `00:00:00.000`.

---

## 4. Diagrama Mental do Fluxo

```mermaid
flowchart LR
    HTTP["Controller / Job / CLI"] -->|"Delega"| SVC["CheckInService (Regra de 100m + 1/dia)"]
    SVC -->|"findById(gymId)"| GYM["GymsRepository"]
    SVC -->|"getDistanceBetweenCoordinates"| GEO["Utils Geográfico"]
    SVC -->|"findByUserIdOnDate / create"| CHK["CheckInsRepository"]
    TEST["Vitest (vi.useFakeTimers)"] -->|"Controla o relógio"| SVC
```
