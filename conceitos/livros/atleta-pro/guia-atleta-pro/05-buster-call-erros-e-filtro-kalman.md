# Capítulo 5 — O Buster Call dos Dados Sujos: Erros Globais, Sanitização e Filtro de Kalman

**Objetivo de aprendizado:** Ao final deste capítulo, você será capaz de:
1. Diagnosticar e eliminar ruídos severos de GPS em celulares simples (`accuracy > 15m` e saltos impossíveis de velocidade).
2. Entender a intuição matemática e implementar um **Filtro de Kalman 1D** em TypeScript puro (`src/utils/kalman-gps-filter.ts`) sem depender de caixas-pretas.
3. Integrar o pipeline de sanitização ao **Worker de Processamento Assíncrono** (`src/services/process-sync-job-service.ts`), atualizando `sync_queue` para `CONCLUIDO` ou `ERRO_TENTAR_NOVAMENTE`.

**Pré-requisitos:** Capítulo 4 do Guia Prático.

---

## 5.1 A Dor Real: O "Teleporte" de 90 km/h Dentro da Quadra

Em campo aberto ou quadra coberta, um celular simples sofre multipercurso de sinal (*multipath*): o GPS marca você na trave esquerda e, 1 segundo depois, marca 35 metros atrás do gol com `accuracy: 42m`. Se você calcular distância e velocidade direto nos dados brutos:
- A distância total da pelada dobra artificialmente;
- Aparecem "sprints" falsos de 120 km/h;
- O mapa de calor fica borrado fora dos limites do campo.

> 🧠 **Conceito — A Metáfora do Buster Call (Enies Lobby):**
> Em Enies Lobby, o navio precisa resistir ao bombardeio pesado da Marinha. Os dados do mundo real são esse bombardeio: sensores ruidosos, pacotes corrompidos e falhas temporárias. Nossa linha de defesa tem 3 escudos:
> 1. **Escudo HTTP:** `setErrorHandler` + `AppError` (já montado no Livro 1);
> 2. **Escudo de Dados:** Descarte de `accuracy > 15m` + filtro físico de velocidade máxima (`> 11.5 m/s`);
> 3. **Escudo Matemático:** **Filtro de Kalman**, que equilibra a confiança entre *"onde eu esperava que você estivesse"* e *"onde o satélite disse que você está"*.

---

## 5.2 Como Funciona o Filtro de Kalman (Sem Mistério)

Pense no Filtro de Kalman como um GPS inteligente com memória. A cada novo ponto medido $z_k$:
1. **Predição:** *"Baseado na estimativa anterior $\hat{x}_{k-1}$, eu acho que você ainda está por aqui, com uma incerteza que cresce um pouco (`processNoise`, $Q$)."*
2. **Ganho de Kalman ($K$):** Calcula um peso entre `0` e `1` comparando a incerteza da predição ($P$) com o ruído da medição do sensor ($R$, `measurementNoise`):
   $$K = \frac{P}{P + R}$$
   - Se o GPS tem muito ruído ($R$ alto), $K$ fica pequeno → o filtro confia mais na trajetória suave do que no salto do satélite.
   - Se o sensor é preciso ($R$ baixo), $K$ fica próximo de `1` → o filtro segue a medição rapidamente.
3. **Atualização:** $\hat{x}_k = \hat{x}_{k-1} + K \cdot (z_k - \hat{x}_{k-1})$.

---

## 5.3 Implementação Completa (`src/utils/kalman-gps-filter.ts`)

Combinamos 3 etapas em um pipeline puro e testável:
1. Descarte de amostras com `accuracy > 15` metros (`RF07`).
2. Descarte de "teleporte" fisicamente impossível em futebol/corrida amadora (`speed > 11.5 m/s` ≈ `41.4 km/h`).
3. Suavização via Kalman 1D independente para `latitude` e `longitude`.

