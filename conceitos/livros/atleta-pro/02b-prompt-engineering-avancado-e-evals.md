# Capítulo 2B — Prompt Engineering Avançado, Structured Outputs e Evals

**Objetivo de aprendizado:** Ao final deste capítulo, você será capaz de:
1. Escolher e aplicar a técnica exata de **Prompt Engineering** para cada problema de engenharia: **Zero-shot**, **Few-shot**, **Chain of Thought (CoT)**, **ReAct** e **Tree of Thought (ToT)**.
2. Projetar **System Prompts blindados** (Persona, Restrições Negativas, Estado Interno Oculto e **Structured Outputs** com JSON Schema).
3. Implementar o ciclo profissional de **Avaliação de Prompts (Evals)** — *Pull → Refactor → Eval → Push* — medindo qualidade com critérios objetivos e testes automatizados em vez de "chutar e torcer".

**Pré-requisitos:** Capítulo 2 concluído (Entrevista de PRD, SDD e `AGENTS.md`).

---

## 2B.1 A Dor Real: Prompt sem Método é Loteria em Produção

No Capítulo 2 você aprendeu a estruturar um PRD e um `AGENTS.md`. Mas existe um erro clássico quando engenheiros começam a construir **features de IA** ou **prompts complexos de engenharia**: tratar Prompt Engineering como "escrever um texto bonito e torcer para o modelo obedecer".

Sem método:
- Você pede JSON e o modelo devolve texto solto antes das chaves, quebrando `JSON.parse()`.
- Você pede uma decisão de arquitetura e o modelo chuta a primeira solução da moda sem avaliar trade-offs.
- Você altera uma frase do prompt para corrigir um caso e **quebra silenciosamente outros 5 casos** que funcionavam ontem — porque não existe **Eval (suíte de avaliação)**.

> 🧠 **Conceito — A Metáfora do Haki da Observação (Treino com Rayleigh):**
> Bater forte com o Haki do Armamento sem Haki da Observação é desperdiçar energia no escuro.
> **Técnicas avançadas de Prompt (CoT, ReAct, ToT)** dão direção ao raciocínio do modelo; **Evals (avaliação automatizada)** são o seu Haki da Observação: permitem enxergar exatamente onde o prompt falha antes de ir para o mar aberto.

---

## 2B.2 O Arsenal de Técnicas de Prompt Engineering

Cada problema exige uma técnica diferente. Usar Tree of Thought para gerar um DTO simples é exagero; usar Zero-shot para decidir uma arquitetura concorrente é imprudência.

| Técnica | Quando usar no Backend | O que ela força no modelo |
| :--- | :--- | :--- |
| **Zero-shot** | Tarefas simples, determinísticas e com contrato óbvio (ex.: converter um objeto em schema Zod). | Execução direta usando apenas instrução + restrição. |
| **Few-shot** | Quando há um **padrão exato** do repositório que o modelo precisa imitar (ex.: estilo de `AppError` ou teste Vitest). | Aprendizado por imitação a partir de 2 a 3 exemplos reais de entrada/saída. |
| **Chain of Thought (CoT)** | Regras de negócio complexas, cálculo de invariantes, concorrência e análise de bugs. | Explicitar o raciocínio passo a passo **antes** de emitir a resposta ou o código final. |
| **ReAct (Reasoning + Acting)** | Depuração, investigação de codebase e agentes que usam ferramentas (ler arquivos, rodar testes, consultar banco). | Ciclo iterativo: `Pensamento -> Ação (ferramenta) -> Observação -> Novo Pensamento`. |
| **Tree of Thought (ToT)** | Decisões arquiteturais com múltiplos caminhos possíveis e trade-offs conflitantes. | Explorar 2–3 ramos de solução em paralelo, avaliar prós/contras e descartar os piores antes de decidir. |

### 1. Few-Shot: Ensinando o Padrão Exato do Estaleiro

Em vez de dizer *"crie erros seguindo o padrão do projeto"*, entregue **exemplos reais**:

```text
Você deve criar uma classe de erro de domínio em TypeScript ESM.

Exemplo 1 (Entrada -> Saída):
Entrada: Recurso não encontrado (404, RESOURCE_NOT_FOUND)
Saída:
export class ResourceNotFoundError extends AppError {
  constructor(message = 'Resource not found.') {
    super(message, 404, 'RESOURCE_NOT_FOUND')
  }
}

Agora gere para:
Entrada: Atleta já registrado neste desafio hoje (409, DUPLICATE_DAILY_PROGRESS)
```

### 2. Chain of Thought (CoT): Raciocínio Antes do Código

Quando uma regra envolve tempo, saldo ou concorrência, force o modelo a pensar **antes** de escrever TypeScript:

```text
Antes de escrever o código do Service `RegisterChallengeProgressService`, responda em tópicos:
1. Quais invariantes podem ser violadas se o Service for chamado fora da rota HTTP (ex.: via fila)?
2. O que acontece exatamente no milissegundo em que `now === challenge.endsAt`?
3. Quais erros de domínio (`AppError`) devem ser lançados em cada caso?

Somente após responder aos 3 pontos, gere o arquivo TypeScript final.
```

