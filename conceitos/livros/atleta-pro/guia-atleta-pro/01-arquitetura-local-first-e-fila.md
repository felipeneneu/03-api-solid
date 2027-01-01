# Capítulo 1 — Arquitetura Local-First, Rede Wi-Fi e Máquina de Estados da Fila

**Objetivo de aprendizado:** Ao final deste capítulo, você será capaz de:
1. Projetar o fluxo **Local-First / Offline-First** separando claramente o que roda no App Mobile, no Backend Local (Node.js + SQLite) e na Internet opcional.
2. Configurar a **descoberta automática na rede Wi-Fi** usando `node:os` e `0.0.0.0` (com geração de URL de pareamento).
3. Modelar e implementar do começo ao fim a **tabela `sync_queue`** no Drizzle ORM, o **`SyncActivityService`**, o **`DrizzleSyncQueueRepository`**, o **`MemorySyncQueueRepository`**, o **`SyncController`** e os testes no Vitest garantindo **idempotência**.

**Pré-requisitos:** Livro 1 concluído (Estaleiro Universal funcionando com `npm run check`).

---

## 1.1 A Dor Real: O Backend que Quebra na Rua e Duplica Dados no Wi-Fi

Imagine o seguinte cenário real:
Você termina um jogo de futebol society de 90 minutos. O celular gravou 5.400 pontos de GPS e 54.000 leituras de acelerômetro. No vestiário não há internet. Você chega em casa, o app detecta o Wi-Fi do seu PC e dispara `POST /sync/activities`.
Na metade do envio (ou logo após o servidor salvar, antes de o celular receber a resposta `202`), o sinal de Wi-Fi pisca. O celular acha que falhou e reenvia o mesmo pacote 10 segundos depois.

Se você não tiver uma **máquina de estados explícita** e uma **chave de idempotência**, o seu banco grava **dois jogos idênticos**, dobra as calorias da semana e distorce todo o relatório da "IA Fake".

> 🧠 **Conceito — A Metáfora do Going Merry e o Porto Seguro (East Blue):**
> Em mar aberto (na quadra ou na pista de corrida), o Going Merry navega por conta própria com os suprimentos do convés (**App Offline**). Quando atraca no porto seguro com Wi-Fi (**Backend Local no PC**), o descarregamento precisa de um **manifesto de carga numerado (`clientActivityId`)**: se o mesmo baú for entregue duas vezes na doca por causa da neblina, o capitão do porto reconhece o número e não contabiliza o tesouro em dobro.

---

## 1.2 System Design da Sincronização: Máquina de Estados e Concorrência

