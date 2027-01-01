# Capítulo 4 — Modo Futebol Pro na API (`RF04`–`RF08`)

**Objetivo de aprendizado:** Ao final deste capítulo, você será capaz de:
1. Modelar espaços esportivos (`futsal`, `society`, `field`) e **templates de 4 cantos** no Drizzle ORM (`src/db/schemas/pitch.ts`).
2. Implementar a **Fórmula de Haversine** em `src/utils/get-distance-between-coordinates.ts` (seguindo o padrão exato deste repositório) para detectar campos salvos a menos de `100 metros` (`RF06`).
3. Estruturar o `FindNearbyPitchesService`, `CreatePitchService`, repositórios, controllers e testes unitários no Vitest, além do contrato de ingestão de **GPS `~1s` + Acelerômetro + Períodos de Partida** (`RF07`–`RF08`).

**Pré-requisitos:** Capítulo 3 do Guia Prático.

---

## 4.1 A Dor Real: A Geometria da Terra Não é Plana

Quando um jogador abre o app perto da quadra onde joga toda terça-feira (`RF06`), o backend precisa responder em milissegundos: *"Você está a 35 metros da Arena Central — deseja usar a calibração salva?"*.
Um erro clássico é calcular distância subtraindo `lat1 - lat2` como se a Terra fosse um papel plano. Perto do Equador `1°` de longitude vale `~111 km`, mas no Sul do Brasil vale `~96 km`! Para distâncias de `100m` em qualquer lugar do planeta, usamos a **Fórmula de Haversine**.

> 🧠 **Conceito — A Metáfora das Cartas Náuticas (Alabasta):**
> Depois que a Nami mapeia os 4 cantos de uma ilha uma vez, o bando nunca mais perde tempo medindo a costa do zero. Salvar o `PitchTemplate` no SQLite e reconhecê-lo automaticamente a `< 100m` transforma a experiência de campo.

---

## 4.2 A Fórmula de Haversine (`src/utils/get-distance-between-coordinates.ts`)

```ts
// src/utils/get-distance-between-coordinates.ts
export interface Coordinate {
  latitude: number
  longitude: number
}

const EARTH_RADIUS_METERS = 6_371_000

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

export function getDistanceBetweenCoordinatesInMeters(
  from: Coordinate,
  to: Coordinate,
): number {
  if (from.latitude === to.latitude && from.longitude === to.longitude) {
    return 0
  }

  const dLat = toRadians(to.latitude - from.latitude)
  const dLng = toRadians(to.longitude - from.longitude)

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(dLng / 2) ** 2

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return EARTH_RADIUS_METERS * c
}
```

---

## 4.3 Schema, Repository e Service de Campos (`RF04`–`RF06`)

### 4.3.1 `src/db/schemas/pitch.ts`

```ts
// src/db/schemas/pitch.ts
import { real, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const pitches = sqliteTable('pitches', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  type: text('type', { enum: ['futsal', 'society', 'field'] }).notNull(),
  centerLat: real('center_lat').notNull(),
  centerLng: real('center_lng').notNull(),
  // Armazena os 4 cantos ordenados no sentido horário: [TL, TR, BR, BL]
  cornersJson: text('corners_json').notNull(),
  createdAt: text('created_at').notNull(),
})
```

> 🔧 **Na prática:** Por que armazenamos `centerLat` e `centerLng` além de `cornersJson`? Para que a busca de proximidade possa fazer um pré-filtro rápido por caixa delimitadora (*Bounding Box*) no SQLite sem precisar dar `JSON.parse` em milhares de campos!

### 4.3.2 `src/services/find-nearby-pitches-service.ts`

```ts
// src/services/find-nearby-pitches-service.ts
import type { PitchesRepository } from '@/repositories/pitches-repository.js'
import { getDistanceBetweenCoordinatesInMeters } from '@/utils/get-distance-between-coordinates.js'

interface FindNearbyPitchesRequest {
  latitude: number
  longitude: number
  radiusMeters?: number
}

export class FindNearbyPitchesService {
  constructor(private pitchesRepository: PitchesRepository) {}

  async execute({
    latitude,
    longitude,
    radiusMeters = 100,
  }: FindNearbyPitchesRequest) {
    const allPitches = await this.pitchesRepository.findManyNearby({
      latitude,
      longitude,
    })

    const nearby = allPitches
      .map((pitch) => ({
        ...pitch,
        distanceMeters: Math.round(
          getDistanceBetweenCoordinatesInMeters(
            { latitude, longitude },
            { latitude: pitch.centerLat, longitude: pitch.centerLng },
          ),
        ),
      }))
      .filter((pitch) => pitch.distanceMeters <= radiusMeters)
      .sort((a, b) => a.distanceMeters - b.distanceMeters)

    return { pitches: nearby }
  }
}
```

