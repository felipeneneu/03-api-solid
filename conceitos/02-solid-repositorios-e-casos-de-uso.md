# Capítulo 2 — SOLID, Casos de Uso, Testes & Drizzle Repositories (PeladaPass)

> **Objetivo:** Dominar a separação entre **Regra de Negócio** (Services) e **Persistência** (Repositories) para que a aplicação seja 100% testável em milissegundos sem banco real.

---

## 1. A Regra de Ouro do Desacoplamento (DIP)
O seu Caso de Uso (**Service**) **nunca** importa `db` ou `drizzle-orm`. Ele depende apenas de uma **interface** (`PlayersRepository`, `ArenasRepository`, `PresencesRepository`):

```ts
// src/repositories/presences-repository.ts
export interface Presence {
  id: string
  player_id: string
  arena_id: string
  created_at: Date
  validated_at: Date | null
}

export interface PresenceInput {
  player_id: string
  arena_id: string
  validated_at?: Date | null
}

export interface PresencesRepository {
  findById(id: string): Promise<Presence | null>
  findByPlayerIdOnDate(playerId: string, date: Date): Promise<Presence | null>
  findManyByPlayerId(playerId: string, page: number): Promise<Presence[]>
  countByPlayerId(playerId: string): Promise<number>
  create(data: PresenceInput): Promise<Presence>
  save(data: Presence): Promise<Presence>
}
```

Com esse contrato pronto, você ganha **dois mundos**:
1. **`MemoryPresencesRepository`:** Roda os testes unitários em RAM (~300ms para 22 testes).
2. **`DrizzlePresencesRepository`:** Conecta no SQLite/LibSQL real em produção.

---

## 2. Anatomia de um Caso de Uso (1 Classe = 1 `execute()`)

Cada regra de negócio ganha sua própria classe com **um único método `execute()`** e seus próprios **Erros de Domínio** (nunca `throw new Error('...')` genérico):

```ts
// src/services/confirm-presence-service.ts
export class ConfirmPresenceService {
  private static readonly MAX_DISTANCE_IN_KILOMETERS = 0.1

  constructor(
    private presencesRepository: PresencesRepository,
    private arenasRepository: ArenasRepository,
  ) {}

  async execute({
    playerId,
    arenaId,
    playerLatitude,
    playerLongitude,
  }: ConfirmPresenceRequest): Promise<ConfirmPresenceResponse> {
    const arena = await this.arenasRepository.findById(arenaId)
    if (!arena) {
      throw new ResourceNotFoundError()
    }

    const distance = getDistanceBetweenCoordinates(
      { latitude: playerLatitude, longitude: playerLongitude },
      { latitude: arena.latitude, longitude: arena.longitude },
    )

    if (distance > ConfirmPresenceService.MAX_DISTANCE_IN_KILOMETERS) {
      throw new TooFarFromArenaError()
    }

    const presenceOnSameDate = await this.presencesRepository.findByPlayerIdOnDate(
      playerId,
      new Date(),
    )

    if (presenceOnSameDate) {
      throw new DailyMatchLimitError()
    }

    const presence = await this.presencesRepository.create({
      player_id: playerId,
      arena_id: arenaId,
    })

    return { presence }
  }
}
```

### Checklist dos 10 Casos de Uso do PeladaPass
1. **Identidade:** `RegisterPlayerService` (hash + email único), `AuthenticatePlayerService` (sem *User Enumeration*), `GetPlayerProfileService`.
2. **Arenas:** `CreateArenaService`, `SearchArenasService` (paginado), `FetchNearbyArenasService` (≤ 10 km).
3. **Presenças:** `ConfirmPresenceService` (≤ 100 m e 1/dia), `ValidatePresenceService` (≤ 20 min), `FetchPlayerMatchesHistoryService` (20/pág), `GetPlayerMetricsService` (`count`).

---

## 3. Como Testar Regras de Tempo Sem *Flaky Tests*
Em testes como *"não permitir 2 presenças no mesmo dia"* ou *"não validar presença após 20 minutos"*, nunca use o relógio real sem controle:

```ts
beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

it('should not validate presence after 20 minutes of creation', async () => {
  vi.setSystemTime(new Date(2026, 11, 26, 14, 0, 0))

  const created = await presencesRepository.create({
    player_id: 'player-01',
    arena_id: 'arena-01',
  })

  vi.advanceTimersByTime(1000 * 60 * 21) // avança 21 minutos

  await expect(() =>
    sut.execute({ presenceId: created.id }),
  ).rejects.toBeInstanceOf(LateConfirmationError)
})
```

---

## 4. Implementando o Repositório Real no Drizzle

Os 4 padrões essenciais que você dominou ao traduzir Prisma → Drizzle:

```ts
// 1. Filtro composto com AND + gte + lte
async findByPlayerIdOnDate(playerId: string, date: Date) {
  const startOfTheDay = dayjs(date).startOf('date')
  const endOfTheDay = dayjs(date).endOf('date')

  const presence = await db.query.presenceTable.findFirst({
    where: (presences, { and, eq, gte, lte }) =>
      and(
        eq(presences.player_id, playerId),
        gte(presences.created_at, startOfTheDay.toDate()),
        lte(presences.created_at, endOfTheDay.toDate()),
      ),
  })

  return presence ?? null
}

// 2. Paginação defensiva (limit + offset no lugar de take + skip)
async findManyByPlayerId(playerId: string, page: number) {
  return db.query.presenceTable.findMany({
    where: (presences, { eq }) => eq(presences.player_id, playerId),
    limit: 20,
    offset: (page - 1) * 20,
  })
}

// 3. Contagem direta (tabela + filtro)
async countByPlayerId(playerId: string) {
  return db.$count(presenceTable, eq(presenceTable.player_id, playerId))
}

// 4. Update seguro (apenas campo mutável + desestruturação do returning)
async save(data: Presence) {
  const [presence] = await db
    .update(presenceTable)
    .set({ validated_at: data.validated_at })
    .where(eq(presenceTable.id, data.id))
    .returning()

  if (!presence) {
    throw new Error('Failed to validate presence.')
  }

  return presence
}
```

### Armadilhas Clássicas Para Nunca Mais Cair
- **`.returning()` sempre devolve array:** sem `const [item] = ...`, `if (!item)` nunca dispara porque `[]` é *truthy* em JavaScript.
- **Nunca faça `.set(data)` com a entidade inteira:** atualize apenas os campos mutáveis (`validated_at`).
- **Paginação não é autorização:** `LIMIT 20` protege memória/latência; quem protege contra vazamento de dados é `eq(presences.player_id, playerId)`.
