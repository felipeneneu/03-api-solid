# Capítulo 7 — Douglas-Peucker, "IA Fake" (`RF16`–`RF18`), Exportação `.gpx`/`.json`, Dashboard e Vitest

**Objetivo de aprendizado:** Ao final deste capítulo, você será capaz de:
1. Implementar a simplificação geométrica de rotas com o algoritmo de **Douglas-Peucker** (`src/utils/douglas-peucker.ts`) para reduzir milhares de pontos de corrida/caminhada sem perder as curvas reais.
2. Construir o motor determinístico da **"IA Fake"** (`src/services/generate-weekly-report-service.ts`, `RF18`) com regras testáveis usando `vi.useFakeTimers()`.
3. Gerar exportação padrão **`.gpx` (XML 1.1)** e **`.json`**, integrar serviços externos opcionais (geocodificação reversa/clima) com *timeout* curto e fallback offline, e expor os contratos finais do **Dashboard Web Local**.

**Pré-requisitos:** Capítulo 6 do Guia Prático.

---

## 7.1 A Dor Real: Mapas Lentos, Dados Sem Diagnóstico e Travamento Offline

Uma caminhada ou corrida longa gera milhares de coordenadas. Enviar 5.000 pontos crus para o Dashboard desenhar no mapa deixa o navegador lento; e mostrar apenas números isolados (*"18 km na semana"*) sem contexto (*"volume subiu, mas zero treinos de força/mobilidade"*) não orienta o atleta. Além disso, se a geocodificação reversa travar porque o PC está sem internet, o sistema local-first falha na sua promessa central.

> 🧠 **Conceito — A Metáfora de Laugh Tale (O Tesouro Final):**
> Chegar a Laugh Tale significa conectar todas as peças da jornada: rotas comprimidas com inteligência (**Douglas-Peucker**), sabedoria acionável (**IA Fake determinística**), portabilidade aberta (**`.gpx`/`.json`**) e resiliência total mesmo quando o mar externo (Internet) está cortado.

---

## 7.2 Simplificação de Rotas: Douglas-Peucker (`src/utils/douglas-peucker.ts`)

O algoritmo de **Douglas-Peucker** pega o primeiro ponto ($A$) e o último ($B$), encontra o ponto intermediário mais distante perpendicularmente do segmento $\overline{AB}$ e decide:
- Se a distância máxima for $\le \varepsilon$ (tolerância), descarta todos os intermediários (eram quase uma linha reta!).
- Se for $> \varepsilon$, mantém esse ponto de curva e aplica recursivamente nos dois subsegmentos.

```ts
// src/utils/douglas-peucker.ts
export interface RoutePoint {
  lat: number
  lng: number
}

function perpendicularDistance(
  p: RoutePoint,
  a: RoutePoint,
  b: RoutePoint,
): number {
  const dx = b.lng - a.lng
  const dy = b.lat - a.lat

  if (dx === 0 && dy === 0) {
    return Math.hypot(p.lng - a.lng, p.lat - a.lat)
  }

  const num = Math.abs(dy * p.lng - dx * p.lat + b.lng * a.lat - b.lat * a.lng)
  const den = Math.hypot(dy, dx)
  return num / den
}

export function simplifyRoute(
  points: RoutePoint[],
  epsilon = 0.00005, // ~5 metros em graus
): RoutePoint[] {
  if (points.length <= 2) return points

  const first = points[0]!
  const last = points[points.length - 1]!
  let maxDist = 0
  let splitIndex = 0

  for (let i = 1; i < points.length - 1; i++) {
    const dist = perpendicularDistance(points[i]!, first, last)
    if (dist > maxDist) {
      maxDist = dist
      splitIndex = i
    }
  }

  if (maxDist > epsilon) {
    const left = simplifyRoute(points.slice(0, splitIndex + 1), epsilon)
    const right = simplifyRoute(points.slice(splitIndex), epsilon)
    return [...left.slice(0, -1), ...right]
  }

  return [first, last]
}
```

---

## 7.3 Motor Determinístico da "IA Fake" (`RF18`)

Em vez de depender de uma API paga de LLM para gerar relatórios semanais offline, construímos um **motor de regras determinístico** (previsível, explicável e 100% testável):

```ts
// src/services/generate-weekly-report-service.ts
import dayjs from 'dayjs'
import type { ActivitiesRepository } from '@/repositories/activities-repository.js'
import type { AthletesRepository } from '@/repositories/athletes-repository.js'
import { ResourceNotFoundError } from './errors/resource-not-found-error.js'

export class GenerateWeeklyReportService {
  constructor(
    private athletesRepository: AthletesRepository,
    private activitiesRepository: ActivitiesRepository,
  ) {}

  async execute(athleteId: string) {
    const athlete = await this.athletesRepository.findById(athleteId)
    if (!athlete) {
      throw new ResourceNotFoundError('Athlete not found.')
    }

    const sevenDaysAgo = dayjs().subtract(7, 'day')
    const allActivities = await this.activitiesRepository.findManyByAthleteId(
      athleteId,
      1,
    )

    const weekActivities = allActivities.filter((act) =>
      dayjs(act.startedAt).isAfter(sevenDaysAgo),
    )

    const totalDistanceKm =
      weekActivities.reduce((acc, a) => acc + a.distanceMeters, 0) / 1000
    const totalCalories = weekActivities.reduce((acc, a) => acc + a.calories, 0)
    const footballCount = weekActivities.filter(
      (a) => a.mode === 'football',
    ).length
    const workoutCount = weekActivities.filter(
      (a) => a.mode === 'workout',
    ).length

    const recommendations: string[] = [
      `Resumo semanal: ${weekActivities.length} treinos, ${totalDistanceKm.toFixed(1)} km percorridos e ${totalCalories} kcal estimadas.`,
    ]

    if (footballCount >= 2 && workoutCount === 0) {
      recommendations.push(
        'Equilíbrio: alto volume de futebol sem calistenia/mobilidade. Adicione 1 sessão de recuperação pós-jogo.',
      )
    }

    if (weekActivities.length === 0) {
      recommendations.push(
        'Retomada: nenhum treino nos últimos 7 dias. Comece com uma caminhada leve de 20 minutos.',
      )
    }

    return {
      periodStart: sevenDaysAgo.toISOString(),
      periodEnd: new Date().toISOString(),
      totalActivities: weekActivities.length,
      totalDistanceKm: Number(totalDistanceKm.toFixed(2)),
      totalCalories,
      recommendations,
    }
  }
}
```