### 3. ReAct: O Loop dos Agentes de Engenharia

Agentes modernos (inclusive o que você usa no seu editor ou CLI) operam em **ReAct**:
1. **Thought:** *"O teste `register-challenge-progress-service.spec.ts` falhou com 500 em vez de 409. Preciso ler o `app.ts` para ver como o `setErrorHandler` trata `AppError`."*
2. **Action:** `read_file('src/app.ts')`.
3. **Observation:** *"O `setErrorHandler` verifica `error instanceof AppError`, mas `ChallengeExpiredError` estava herdando de `Error`."*
4. **Thought & Action:** Corrigir a herança para `AppError` e rodar `vitest`.

### 4. Tree of Thought (ToT): Decisões Arquiteturais com Trade-offs

Para escolher entre soluções, peça ramificação explícita com critérios de corte:

```text
Precisamos processar métricas pesadas de GPS após o sync do treino no Atleta Pro.
Explore 3 arquiteturas distintas (Ramo A: síncrono no request HTTP; Ramo B: fila em SQLite + worker em processo separado; Ramo C: microsserviço + Redis).

Para cada ramo, avalie:
- Aderência ao requisito Local-First (rodar offline no PC sem Docker obrigatório)
- Risco de bloquear o Event Loop do Fastify
- Complexidade operacional

Descarte os ramos que violarem o requisito Local-First e justifique o ramo vencedor com seu principal trade-off.
```

---

## 2B.3 Blindagem de Prompts Complexos e Structured Outputs

Analise a anatomia de um **System Prompt profissional** (como o Prompt de Entrevista de PRD visto no Capítulo 2). Ele não funciona por acaso — ele usa 4 travas de engenharia:

1. **Papel + Objetivo Mensurável:** define quem o modelo é e o que o artefato final precisa responder.
2. **Protocolo de Estado Interno Oculto:** *"Mantenha um JSON interno durante a coleta; o usuário nunca deve ver esse JSON antes do final."* Isso separa **memória de estado** da **camada de conversação**.
3. **Restrições Negativas Explícitas:**
   - *"Não faça perguntas duplas."*
   - *"Não invente detalhes técnicos não informados; se usar default, marque como hipótese."*
   - *"Não inclua campos vazios no JSON final."*
4. **Structured Output (Contrato de Saída):** exige um **Esqueleto Markdown** exato + um **Schema JSON** com chaves fixas em inglês e valores em português.

> 💡 **Dica de Produção:** Nunca confie apenas no prompt para garantir JSON válido. Na sua aplicação Node.js/TypeScript, sempre passe a resposta do LLM por um **`zod.safeParse()`** (ou `response_format: { type: 'json_schema' }` na API do provedor). Se falhar, dispare uma rodada de auto-correção enviando o erro do Zod de volta ao modelo.

---

## 2B.4 Prompt Evals: O Ciclo Pull → Refactor → Eval → Push

Em projetos sérios (como nos fluxos de engenharia de prompts com LangSmith / suítes de avaliação), **prompt é código**: ele é versionado, testado e medido.

O ciclo profissional tem 4 passos:
1. **Pull:** baixar a versão atual do prompt (ex.: `v1`) e o dataset de casos reais que falharam em produção.
2. **Refactor:** aplicar técnicas (Persona, CoT, Few-shot, Restrições Negativas, Schema) para criar a `v2`.
3. **Eval:** rodar automaticamente `v1` e `v2` contra o mesmo dataset e medir pontuações objetivas.
4. **Push:** só promover `v2` para produção se ela bater `v1` nas métricas sem regressão.

### As 4 Métricas Fundamentais de um Eval

- **Schema Compliance (Binária 0/1):** o JSON retornado passa no `schema.safeParse()`?
- **Correctness (0 a 1):** as regras de negócio, status HTTP ou campos obrigatórios estão tecnicamente corretos?
- **Zero Hallucination (Binária 0/1):** o modelo inventou dependências, endpoints ou números não fornecidos?
- **Constraint Adherence (0 a 1):** respeitou restrições negativas (ex.: não usou `any`, não deixou campos vazios, não fez pergunta dupla)?

### Exemplo Prático em TypeScript + Vitest (`eval-prd-json.spec.ts`)

Você não precisa de um ecossistema paralelo para começar a testar prompts. Veja como validar o contrato do **JSON de PRD** do Capítulo 2 usando **Zod + Vitest**:

```ts
// src/evals/prd-json-eval.spec.ts
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

const prdSchema = z.object({
  meta: z.object({
    product: z.string().min(1),
    feature: z.string().min(1),
    version: z.string().min(1),
  }),
  goals: z
    .array(
      z.object({
        goal: z.string().min(1),
        metric: z.string().min(1),
        target: z.string().min(1),
      }),
    )
    .min(1),
  functional_requirements: z
    .array(
      z.object({
        id: z.string().regex(/^FR-\d{3}$/),
        name: z.string().min(1),
        main_flow: z.array(z.string().min(1)).min(1),
        priority: z.enum(['high', 'medium', 'low']),
      }),
    )
    .min(1),
  risks: z
    .array(
      z.object({
        risk: z.string().min(1),
        probability: z.enum(['low', 'medium', 'high']),
        mitigation: z.array(z.string().min(1)).min(1),
        contingency_plan: z.string().min(1),
      }),
    )
    .min(1),
})

function hasEmptyStrings(obj: unknown): boolean {
  if (typeof obj === 'string') return obj.trim() === ''
  if (Array.isArray(obj)) return obj.some(hasEmptyStrings)
  if (obj && typeof obj === 'object') {
    return Object.values(obj).some(hasEmptyStrings)
  }
  return false
}

describe('Eval — Contrato de Saída do Prompt de PRD', () => {
  it('v2 deve cumprir 100% do schema e não conter campos vazios', () => {
    const modelOutput = {
      meta: { product: 'Atleta Pro', feature: 'Desafios', version: '1.0.0' },
      goals: [{ goal: 'Retenção', metric: 'Registros/semana', target: '60%' }],
      functional_requirements: [
        {
          id: 'FR-001',
          name: 'Criar desafio',
          main_flow: ['Informar título, meta e data final', 'Persistir desafio'],
          priority: 'high',
        },
      ],
      risks: [
        {
          risk: 'Fuso horário divergente',
          probability: 'medium',
          mitigation: ['Padronizar UTC no servidor'],
          contingency_plan: 'Ajuste administrativo de endsAt',
        },
      ],
    }

    const parsed = prdSchema.safeParse(modelOutput)
    expect(parsed.success).toBe(true)
    expect(hasEmptyStrings(modelOutput)).toBe(false)
  })
})
```

---

## 2B.5 Laboratório Prático (Exercícios Crescentes)

1. **[Fácil — Few-Shot]** Escreva um prompt com 2 exemplos *Few-Shot* para gerar testes unitários no padrão Vitest + `MemoryRepository` deste repositório.
2. **[Médio — Tree of Thought]** Aplique um prompt *ToT* com 3 ramos para decidir entre armazenar rotas GPS em coluna JSON no SQLite vs. tabela separada de pontos vs. arquivo `.gpx` no disco.
3. **[Difícil — Eval Loop]** Pegue um prompt simples (`v1`) que gere um `AppError` ou PRD JSON, liste 3 falhas reais que ele comete, crie a versão `v2` (com restrições negativas + CoT + Few-Shot) e escreva um teste no Vitest que reprove `v1` e aprove `v2`.

---

## 2B.6 Armadilhas Reais em Prompt Engineering

- ❌ **Usar Zero-Shot para tudo:** Sem exemplos (*Few-Shot*) ou raciocínio (*CoT*), o modelo inventa convenções fora do seu projeto.
- ❌ **Editar prompt no escuro sem Eval:** Você conserta um caso na mão e quebra outros três sem perceber.
- ❌ **Confiar em `JSON.parse()` sem validação de schema:** Uma chave renomeada ou campo vazio passa silenciosamente até explodir no banco ou no frontend.

---

## 2B.7 Quadro de Transcrição para o Caderno (1 Página)

```text
+-----------------------------------------------------------------------------+
| DATA: ____/____/______   ARCO: Alabasta   CAP. 2B: Prompt Eng. & Evals      |
+-----------------------------------------------------------------------------+
| 1. A DOR REAL:                                                              |
|    Prompt sem tecnica nem avaliacao (Eval) vira loteria: quebra JSON,       |
|    alucina arquitetura e regride a cada edicao manual.                      |
|                                                                             |
| 2. METAFORA DE ONE PIECE:                                                   |
|    CoT / ReAct / ToT = tecnicas de combate.                                 |
|    Evals (Pull -> Refactor -> Eval -> Push) = Haki da Observacao.           |
|                                                                             |
| 3. MAPA DE TECNICAS + CICLO DE EVAL:                                        |
|    Simples -> Zero/Few-shot | Regra complexa -> CoT | Agente -> ReAct       |
|    Arquitetura -> ToT | Saida -> JSON Schema + Zod safeParse()              |
|                                                                             |
|    [Pull v1] -> [Refactor (Restricoes + CoT)] -> [Eval Dataset] -> [Push]   |
|                                                                             |
| 4. LICAO DE SANGUE (GOTCHA):                                                |
|    Prompt e codigo: sem dataset de teste e validacao de schema (Zod),       |
|    voce nao sabe se a v2 melhorou ou piorou o sistema!                      |
+-----------------------------------------------------------------------------+
```

---

## 2B.8 Resumo (TL;DR)

- Escolha a técnica certa: **Zero-shot** (simples), **Few-shot** (padrão do repo), **CoT** (invariantes), **ReAct** (ferramentas/debug) e **ToT** (decisões arquiteturais).
- Blinde prompts complexos com **Persona**, **Estado Interno Oculto**, **Restrições Negativas** e **Structured Outputs**.
- Nunca promova um prompt sem rodar **Evals** (*Schema Compliance*, *Correctness*, *Zero Hallucination* e *Constraint Adherence*) no ciclo **Pull → Refactor → Eval → Push**.
