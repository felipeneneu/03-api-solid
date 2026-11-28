# Capítulo 2 — Biome, Drizzle + SQLite e o Poder do UUID

**Arco:** Water 7 (Arquitetura SOLID)  
**Tema:** Modernização de Linter (TS 7 + Biome), Estabilidade de Dependências, SQLite com Drizzle e UUID vs AutoIncrement  

---

## 1. Choque de Eras: TypeScript 7 vs ESLint Legado

O `typescript@7.0.2` (TSGo) não expõe mais a API interna antiga do compilador (`ts.TypeFlags`) no entrypoint padrão. Por isso, plugins que dependem dela (`@typescript-eslint` antigo e até versões recentes limitadas a `< 6.1.0`) quebram com `Cannot read properties of undefined (reading 'Intrinsic')`.

- **Solução moderna:** Migrar para o **Biome (`@biomejs/biome`)**, escrito em Rust, que não depende da API interna do `tsc` e aplica formatação + lint em milissegundos mantendo exatamente o padrão da Rocketseat (`singleQuote`, sem ponto e vírgula, `trailingCommas: all`, `lineWidth: 80`).
- **Gotcha do VS Code:** Overrides específicos de linguagem nas User Settings (`"[typescript]": { "editor.defaultFormatter": "..." }`) têm precedência sobre o `"editor.defaultFormatter"` genérico do `.vscode/settings.json` do workspace. É preciso declarar os blocos por linguagem no workspace também.

---

## 2. Estabilidade (`rc`) e Drizzle + SQLite

- **Nunca embarque em Release Candidates (`rc`) sem necessidade:** `prisma@8.0.0-rc.36` injeta configurações pré-lançamento e muda fluxos estáveis.
- **Drizzle + `@libsql/client`:** Roda SQLite em arquivo local (`file:app.db`) sem precisar de Docker nem compilação C++ (`node-gyp`) no Windows.
- **Schemas Modulares (SRP):** Separar cada tabela em `src/db/schemas/*.ts`, reexportar via `src/db/index.ts` e injetar `{ schema }` na instância `drizzle(env.DATABASE_URL, { schema })` em `src/lib/drizzle.ts`.

---

## 3. UUID no SQLite e Por Que Evitar `autoIncrement`

O SQLite possui apenas 5 tipos nativos (`NULL`, `INTEGER`, `REAL`, `TEXT`, `BLOB`) e **não** tem tipo `UUID` nativo como o PostgreSQL. No Drizzle, geramos na camada da aplicação:

```ts
id: text()
  .primaryKey()
  .$defaultFn(() => randomUUID())
```

### Por que UUID vence `autoIncrement` inteiro em APIs?
1. **Unicidade Global:** Probabilidade de colisão desprezível mesmo gerando IDs em múltiplos servidores ou offline.
2. **Segurança (Contra Enumeração / IDOR):** IDs sequenciais (`/users/42`) expõem o tamanho da base e facilitam varredura de registros (`/users/41`, `/users/43`).
3. **Desacoplamento da Infraestrutura:** A aplicação (ou um *In-Memory Repository* nos testes unitários) gera o `id` antes mesmo de existir banco de dados.

---

## 4. Quadro de Transcrição para o Caderno (1 Página)

```text
+------------------------------------------------------------------------------+
| DATA: 2026-11-27 | ARCO: WATER 7 | CONCEITO: BIOME, DRIZZLE & UUID           |
+------------------------------------------------------------------------------+
| 1. O PROBLEMA REAL (A DOR)                                                   |
| - TS 7 quebrou ESLint legado (ts.TypeFlags undefined).                       |
| - Docker sem espaco + Prisma RC instavel travando o inicio do projeto.       |
| - IDs autoIncrement vazam volume da base e prendem a aplicacao ao banco.     |
+------------------------------------------------------------------------------+
| 2. A METAFORA DE ONE PIECE                                                   |
| - O Log Pose e a Chave Mestra: com autoIncrement, qualquer marinheiro sabe   |
|   quantos navios sairam do cais (1, 2, 3...). Com UUID, cada navio recebe    |
|   uma bandeira unica forjada no proprio estaleiro antes mesmo de tocar o mar.|
+------------------------------------------------------------------------------+
| 3. DIAGRAMA DE FLUXO (CONEXAO MODULAR & UUID)                                |
|                                                                              |
|  [ schemas/user.ts ] ---> [ db/index.ts ] ---> [ lib/drizzle.ts ]            |
|  (randomUUID() no app)    (barrel export)      (drizzle + { schema })        |
|                                                         |                    |
|                                                         v                    |
|                                                [ file:app.db (SQLite) ]      |
+------------------------------------------------------------------------------+
| 4. LICAO DE SANGUE (GOTCHA DE ENTREVISTA)                                    |
| - SQLite nao tem tipo UUID nativo: use text() + $defaultFn(() => randomUUID).|
| - Sempre proteja .env e *.db no .gitignore ANTES do primeiro commit!         |
| - Em User Settings do VS Code, "[typescript]" vence formatter generico.      |
+------------------------------------------------------------------------------+
```