---

## 7.4 Exportação `.gpx` (`src/utils/gpx-exporter.ts`) e Recursos Online com Fallback

```ts
// src/utils/gpx-exporter.ts
function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export function buildGpxXml(input: {
  name: string
  startedAt: string
  points: Array<{ lat: number; lng: number; altitude?: number; timestamp: string }>
}): string {
  const trackPoints = input.points
    .map((p) => {
      const ele =
        p.altitude !== undefined ? `<ele>${p.altitude}</ele>` : ''
      return `      <trkpt lat="${p.lat}" lon="${p.lng}">${ele}<time>${p.timestamp}</time></trkpt>`
    })
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="AtletaPro-Backend">
  <trk>
    <name>${escapeXml(input.name)}</name>
    <time>${input.startedAt}</time>
    <trkseg>
${trackPoints}
    </trkseg>
  </trk>
</gpx>`
}
```

Para **recursos online opcionais** (geocodificação reversa via Nominatim/OSM ou clima histórico), usamos `AbortSignal.timeout(3000)` dentro de `try/catch`: se o PC estiver offline, retornamos `null` e seguimos normalmente sem quebrar o processamento da fila.

---

## 7.5 Contratos do Dashboard & Checklist Final (`npm run check`)

Endpoints consolidados em `src/http/routes.ts` para o Dashboard Web Local:
- `GET /dashboard/athletes/:id/weekly-report` → Diagnóstico da "IA Fake" (`RF18`).
- `GET /dashboard/activities/:id/heatmap` → Grade `20x12`, posição média, `Z1–Z5`, sprints e fadiga.
- `GET /dashboard/athletes/:id/explored-streets` → Rotas simplificadas via Douglas-Peucker para o mapa acumulado da cidade.
- `GET /activities/:id/export.gpx` e `GET /activities/:id/export.json` → Exportação portátil.

---

## 7.6 Laboratório Prático (Exercícios)

1. **[Fácil]** Teste `simplifyRoute` em `src/utils/douglas-peucker.spec.ts` com 50 pontos perfeitamente colineares e confirme que retorna exatamente `2` pontos (`[first, last]`).
2. **[Médio]** Escreva `generate-weekly-report-service.spec.ts` usando `vi.useFakeTimers()` para testar o alerta de equilíbrio quando há 2 jogos de futebol e 0 treinos de calistenia nos últimos 7 dias.
3. **[Difícil]** Crie o controller `export-activity-gpx-controller.ts` retornando `Content-Type: application/gpx+xml` e `Content-Disposition: attachment; filename="treino.gpx"`, validando o XML com `app.inject()`.

---

## 7.7 Armadilhas Comuns

- ❌ **Não escapar caracteres especiais (`&`, `<`, `>`) ao gerar `.gpx`:** Quebra qualquer parser XML se o nome do campo tiver `"Quadra A & B"`.
- ❌ **Chamar `fetch()` externo sem `AbortSignal.timeout(...)`:** Se o servidor externo travar, a conexão fica pendurada indefinidamente.

---

## 7.8 Quadro de Transcrição para o Caderno (1 Página)

```text
+-----------------------------------------------------------------------------+
| DATA: ____/____/______   ARCO: Laugh Tale   CAP. 7 (Guia): Rotas & IA Fake  |
+-----------------------------------------------------------------------------+
| 1. A DOR REAL:                                                              |
|    Rotas gigantes travam o mapa, falta diagnostico acionavel e chamadas     |
|    externas sem timeout derrubam o modo Local-First.                        |
|                                                                             |
| 2. METAFORA DE ONE PIECE:                                                   |
|    Laugh Tale: consolida rotas leves (Douglas-Peucker), sabedoria da        |
|    IA Fake deterministica e exportacao aberta (.gpx/.json).                 |
|                                                                             |
| 3. FLUXO FINAL DE SAIDA:                                                    |
|    [SQLite] ---> [Douglas-Peucker] ---> [Dashboard: Ruas Exploradas]        |
|       |--------> [IA Fake (Regras)] --> [Relatorio Semanal RF18]            |
|       +--------> [buildGpxXml / JSON] + [Online c/ AbortSignal.timeout]     |
|                                                                             |
| 4. LICAO DE SANGUE (GOTCHA):                                                |
|    Todo fetch externo opcional precisa de AbortSignal.timeout(3000) +       |
|    fallback null para nunca quebrar a experiencia offline-first!            |
+-----------------------------------------------------------------------------+
```

---

## 7.9 Resumo (TL;DR)
- **Douglas-Peucker** comprime rotas longas mantendo curvas reais para o Dashboard e "Ruas exploradas".
- **"IA Fake" determinística** entrega recomendações semanais úteis e 100% testáveis com `vi.useFakeTimers()`.
- **`.gpx` escapado + `AbortSignal.timeout`** garantem portabilidade e resiliência offline total.
