# Capítulo 9 — Regras de Check-In (100m & 1/dia), TDD e Fake Timers

**Arco:** Water 7 (SOLID & Testes Unitários)  
**Tema:** Isolamento de Regras de Negócio no Service, `GymsRepository`, TDD e `vi.useFakeTimers()`

---

## 1. Pontos-Chave Consolidados na Sabatina
- **Regra de Negócio Única no Service:** Manter a validação de distância (`MAX_DISTANCE_IN_KILOMETERS = 0.1`) e a trava diária no `CheckInService` garante **SRP**, evita duplicação entre HTTP/CLI/Jobs e permite alterar a regra em um único arquivo com cobertura unitária direta.
- **Tempo como Dependência Controlada:** `vi.useFakeTimers()` + `vi.setSystemTime()` eliminam *flaky tests* causados pelo relógio real do sistema (como viradas de dia às 23:55 -> 00:15). Sempre restaure com `vi.useRealTimers()` no `afterEach`.
- **Red, Green, Refactor:** Escreva o teste que falha (Red), implemente o mínimo para passar (Green) e refine contratos/erros/código (Refactor).

---

## 2. Quadro de Transcrição para o Caderno (1 Página)

```text
+------------------------------------------------------------------------------+
| DATA: 2026-12-24 | ARCO: WATER 7 | CONCEITO: REGRAS DE CHECK-IN & FAKE TIMERS|
+------------------------------------------------------------------------------+
| 1. O PROBLEMA REAL (A DOR)                                                   |
| - Regra no Controller ou Repository duplica codigo e quebra o SRP.           |
| - Testes usando `new Date()` real geram flaky tests na virada de dia/hora.   |
+------------------------------------------------------------------------------+
| 2. A METAFORA DE ONE PIECE                                                   |
| - CheckInService = Cabine do Capitao (concentra as ordens/regras).           |
| - Repository = Casco do Navio (so guarda/busca carga, nao decide rota).      |
| - Fake Timers = Log Pose travado no horario exato do teste.                  |
+------------------------------------------------------------------------------+
| 3. DIAGRAMA DE FLUXO (CHECK-IN & CONTROLE DE TEMPO)                          |
|                                                                              |
|  [ HTTP / CLI / Job ] ---> [ CheckInService ] ---> GymsRepository (findById) |
|                               |      |                                       |
|    (1) Distancia <= 0.1 km <--'      '--> (2) 0 check-in no mesmo dia        |
|                               |                 (dayjs startOf/endOf)        |
|                               v                                              |
|                     CheckInsRepository.create()                              |
|                                                                              |
|  [ Vitest ] beforeEach: vi.useFakeTimers() -> setSystemTime() -> afterEach:  |
|             vi.useRealTimers()  (Zero flaky tests!)                          |
+------------------------------------------------------------------------------+
| 4. LICAO DE SANGUE (GOTCHAS DE ARQUITETURA & TESTES)                         |
| - Mudou regra (100m -> 150m)? Voce deve editar SO o Service e seu .spec.ts.  |
| - Nunca lance `new Error()` generico para regra de negocio: crie DomainError.|
| - Cuidado com borda `00:00:00.000` usando `isAfter/isBefore` exclusivos.     |
+------------------------------------------------------------------------------+
```
