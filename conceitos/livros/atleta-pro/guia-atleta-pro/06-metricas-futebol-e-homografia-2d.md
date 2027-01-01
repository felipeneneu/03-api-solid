# Capítulo 6 — Motor de Métricas Esportivas e Homografia 2D (Mapa de Calor)

**Objetivo de aprendizado:** Ao final deste capítulo, você será capaz de:
1. Calcular **zonas de velocidade (`Z1–Z5`)**, **sprints com histerese**, **metros por minuto (`m/min`)** e **análise de fadiga** (primeiros 15 min vs. últimos 15 min e 1º vs. 2º tempo).
2. Entender a álgebra linear por trás da **Homografia 2D** ($3 \times 3$) e implementá-la do zero em `src/utils/homography-2d.ts` (sem bibliotecas opacas).
3. Gerar a grade de **Mapa de Calor (`20x12`)** e a **Posição Média** do jogador em qualquer quadra/campo, validando tudo com testes unitários no Vitest.

**Pré-requisitos:** Capítulo 5 do Guia Prático.

---

## 6.1 A Dor Real: Coordenadas Geográficas Tortas vs. Prancheta Tática Reta

Um campo de Society no seu bairro quase nunca está alinhado perfeitamente ao Norte geográfico (0°). Ele pode estar inclinado a 38°, 112° ou 245°. Se você apenas normalizar `(lat - minLat) / (maxLat - minLat)`, um campo inclinado vira um **losango distorcido** onde o jogador aparece correndo fora das linhas!

> 🧠 **Conceito — A Metáfora do Haki da Observação (Novo Mundo):**
> Com o Haki da Observação avançado, você não vê apenas pontos soltos — você enxerga **intensidade** (`Z1–Z5`), **desgaste físico** (fadiga nos últimos 15 minutos) e a **projeção tática exata** de onde o jogador dominou a arena (Mapa de Calor 2D alinhado aos 4 cantos).

---

## 6.2 Zonas de Velocidade (`Z1–Z5`), Sprints com Histerese e Fadiga

Antes de codar, observe duas armadilhas de domínio:
1. **Histerese nos Sprints:** Se o limiar de sprint for `>= 21 km/h` e a velocidade oscilar `21.1 → 20.8 → 21.2 km/h` em 3 segundos, uma regra ingênua contaria **2 sprints** para a mesma arrancada! Com histerese, o sprint **inicia** em `>= 21 km/h` e só **termina** quando cai abaixo de `18 km/h`.
2. **Fadiga:** Comparamos `m/min` dos **primeiros 15 minutos** contra os **últimos 15 minutos** (além de 1º tempo vs. 2º tempo).

