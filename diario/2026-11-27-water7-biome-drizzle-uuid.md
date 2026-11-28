# Diário de Bordo da Grand Line

**Data:** 2026-11-27  
**Arco Atual:** Water 7  
**Conceito Central:** Biome no TypeScript 7, Drizzle + SQLite (`@libsql/client`) e Arquitetura de UUIDs  
**Instrutor:** Silvers Rayleigh  
**Status do Aprendiz:** Treinando Haki  

---

## 1. O Conceito Técnico no Backend
- **Compatibilidade de Toolchain (TS 7 + Biome):** O TypeScript `7.0.2` alterou a exposição da API JS do compilador, quebrando plugins baseados em `@typescript-eslint`. A adoção do Biome (`2.6.9`) com overrides por linguagem no `.vscode/settings.json` restaurou lint e formatação no padrão Rocketseat sem downgrade de TypeScript.
- **Persistência Leve e Modular:** Substituição do Prisma `8.0.0-rc.36` por **Drizzle ORM (`0.45.4`) + `@libsql/client` (`0.18.0`)** com schemas modulares (`src/db/schemas/*.ts`) e conexão centralizada (`src/lib/drizzle.ts`).
- **Identificadores UUID no SQLite:** Como o SQLite não possui tipo nativo `UUID`, usa-se `text()` com `$defaultFn(() => randomUUID())`, garantindo unicidade global, proteção contra enumeração de IDs e desacoplamento entre regra de negócio e banco.

---

## 2. A Metáfora de One Piece
*"Com IDs sequenciais (`1, 2, 3...`), qualquer espião da Marinha no cais sabe exatamente quantos navios a Galley-La já construiu e qual será o próximo a sair. Forjando uma bandeira única (`UUID`) dentro do próprio estaleiro antes mesmo de o navio tocar a água, ninguém prevê o próximo casco — e seus testes em terra firme funcionam sem depender do mar."*

---

## 3. O Ponto Cego / Lição Aprendida
1. Cuidado com pacotes `@rc` (Release Candidate) instalados sem travar versão: mudam contratos e injetam scripts (`postinstall`) inesperados.
2. Proteger `.env` e `*.db` no `.gitignore` logo na criação da camada de banco evita vazamento de credenciais e arquivos binários locais.
3. No VS Code, regras globais por linguagem (`[typescript]`) sobrescrevem o `editor.defaultFormatter` genérico do projeto.

---

## 4. Diagrama Mental do Fluxo

```mermaid
flowchart TD
    A["src/db/schemas/user.ts (randomUUID)"] --> B["src/db/index.ts (Barrel)"]
    B --> C["src/lib/drizzle.ts (drizzle + schema)"]
    C --> D["SQLite Local (file:app.db)"]
    E["drizzle.config.ts"] --> B
```

---

## 5. O Desafio de Fixação Concluído
- **O Desafio:** Configurar Biome no TS 7, substituir Prisma RC por Drizzle + SQLite modular e justificar o uso de UUIDs sobre `autoIncrement`.
- **Resultado:** Biome configurado (incluindo overrides no `.vscode/settings.json`), `.gitignore` blindado, `src/lib/drizzle.ts` e `src/db/schemas/user.ts` criados com `randomUUID()`. Pendente apenas finalizar as colunas `password_hash`/`created_at`, apontar `drizzle.config.ts` para `./src/db/index.ts` e executar `npx drizzle-kit push`.
