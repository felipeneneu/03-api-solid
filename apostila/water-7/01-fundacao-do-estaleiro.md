# Capítulo 1 — A Fundação do Estaleiro (Water 7)

**Arco:** Water 7 (Arquitetura SOLID)  
**Tema:** Estrutura Base, Previsibilidade de Dependências, Fail-Fast em Variáveis de Ambiente e Desacoplamento de ORM  

---

## 1. Por que o Setup Inicial é Arquitetura?

Muitos marinheiros acham que configurar `.npmrc`, `tsconfig.json`, ESLint e validação de `.env` é "burocracia". Na engenharia de software sênior, isso é **previsibilidade de produção**:

1. **Dependências Exatas (`save-exact=true`):** Sem isso, o `^` no `package.json` permite que um `npm install` em outro servidor baixe uma versão diferente de uma biblioteca, introduzindo bugs invisíveis ("na minha máquina funciona").
2. **Fail-Fast com Zod (`src/env/index.ts`):** Variáveis de ambiente são strings não tipadas vindas do sistema operacional. Validar e converter (`z.coerce.number()`) no segundo 0 do boot impede que o servidor suba capenga.
3. **Path Aliases (`@/*`):** Em arquiteturas em camadas / SOLID, arquivos ficam organizados por domínio (`use-cases`, `repositories`, `http/controllers`). Caminhos relativos como `../../../repositories/...` quebram facilmente ao mover arquivos.

---

## 2. Prisma + Docker vs Drizzle + Alternativas Leves

No curso, o instrutor usa **Docker + PostgreSQL + Prisma**. Mas o verdadeiro poder de Water 7 (SOLID) é o **Princípio da Inversão de Dependência (DIP)**:

- **Sua regra de negócio (Use Case)** não deve depender do Drizzle nem do Prisma. Ela depende de uma **interface (contrato)** de Repositório.
- **O ORM (Drizzle)** é apenas um detalhe de infraestrutura plugado na ponta externa.
- **Sem Docker por falta de espaço:** Você pode usar **PostgreSQL Serverless na nuvem** (como Neon ou Supabase, 0 MB em disco e 100% compatível com Postgres) ou rodar com **SQLite local** via Drizzle se quiser trabalhar 100% offline.

---

## 3. Quadro de Transcrição para o Caderno (1 Página)

```text
+------------------------------------------------------------------------------+
| DATA: 2026-11-27 | ARCO: WATER 7 | CONCEITO: FUNDACAO DO ESTALEIRO (SETUP)   |
+------------------------------------------------------------------------------+
| 1. O PROBLEMA REAL (A DOR)                                                   |
| - "Na minha maquina funciona": versoes ^ mudam pacotes entre ambientes.      |
| - Servidor sobe sem .env e explode so quando o usuario bate na rota.         |
| - Imports relativos (../../../) quebram ao refatorar pastas SOLID.           |
+------------------------------------------------------------------------------+
| 2. A METAFORA DE ONE PIECE                                                   |
| - Galley-La em Water 7: antes de construir o Thousand Sunny com a Madeira    |
|   Adam, o estaleiro trava as medidas exatas (.npmrc), checa o manifesto de   |
|   carga no cais (Zod .env) e padroniza as ferramentas (ESLint + TS).         |
+------------------------------------------------------------------------------+
| 3. DIAGRAMA DE FLUXO (BOOT & DESACOPLAMENTO)                                 |
|                                                                              |
|   [ .env ] ---> [ Zod safeParse ] --(erro)--> [ ABORTA NO CAIS (Fail-Fast) ] |
|                        |                                                     |
|                     (ok)                                                     |
|                        v                                                     |
|   [ Fastify ] -> [ Use Case ] -> [ Interface Repo ] <--- [ Drizzle / Pg ]    |
|                                  (Regra de Negocio)      (Detalhe Plugavel)  |
+------------------------------------------------------------------------------+
| 4. LICAO DE SANGUE (GOTCHA DE ENTREVISTA)                                    |
| - Path Aliases (@/*) no tsconfig.json ajudam o TypeScript e o tsx, mas       |
|   lembre-se: no build de producao ou ferramentas externas, o resolver precisa  |
|   entender esses atalhos (tsup/vitest-tsconfig-paths).                       |
| - NUNCA deixe process.env solto pelo codigo; centralize e valide na borda!   |
+------------------------------------------------------------------------------+
```
