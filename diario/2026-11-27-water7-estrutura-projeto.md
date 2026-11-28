# Diário de Bordo da Grand Line

**Data:** 2026-11-27  
**Arco Atual:** Water 7  
**Conceito Central:** Fundação do Estaleiro (NPM Exact, Zod Env, ESLint, Path Aliases e Desacoplamento de Persistência)  
**Instrutor:** Silvers Rayleigh  
**Status do Aprendiz:** Pronto para a Próxima Ilha  

---

## 1. O Conceito Técnico no Backend
Antes de erguer o casco de uma API orientada a princípios SOLID, o estaleiro precisa de previsibilidade e contratos rígidos:
- **Versões Exatas (`save-exact=true` no `.npmrc`):** Evita que atualizações *minor* ou *patch* automáticas (`^` ou `~`) quebrem silenciosamente o ambiente entre máquinas ou em produção.
- **Validação de Variáveis de Ambiente na Borda (`src/env/index.ts` com Zod):** A aplicação falha rápido (*fail-fast*) na inicialização se faltar qualquer variável crítica ou se o tipo estiver incorreto, em vez de explodir em tempo de execução no meio de uma requisição.
- **Padronização Estática (ESLint + Prettier):** Garante consistência sintática e previne bugs bobos antes mesmo do código rodar.
- **Path Aliases (`@/*` no `tsconfig.json`):** Elimina importações relativas frágeis (`../../../../`) e prepara o terreno para uma arquitetura modular limpa.

---

## 2. A Metáfora de One Piece
*"Em Water 7, Franky e a Galley-La não saem pregando madeira da Árvore Adam de qualquer jeito. Primeiro eles nivelam o estaleiro, calibram as ferramentas de medição (ESLint e TypeScript), trancam o estoque de pregos com medidas exatas (`.npmrc`) e conferem o manifesto de carga antes de zarpar (`env` com Zod). Se uma tábua vier com medida errada, o alarme toca no cais — nunca no meio da tempestade."*

---

## 3. O Ponto Cego / Lição Aprendida
Durante a auditoria silenciosa do estaleiro, foram identificados dois pontos de atenção importantes antes de partir para o banco de dados:
1. O `tsconfig.json` ainda está com a configuração padrão gerada pelo `tsc --init`, sem o `baseUrl` e `paths` configurados para os aliases de importação (`@/*`), e com `"types": []` vazio.
2. Os arquivos `src/app.ts` e `src/server.ts` ainda carregam aspas duplas e ponto e vírgula, divergindo das regras configuradas no `.eslintrc.json`.
3. Sobre a troca de **Prisma + Docker** por **Drizzle + Postgres sem Docker**: a essência de Water 7 (SOLID, especialmente Repository Pattern e Inversão de Dependência) existe justamente para que a regra de negócio não fique refém de ORM ou infraestrutura.

---

## 4. Diagrama Mental do Fluxo

```mermaid
flowchart TD
    A["Boot da Aplicação (server.ts)"] --> B["Carrega e Valida .env (Zod)"]
    B -->|Inválido| C["Fail-Fast: Aborta no Cais com Erro Claro"]
    B -->|Válido| D["Sobe Fastify (app.ts)"]
    D --> E["Pronto para Camadas SOLID (Controllers -> Use Cases -> Repositories)"]
```

---

## 5. O Desafio de Fixação Concluído
- **O Desafio:** Estruturar a base do projeto `03-api-solid` com Fastify, TypeScript, versões exatas no NPM, validação de ambiente com Zod, ESLint e aliases, além de avaliar a adaptação da camada de persistência para Drizzle sem Docker.
- **Resultado:** O aprendiz ajustou `paths` (`@/*`) e `types: ["node"]` no `tsconfig.json`, migrou o linter legado (incompatível com TypeScript 7.0.2) para o **Biome (`2.6.9`)** mantendo o guia de estilo da Rocketseat, e definiu **Drizzle + SQLite** como stack de persistência para exercitar o desacoplamento do módulo sem depender de Docker.