```ts
// src/utils/football-analytics.ts
import { getDistanceBetweenCoordinatesInMeters } from './get-distance-between-coordinates.js'
import type { GpsSample } from './kalman-gps-filter.js'

export interface SpeedZonesMeters {
  Z1_walk: number // < 7 km/h
  Z2_jog: number // 7 - 12 km/h
  Z3_run: number // 12 - 17 km/h
  Z4_high: number // 17 - 21 km/h
  Z5_sprint: number // >= 21 km/h
}

export interface FootballMetricsResult {
  totalMeters: number
  metersPerMinute: number
  sprints: number
  zones: SpeedZonesMeters
  fatigueDropPercent: number | null
}

function computeWindowMetersPerMinute(
  samples: GpsSample[],
  startMs: number,
  endMs: number,
): number {
  const windowSamples = samples.filter((s) => {
    const t = new Date(s.timestamp).getTime()
    return t >= startMs && t <= endMs
  })
  if (windowSamples.length < 2) return 0

  let meters = 0
  for (let i = 1; i < windowSamples.length; i++) {
    const prev = windowSamples[i - 1]!
    const curr = windowSamples[i]!
    meters += getDistanceBetweenCoordinatesInMeters(
      { latitude: prev.lat, longitude: prev.lng },
      { latitude: curr.lat, longitude: curr.lng },
    )
  }

  const minutes = (endMs - startMs) / 60_000
  return minutes > 0 ? meters / minutes : 0
}

export function computeFootballMetrics(
  samples: GpsSample[],
): FootballMetricsResult {
  const zones: SpeedZonesMeters = {
    Z1_walk: 0,
    Z2_jog: 0,
    Z3_run: 0,
    Z4_high: 0,
    Z5_sprint: 0,
  }

  if (samples.length < 2) {
    return {
      totalMeters: 0,
      metersPerMinute: 0,
      sprints: 0,
      zones,
      fatigueDropPercent: null,
    }
  }

  let totalMeters = 0
  let sprints = 0
  let inSprint = false

  for (let i = 1; i < samples.length; i++) {
    const prev = samples[i - 1]!
    const curr = samples[i]!
    const dtSeconds =
      (new Date(curr.timestamp).getTime() - new Date(prev.timestamp).getTime()) /
      1000
    if (dtSeconds <= 0) continue

    const dist = getDistanceBetweenCoordinatesInMeters(
      { latitude: prev.lat, longitude: prev.lng },
      { latitude: curr.lat, longitude: curr.lng },
    )
    const speedKmh = (dist / dtSeconds) * 3.6
    totalMeters += dist

    if (speedKmh < 7) zones.Z1_walk += dist
    else if (speedKmh < 12) zones.Z2_jog += dist
    else if (speedKmh < 17) zones.Z3_run += dist
    else if (speedKmh < 21) zones.Z4_high += dist
    else zones.Z5_sprint += dist

    // Histerese evita contar oscilações de 1s como múltiplos sprints
    if (speedKmh >= 21 && !inSprint) {
      sprints++
      inSprint = true
    } else if (speedKmh < 18) {
      inSprint = false
    }
  }

  const firstMs = new Date(samples[0]!.timestamp).getTime()
  const lastMs = new Date(samples[samples.length - 1]!.timestamp).getTime()
  const totalMinutes = (lastMs - firstMs) / 60_000
  const metersPerMinute = totalMinutes > 0 ? totalMeters / totalMinutes : 0

  // Análise de fadiga: primeiros 15 min vs. últimos 15 min (se jogo >= 30 min)
  let fatigueDropPercent: number | null = null
  const fifteenMinMs = 15 * 60_000
  if (lastMs - firstMs >= fifteenMinMs * 2) {
    const startPace = computeWindowMetersPerMinute(
      samples,
      firstMs,
      firstMs + fifteenMinMs,
    )
    const endPace = computeWindowMetersPerMinute(
      samples,
      lastMs - fifteenMinMs,
      lastMs,
    )
    if (startPace > 0) {
      fatigueDropPercent = Number(
        (((endPace - startPace) / startPace) * 100).toFixed(1),
      )
    }
  }

  return {
    totalMeters: Math.round(totalMeters),
    metersPerMinute: Number(metersPerMinute.toFixed(1)),
    sprints,
    zones: {
      Z1_walk: Math.round(zones.Z1_walk),
      Z2_jog: Math.round(zones.Z2_jog),
      Z3_run: Math.round(zones.Z3_run),
      Z4_high: Math.round(zones.Z4_high),
      Z5_sprint: Math.round(zones.Z5_sprint),
    },
    fatigueDropPercent,
  }
}
```

---

## 6.3 Homografia 2D e Mapa de Calor (`src/utils/homography-2d.ts`)

Dado um quadrilátero qualquer no mundo real (os 4 cantos do campo `TL, TR, BR, BL` em `(lng, lat)`), queremos mapear qualquer ponto $(x, y)$ para a prancheta normalizada $(u, v) \in [0, 1]^2$:
$$u = \frac{h_0 x + h_1 y + h_2}{h_6 x + h_7 y + 1}, \quad v = \frac{h_3 x + h_4 y + h_5}{h_6 x + h_7 y + 1}$$

Como são **8 incógnitas** ($h_0 \dots h_7$) e **4 cantos** (cada canto gera 2 equações: uma para $u$ e uma para $v$), resolvemos um sistema linear $8 \times 8$ exato via **Eliminação Gaussiana com pivoteamento parcial**:

```ts
// src/utils/homography-2d.ts
export interface Point2D {
  x: number // longitude
  y: number // latitude
}

export function createHomographyProjector(
  corners: [Point2D, Point2D, Point2D, Point2D],
) {
  const dst: [Point2D, Point2D, Point2D, Point2D] = [
    { x: 0, y: 0 }, // Top-Left
    { x: 1, y: 0 }, // Top-Right
    { x: 1, y: 1 }, // Bottom-Right
    { x: 0, y: 1 }, // Bottom-Left
  ]

  const A: number[][] = []
  const b: number[] = []

  for (let i = 0; i < 4; i++) {
    const s = corners[i]!
    const d = dst[i]!
    A.push([s.x, s.y, 1, 0, 0, 0, -d.x * s.x, -d.x * s.y])
    b.push(d.x)
    A.push([0, 0, 0, s.x, s.y, 1, -d.y * s.x, -d.y * s.y])
    b.push(d.y)
  }

  const h = solveLinearSystem(A, b)

  return (point: Point2D): Point2D => {
    const denom = h[6]! * point.x + h[7]! * point.y + 1
    return {
      x: (h[0]! * point.x + h[1]! * point.y + h[2]!) / denom,
      y: (h[3]! * point.x + h[4]! * point.y + h[5]!) / denom,
    }
  }
}

function solveLinearSystem(A: number[][], b: number[]): number[] {
  const n = b.length
  for (let i = 0; i < n; i++) {
    let maxRow = i
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(A[k]![i]!) > Math.abs(A[maxRow]![i]!)) maxRow = k
    }
    ;[A[i], A[maxRow]] = [A[maxRow]!, A[i]!]
    ;[b[i], b[maxRow]] = [b[maxRow]!, b[i]!]

    const pivot = A[i]![i]!
    if (Math.abs(pivot) < 1e-12) {
      throw new Error('Degenerate pitch corners: cannot solve homography.')
    }

    for (let k = i + 1; k < n; k++) {
      const factor = A[k]![i]! / pivot
      b[k]! -= factor * b[i]!
      for (let j = i; j < n; j++) {
        A[k]![j]! -= factor * A[i]![j]!
      }
    }
  }

  const x = new Array<number>(n).fill(0)
  for (let i = n - 1; i >= 0; i--) {
    let sum = b[i]!
    for (let j = i + 1; j < n; j++) {
      sum -= A[i]![j]! * x[j]!
    }
    x[i] = sum / A[i]![i]!
  }
  return x
}

export function generateHeatmapAndAveragePosition(
  projectedPoints: Point2D[],
  cols = 20,
  rows = 12,
) {
  const grid = Array.from({ length: rows }, () =>
    new Array<number>(cols).fill(0),
  )

  let sumX = 0
  let sumY = 0
  let insideCount = 0

  for (const p of projectedPoints) {
    if (p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) continue

    const col = Math.min(cols - 1, Math.floor(p.x * cols))
    const row = Math.min(rows - 1, Math.floor(p.y * rows))
    grid[row]![col]! += 1

    sumX += p.x
    sumY += p.y
    insideCount++
  }

  const averagePosition =
    insideCount > 0
      ? {
          u: Number((sumX / insideCount).toFixed(3)),
          v: Number((sumY / insideCount).toFixed(3)),
        }
      : null

  return { grid, averagePosition }
}
```

---

## 6.4 Laboratório Prático (Exercícios)

1. **[Fácil]** Escreva um teste em `src/utils/homography-2d.spec.ts` passando 4 cantos rotacionados e verificando que o centro geográfico dos 4 cantos projeta perto de `(0.5, 0.5)`.
2. **[Médio]** Teste `computeFootballMetrics` simulando uma aceleração que oscila `21.5 → 20.5 → 21.3 km/h` e confirme que a histerese conta apenas `1` sprint.
3. **[Difícil]** Implemente um `AnalyzeFootballMatchService` que carrega o `PitchTemplate` pelo `pitchId`, sanitiza os pontos com Kalman, calcula `computeFootballMetrics` e gera o Mapa de Calor + Posição Média.

---

## 6.5 Armadilhas Comuns

- ❌ **Passar 4 cantos colineares (em linha reta):** A matriz fica singular (`pivot ≈ 0`). Sempre valide que os 4 cantos formam um polígono com área positiva.
- ❌ **Não descartar pontos fora de `[0, 1]` no Mapa de Calor:** Causa `IndexOutOfBounds` quando o jogador vai buscar a bola fora da quadra.

---

## 6.6 Quadro de Transcrição para o Caderno (1 Página)

```text
+-----------------------------------------------------------------------------+
| DATA: ____/____/______   ARCO: Novo Mundo   CAP. 6 (Guia): Metricas & 2D    |
+-----------------------------------------------------------------------------+
| 1. A DOR REAL:                                                              |
|    Campos tem inclinacao arbitraria; sem Homografia 2D o mapa de calor      |
|    fica torto e sem histerese os sprints sao contados em duplicidade.       |
|                                                                             |
| 2. METAFORA DE ONE PIECE:                                                   |
|    Haki da Observacao: revela Z1-Z5, fadiga (15m vs 15m) e projeta a arena  |
|    inclinada para uma prancheta tatica reta 20x12.                          |
|                                                                             |
| 3. FLUXO ANALITICO:                                                         |
|    [GPS Limpo] ---> [Zonas Z1-Z5 + Sprints (histerese) + Fadiga]            |
|          |                                                                  |
|          +--(Homografia 3x3)--> [(u,v) em [0..1]] ---> [Heatmap + Pos.Media]|
|                                                                             |
| 4. LICAO DE SANGUE (GOTCHA):                                                |
|    Sempre ignore pontos fora de [0, 1] no grid e trate pivot ~ 0 caso       |
|    os 4 cantos informados sejam degenerados/colineares!                     |
+-----------------------------------------------------------------------------+
```

---

## 6.7 Resumo (TL;DR)
- **Histerese** (`>= 21 km/h` entra, `< 18 km/h` sai) evita inflar contagem de sprints.
- **Fadiga** compara `m/min` dos primeiros 15 min vs. últimos 15 min.
- **Homografia 2D** resolve um sistema $8 \times 8$ em TypeScript puro para projetar qualquer campo em `[0..1, 0..1]`.
