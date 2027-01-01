# Capítulo 13 — CI/CD com GitHub Actions e `npm ci`

**Arco:** Water 7 (Esteira de Integração Contínua & Qualidade)  
**Tema:** Workflows no GitHub Actions, `npm ci` vs `npm install` e Paridade de Ambiente (Node/npm)

---

## 1. O Problema Real (A Dor)
Sem **CI (Continuous Integration)**, um código quebrado pode ser commitado na `main` porque o desenvolvedor esqueceu de rodar os testes antes do `git push`, ou porque *"na minha máquina funciona"*.

Uma esteira de CI cria um **estaleiro limpo na nuvem** a cada `push` ou `pull_request`, instala exatamente as mesmas dependências e roda os testes automaticamente antes que qualquer código defeituoso chegue em produção.

---

## 2. Conceitos Fundamentais

- **`npm ci` (Clean Install) vs `npm install`:**
  - `npm install` pode resolver versões novas e modificar `package-lock.json`.
  - `npm ci` apaga `node_modules`, exige que `package.json` e `package-lock.json` estejam **100% sincronizados** e instala exatamente o que está travado no lockfile.
- **Paridade de Versões (Dev vs CI):**
  - Se o `package-lock.json` foi gerado com **Node 24 (npm 11)**, rodar `npm ci` no CI com **Node 22 (npm 10)** pode quebrar a resolução de `peerDependencies` (como vimos com `typescript@7.0.2` vs `^5.0.0`). A versão do Node no YAML deve espelhar a do projeto.

---

## 3. Quadro de Transcrição para o Caderno (1 Página)

```text
+------------------------------------------------------------------------------+
| DATA: 2027-01-01 | ARCO: WATER 7 | CONCEITO: CI/CD & GITHUB ACTIONS          |
+------------------------------------------------------------------------------+
| 1. O PROBLEMA REAL (A DOR)                                                   |
| - "Na minha maquina funciona" nao protege a branch principal de regressoes.  |
| - Sem esteira automatica, testes e build dependem de disciplina manual.      |
+------------------------------------------------------------------------------+
| 2. A METAFORA DE ONE PIECE                                                   |
| - GitHub Actions = Inspetor da Galley-La que testa cada navio no dique seco  |
|   antes de deixarem o navio sair para o mar aberto.                          |
+------------------------------------------------------------------------------+
| 3. DIAGRAMA DE FLUXO (ESTEIRA DE CI)                                         |
|                                                                              |
|  [git push] --> [Runner ubuntu-latest]                                       |
|                    |-- actions/checkout (baixa o codigo)                     |
|                    |-- actions/setup-node (Node 24 - paridade com local)     |
|                    |-- npm ci (instalacao travada no package-lock.json)      |
|                    +-- npm run test (sucesso = verde / falha = bloqueia)     |
+------------------------------------------------------------------------------+
| 4. A LICAO DE SANGUE (GOTCHAS DE ENGENHARIA)                                 |
| - `npm ci` falha se `package.json` e `package-lock.json` divergirem.         |
| - Versao de Node/npm no CI DEVE bater com a versao que gerou o lockfile.     |
| - Testes E2E no CI exigem `env:` (ex: JWT_SECRET) pois `.env` nao vai pro Git|
+------------------------------------------------------------------------------+
```