```ts
// src/utils/kalman-gps-filter.ts
import { getDistanceBetweenCoordinatesInMeters } from './get-distance-between-coordinates.js'

export interface GpsSample {
  lat: number
  lng: number
  accuracy: number
  altitude?: number
  timestamp: string
}

class Kalman1D {
  private estimate: number
  private errorEstimate: number

  constructor(
    initialValue: number,
    private readonly processNoise = 1e-5,
    private readonly measurementNoise = 1e-4,
  ) {
    this.estimate = initialValue
    this.errorEstimate = 1
  }

  update(measurement: number, accuracyMeters: number): number {
    // Ajusta o ruído de medição dinamicamente conforme a precisão do GPS
    const dynamicR = this.measurementNoise * Math.max(1, accuracyMeters / 5)
    const predictionError = this.errorEstimate + this.processNoise
    const kalmanGain = predictionError / (predictionError + dynamicR)

    this.estimate = this.estimate + kalmanGain * (measurement - this.estimate)
    this.errorEstimate = (1 - kalmanGain) * predictionError

    return this.estimate
  }
}

const MAX_HUMAN_SPEED_MPS = 11.5 // ~41.4 km/h (acima disso é salto de GPS)

export function sanitizeAndSmoothGpsSamples(samples: GpsSample[]): GpsSample[] {
  // 1. Filtra baixa precisão (RF07) e ordena cronologicamente
  const accurate = samples
    .filter((sample) => sample.accuracy <= 15)
    .sort(
      (a, b) =>
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
    )

  const first = accurate[0]
  if (!first) return []

  // 2. Remove teleportes fisicamente impossíveis
  const physicallyValid: GpsSample[] = [first]
  for (let i = 1; i < accurate.length; i++) {
    const prev = physicallyValid[physicallyValid.length - 1]
    const curr = accurate[i]
    if (!prev || !curr) continue

    const dtSeconds =
      (new Date(curr.timestamp).getTime() - new Date(prev.timestamp).getTime()) /
      1000
    if (dtSeconds <= 0) continue

    const dist = getDistanceBetweenCoordinatesInMeters(
      { latitude: prev.lat, longitude: prev.lng },
      { latitude: curr.lat, longitude: curr.lng },
    )

    if (dist / dtSeconds <= MAX_HUMAN_SPEED_MPS) {
      physicallyValid.push(curr)
    }
  }

  // 3. Aplica Filtro de Kalman 1D para suavizar micro-oscilações
  const seed = physicallyValid[0]!
  const latFilter = new Kalman1D(seed.lat)
  const lngFilter = new Kalman1D(seed.lng)

  return physicallyValid.map((sample) => ({
    ...sample,
    lat: latFilter.update(sample.lat, sample.accuracy),
    lng: lngFilter.update(sample.lng, sample.accuracy),
  }))
}
```

> 🔧 **Na prática:** Veja o detalhe de engenharia em `dynamicR`: quando o GPS reporta `accuracy: 14m` (quase no limite), aumentamos automaticamente `measurementNoise`, fazendo o filtro de Kalman confiar mais na trajetória anterior do que naquele ponto suspeito!

---

## 5.4 Integrando ao Worker da Fila (`src/services/process-sync-job-service.ts`)

Quando o worker pega um item `AGUARDANDO_PROCESSAMENTO` da `sync_queue`, ele envolve o processamento em `try/catch` explícito:
- Se der certo → marca `CONCLUIDO`.
- Se falhar (ex.: payload inesperado ou erro temporário) → registra `lastError` e muda o status para `ERRO_TENTAR_NOVAMENTE` **sem apagar `rawPayloadJson`**.

---

## 5.5 Laboratório Prático (Exercícios)

1. **[Fácil]** Crie `src/utils/kalman-gps-filter.spec.ts` enviando 5 pontos válidos e 2 pontos com `accuracy: 25`, verificando que apenas os 5 válidos permanecem.
2. **[Médio]** Adicione no mesmo teste um ponto com `accuracy: 5`, mas a 150 metros de distância em 1 segundo (`150 m/s`), e confirme que o filtro de teleporte o descarta.
3. **[Difícil]** Crie o `ProcessSyncJobService` em `src/services/process-sync-job-service.ts` testando com `MemorySyncQueueRepository` que, ao lançar erro no processamento, o status vira `ERRO_TENTAR_NOVAMENTE` e `attempts` incrementa para `1`.

---

## 5.6 Armadilhas Comuns

- ❌ **Não ordenar amostras por `timestamp` antes de filtrar:** Se dois pacotes chegarem fora de ordem, `dtSeconds` fica negativo ou gigante e quebra o cálculo de velocidade.
- ❌ **Usar `catch (err) {}` vazio no worker:** Engole erros silenciosamente e deixa o registro preso para sempre em `AGUARDANDO_PROCESSAMENTO`.

---

## 5.7 Quadro de Transcrição para o Caderno (1 Página)

```text
+-----------------------------------------------------------------------------+
| DATA: ____/____/______   ARCO: Enies Lobby   CAP. 5 (Guia): Erros & Kalman  |
+-----------------------------------------------------------------------------+
| 1. A DOR REAL:                                                              |
|    GPS barato gera saltos de 30m/s e erros nao tratados viram 500 generico. |
|                                                                             |
| 2. METAFORA DE ONE PIECE:                                                   |
|    Buster Call: 3 escudos protegem o navio — ErrorHandler (HTTP), filtro    |
|    fisico (accuracy <= 15m e <= 11.5m/s) e Filtro de Kalman (suavizacao).   |
|                                                                             |
| 3. PIPELINE DO WORKER:                                                      |
|    [GPS Bruto] -> [accuracy<=15m] -> [<=11.5m/s] -> [Kalman(dynamicR)]      |
|                                                            |                |
|    [ERRO_TENTAR_NOVAMENTE] <---(falha)--- [Worker] ---(ok)-+-> [CONCLUIDO]  |
|                                                                             |
| 4. LICAO DE SANGUE (GOTCHA):                                                |
|    Sempre ordene os pontos por timestamp ANTES de calcular dt e velocidade! |
+-----------------------------------------------------------------------------+
```

---

## 5.8 Resumo (TL;DR)
- **3 camadas de limpeza** (`accuracy <= 15m`, `speed <= 11.5 m/s` e **Kalman 1D**) eliminam ruído sem apagar sprints reais.
- O **Worker Assíncrono** protege `rawPayloadJson` em caso de falha (`ERRO_TENTAR_NOVAMENTE`).