Conforme [requisitos_funcionais_clone_nrc_futebol_pro.md](file:///D:/www/2026/cursos/rocketseat/node/03-api-solid/conceitos/livros/requisitos_funcionais_clone_nrc_futebol_pro.md), toda atividade passa por estados bem definidos:

```text
  [Celular: LOCAL_OFFLINE] ---> [Celular: PENDENTE_SYNC]
                                        |
                          POST /sync/activities (clientActivityId = UUID)
                                        v
  +-------------------------------------------------------------------------+
  | BACKEND NODE.JS + SQLITE                                                |
  |                                                                         |
  |  (Já existe clientActivityId?) --SIM--> Retorna 200 { deduplicated: true }
  |         |                                                               |
  |        NÃO                                                              |
  |         v                                                               |
  |  Grava com status = AGUARDANDO_PROCESSAMENTO ---> Retorna 202 Accepted  |
  |         |                                                               |
  |         v (Worker Assincrono em background)                             |
  |  Processa metricas ---> [CONCLUIDO]                                     |
  |         |                                                               |
  |      (Falhou?) ---> [ERRO_TENTAR_NOVAMENTE] (mantem rawPayload seguro)  |
  +-------------------------------------------------------------------------+
```

### Por que guardar `rawPayloadJson` antes de processar?
Pense como engenheiro: se o algoritmo de Homografia 2D ou o filtro de Kalman tiver um bug em um caso de borda e lançar exceção, **você não perdeu os dados do atleta**! O pacote bruto permanece salvo em `sync_queue`, permitindo reprocessar depois que o bug for corrigido.

---

## 1.3 Descoberta na Rede Local Wi-Fi (`src/utils/get-local-ipv4.ts`)

Em redes domésticas, o celular precisa saber o IP do PC na LAN (ex.: `192.168.1.42:3333`). Em vez de pedir ao usuário para abrir o `ipconfig`, o servidor descobre o próprio IPv4 no boot usando o módulo nativo `node:os`:

```ts
// src/utils/get-local-ipv4.ts
import os from 'node:os'

export function getLocalIpv4(): string {
  const interfaces = os.networkInterfaces()

  for (const name of Object.keys(interfaces)) {
    const addresses = interfaces[name] ?? []
    for (const addr of addresses) {
      // Filtra apenas IPv4 externo (ignora 127.0.0.1 e interfaces virtuais internas)
      if (addr.family === 'IPv4' && !addr.internal) {
        return addr.address
      }
    }
  }

  return '127.0.0.1'
}
```

> 💡 **Dica de Infraestrutura (Seção 8 dos Requisitos):** Configure uma **reserva de IP (DHCP Static Lease)** no roteador para o endereço MAC do seu PC, ou imprima no terminal a URL `http://${getLocalIpv4()}:${env.PORT}` em formato QR Code na inicialização do `src/server.ts`.

---

## 1.4 Implementação Completa na Convenção `src/*`

### 1.4.1 Schema Drizzle (`src/db/schemas/sync-queue.ts`)

Repare no índice `uniqueIndex` em `clientActivityId`: além da checagem no Service, o SQLite garante atomicidade no disco caso duas requisições cheguem no mesmo milissegundo (*Race Condition*).

```ts
// src/db/schemas/sync-queue.ts
import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

export const syncQueue = sqliteTable(
  'sync_queue',
  {
    id: text('id').primaryKey(),
    clientActivityId: text('client_activity_id').notNull(),
    athleteId: text('athlete_id').notNull(),
    mode: text('mode', {
      enum: ['run', 'walk', 'workout', 'football'],
    }).notNull(),
    status: text('status', {
      enum: [
        'AGUARDANDO_PROCESSAMENTO',
        'CONCLUIDO',
        'ERRO_TENTAR_NOVAMENTE',
      ],
    }).notNull(),
    rawPayloadJson: text('raw_payload_json').notNull(),
    attempts: integer('attempts').notNull().default(0),
    lastError: text('last_error'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    uniqueIndex('sync_queue_client_activity_id_idx').on(
      table.clientActivityId,
    ),
  ],
)
```

### 1.4.2 Contrato do Repositório (`src/repositories/sync-queue-repository.ts`)

```ts
// src/repositories/sync-queue-repository.ts
export type BackendSyncStatus =
  | 'AGUARDANDO_PROCESSAMENTO'
  | 'CONCLUIDO'
  | 'ERRO_TENTAR_NOVAMENTE'

export type SyncMode = 'run' | 'walk' | 'workout' | 'football'

export interface SyncQueueItem {
  id: string
  clientActivityId: string
  athleteId: string
  mode: SyncMode
  status: BackendSyncStatus
  rawPayloadJson: string
  attempts: number
  lastError: string | null
  createdAt: string
  updatedAt: string
}

export interface EnqueueSyncInput {
  clientActivityId: string
  athleteId: string
  mode: SyncMode
  rawPayloadJson: string
}

export interface SyncQueueRepository {
  findByClientActivityId(
    clientActivityId: string,
  ): Promise<SyncQueueItem | null>
  enqueue(data: EnqueueSyncInput): Promise<SyncQueueItem>
  updateStatus(
    id: string,
    status: BackendSyncStatus,
    lastError?: string | null,
  ): Promise<void>
}
```

### 1.4.3 Repositório em Memória (`src/repositories/in-memory-repository/memory-sync-queue-repository.ts`)

```ts
// src/repositories/in-memory-repository/memory-sync-queue-repository.ts
import { randomUUID } from 'node:crypto'
import type {
  BackendSyncStatus,
  EnqueueSyncInput,
  SyncQueueItem,
  SyncQueueRepository,
} from '../sync-queue-repository.js'

export class MemorySyncQueueRepository implements SyncQueueRepository {
  public items: SyncQueueItem[] = []

  async findByClientActivityId(
    clientActivityId: string,
  ): Promise<SyncQueueItem | null> {
    return (
      this.items.find((item) => item.clientActivityId === clientActivityId) ??
      null
    )
  }

  async enqueue(data: EnqueueSyncInput): Promise<SyncQueueItem> {
    const now = new Date().toISOString()
    const created: SyncQueueItem = {
      id: randomUUID(),
      clientActivityId: data.clientActivityId,
      athleteId: data.athleteId,
      mode: data.mode,
      status: 'AGUARDANDO_PROCESSAMENTO',
      rawPayloadJson: data.rawPayloadJson,
      attempts: 0,
      lastError: null,
      createdAt: now,
      updatedAt: now,
    }
    this.items.push(created)
    return created
  }

  async updateStatus(
    id: string,
    status: BackendSyncStatus,
    lastError: string | null = null,
  ): Promise<void> {
    const item = this.items.find((entry) => entry.id === id)
    if (!item) return
    item.status = status
    item.lastError = lastError
    item.attempts += 1
    item.updatedAt = new Date().toISOString()
  }
}
```

### 1.4.4 Service de Sincronização (`src/services/sync-activity-service.ts`) e Teste (`src/services/sync-activity-service.spec.ts`)

```ts
// src/services/sync-activity-service.ts
import type {
  SyncMode,
  SyncQueueRepository,
} from '@/repositories/sync-queue-repository.js'

interface SyncActivityRequest {
  clientActivityId: string
  athleteId: string
  mode: SyncMode
  rawPayloadJson: string
}

export class SyncActivityService {
  constructor(private syncQueueRepository: SyncQueueRepository) {}

  async execute(input: SyncActivityRequest) {
    const existing = await this.syncQueueRepository.findByClientActivityId(
      input.clientActivityId,
    )

    if (existing) {
      return {
        item: existing,
        deduplicated: true,
      }
    }

    const item = await this.syncQueueRepository.enqueue(input)
    return {
      item,
      deduplicated: false,
    }
  }
}
```

```ts
// src/services/sync-activity-service.spec.ts
import { randomUUID } from 'node:crypto'
import { beforeEach, describe, expect, it } from 'vitest'
import { MemorySyncQueueRepository } from '@/repositories/in-memory-repository/memory-sync-queue-repository.js'
import { SyncActivityService } from './sync-activity-service.js'

let syncQueueRepository: MemorySyncQueueRepository
let sut: SyncActivityService

describe('Sync Activity Service', () => {
  beforeEach(() => {
    syncQueueRepository = new MemorySyncQueueRepository()
    sut = new SyncActivityService(syncQueueRepository)
  })

  it('deve enfileirar nova atividade com status AGUARDANDO_PROCESSAMENTO', async () => {
    const clientActivityId = randomUUID()

    const result = await sut.execute({
      clientActivityId,
      athleteId: 'athlete-01',
      mode: 'football',
      rawPayloadJson: JSON.stringify({ durationSeconds: 5400 }),
    })

    expect(result.deduplicated).toBe(false)
    expect(result.item.status).toBe('AGUARDANDO_PROCESSAMENTO')
    expect(syncQueueRepository.items).toHaveLength(1)
  })

  it('deve ser idempotente quando o mesmo clientActivityId for reenviado', async () => {
    const clientActivityId = randomUUID()

    await sut.execute({
      clientActivityId,
      athleteId: 'athlete-01',
      mode: 'run',
      rawPayloadJson: '{}',
    })

    const secondAttempt = await sut.execute({
      clientActivityId,
      athleteId: 'athlete-01',
      mode: 'run',
      rawPayloadJson: '{}',
    })

    expect(secondAttempt.deduplicated).toBe(true)
    expect(syncQueueRepository.items).toHaveLength(1)
  })
})
```

### 1.4.5 Controller (`src/http/controllers/sync-activity-controller.ts`)

```ts
// src/http/controllers/sync-activity-controller.ts
import type { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'
import { makeSyncActivityService } from '@/services/factories/make-sync-activity-service.js'

const syncBodySchema = z.object({
  clientActivityId: z.uuid(),
  athleteId: z.string().min(1),
  mode: z.enum(['run', 'walk', 'workout', 'football']),
  payload: z.record(z.string(), z.unknown()),
})

export async function syncActivityController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { clientActivityId, athleteId, mode, payload } = syncBodySchema.parse(
    request.body,
  )

  const service = makeSyncActivityService()
  const { item, deduplicated } = await service.execute({
    clientActivityId,
    athleteId,
    mode,
    rawPayloadJson: JSON.stringify(payload),
  })

  const statusCode = deduplicated ? 200 : 202
  return reply.status(statusCode).send({
    syncId: item.id,
    clientActivityId: item.clientActivityId,
    status: item.status,
    deduplicated,
  })
}
```

---

## 1.5 Laboratório Prático (Exercícios)

1. **[Diagnóstico]** Execute `getLocalIpv4()` em um script com `npx tsx` e explique o que acontece se o PC estiver conectado simultaneamente via cabo Ethernet e Wi-Fi.
2. **[Código Real]** Implemente `DrizzleSyncQueueRepository` em `src/repositories/drizzle/drizzle-sync-queue-repository.ts` e a factory `make-sync-activity-service.ts`.
3. **[Resiliência]** Implemente o endpoint `GET /sync/:clientActivityId/status` para que o app móvel possa consultar quando o status mudou de `AGUARDANDO_PROCESSAMENTO` para `CONCLUIDO`.

---

## 1.6 Armadilhas Comuns

- ❌ **Subir o Fastify em `127.0.0.1`:** O celular na mesma rede Wi-Fi recebe `Connection Refused`. Use `HOST=0.0.0.0`.
- ❌ **Retornar `201` sem checar idempotência:** Causa duplicação de treinos a cada reconexão instável.
- ❌ **Descartar o JSON bruto após receber:** Impede reprocessamento caso um algoritmo de métrica precise de ajuste no futuro.

---

## 1.7 Quadro de Transcrição para o Caderno (1 Página)

```text
+-----------------------------------------------------------------------------+
| DATA: ____/____/______   ARCO: East Blue   CAP. 1 (Guia): Local-First/Fila  |
+-----------------------------------------------------------------------------+
| 1. A DOR REAL:                                                              |
|    Wi-Fi oscila durante upload; sem idempotencia e sem fila em disco, o     |
|    backend duplica treinos ou trava o Event Loop tentando processar tudo.   |
|                                                                             |
| 2. METAFORA DE ONE PIECE:                                                   |
|    Going Merry no mar (Offline) atraca no porto (PC Wi-Fi 0.0.0.0). Cada    |
|    bau tem numero unico (clientActivityId) para nunca ser contado 2x.       |
|                                                                             |
| 3. MAQUINA DE ESTADOS & RESPOSTA HTTP:                                      |
|    [POST /sync] --(novo)--> 202 Accepted [AGUARDANDO_PROCESSAMENTO]         |
|         |                                        |                          |
|     (repetido)                              (worker ok / erro)              |
|         v                                        v                          |
|    200 deduplicated:true          [CONCLUIDO] ou [ERRO_TENTAR_NOVAMENTE]    |
|                                                                             |
| 4. LICAO DE SANGUE (GOTCHA):                                                |
|    Sempre crie uniqueIndex em client_activity_id no SQLite para blindar     |
|    contra Race Conditions alem da checagem no Service!                      |
+-----------------------------------------------------------------------------+
```

---

## 1.8 Resumo (TL;DR)
- **Local-First:** o backend responde `202 Accepted` rápido e processa métricas pesadas em fila.
- `host: '0.0.0.0'` + `getLocalIpv4()` permitem pareamento imediato na rede Wi-Fi.
- **Idempotência** (`clientActivityId` + `uniqueIndex` no SQLite) elimina duplicações em retentativas.