---

## 4.4 Contrato de Ingestão de Partida (`RF07`–`RF08`)

No modo `'football'`, o payload sincronizado traz os períodos da partida e as duas séries temporais:

```ts
// Trecho do contrato Zod para modo 'football'
export const footballPayloadSchema = z.object({
  mode: z.literal('football'),
  clientActivityId: z.uuid(),
  athleteId: z.string().min(1),
  pitchId: z.string().min(1),
  startedAt: z.string(),
  durationSeconds: z.number().int().positive(),
  periods: z
    .array(
      z.object({
        label: z.enum(['first_half', 'halftime', 'second_half']),
        startedAt: z.string(),
        endedAt: z.string(),
      }),
    )
    .min(1),
  gpsSamples: z.array(gpsSampleSchema).min(2),
  accelSamples: z
    .array(
      z.object({
        timestamp: z.string(),
        x: z.number(),
        y: z.number(),
        z: z.number(),
      }),
    )
    .default([]),
})
```

---

## 4.5 Laboratório Prático (Exercícios)

1. **[Fácil]** Teste `getDistanceBetweenCoordinatesInMeters` no Vitest com dois pontos idênticos (`0m`) e dois pontos distantes ~80m.
2. **[Médio]** Implemente `MemoryPitchesRepository` e `find-nearby-pitches-service.spec.ts` criando um campo a 40m e outro a 500m, confirmando que apenas o de 40m é sugerido.
3. **[Difícil]** Crie o `CreatePitchService` que recebe os 4 cantos, calcula automaticamente o centróide (`centerLat`, `centerLng`) e persiste no repositório.

---

## 4.6 Armadilhas Comuns

- ❌ **Salvar os 4 cantos em ordem aleatória:** Se o usuário marcar em "Z" em vez de sentido horário (`TL → TR → BR → BL`), a Homografia 2D do Capítulo 6 dobra o campo ao meio!
- ❌ **Misturar `latitude`/`longitude` com `x`/`y`:** Sempre nomeie explicitamente `latitude` e `longitude` nos tipos.

---

## 4.7 Quadro de Transcrição para o Caderno (1 Página)

```text
+-----------------------------------------------------------------------------+
| DATA: ____/____/______   ARCO: Alabasta   CAP. 4 (Guia): Futebol Pro API    |
+-----------------------------------------------------------------------------+
| 1. A DOR REAL:                                                              |
|    Recalibrar 4 cantos todo jogo atrasa o atleta e distancia plana em graus |
|    distorce medidas em metros.                                              |
|                                                                             |
| 2. METAFORA DE ONE PIECE:                                                   |
|    Cartas Nauticas da Nami: salvo no SQLite uma vez, o campo e sugerido     |
|    automaticamente via Haversine sempre que o atleta chegar a <= 100m.      |
|                                                                             |
| 3. CONTRATO DE FUTEBOL PRO:                                                 |
|    [Pitch (4 cantos horarios + centro)] <--- (Haversine <= 100m)            |
|    [Partida: periods (1o/2o tempo) + gpsSamples (1Hz) + accel (x,y,z)]      |
|                                                                             |
| 4. LICAO DE SANGUE (GOTCHA):                                                |
|    Salve centerLat/centerLng pre-calculados e garanta ordem horaria dos     |
|    4 cantos para a Homografia 2D nao inverter o mapa!                       |
+-----------------------------------------------------------------------------+
```

---

## 4.8 Resumo (TL;DR)
- **Haversine** garante precisão métrica em qualquer latitude do planeta.
- Pré-calcular `centerLat`/`centerLng` acelera buscas de campos próximos (`~100m`).
- O contrato `'football'` separa períodos, GPS `~1s` e acelerômetro para análise precisa nos próximos capítulos.
