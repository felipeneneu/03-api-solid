# Capítulo 3 — O Guia Universal: Como Arquitetar e Construir Qualquer Backend do Zero

**Objetivo de aprendizado:** Ao final deste capítulo, você terá um **método completo em 7 passos** para sair de *qualquer* problema do mundo real (seja um sistema médico, financeiro, logístico ou esportivo) e construir um backend profissional do zero — sabendo **pensar a arquitetura**, **escolher o banco**, **modelar contratos**, **debugar falhas reais** e **entregar código testado**.

**Pré-requisitos:** Capítulos 1 e 2 concluídos.

---

## 3.1 A Dor Real: A Síndrome da Tela em Branco

Você sabe configurar o estaleiro e sabe escrever um `Service` no Fastify. Mas quando aparece um projeto inédito — *"Preciso de um backend para agendamento de consultas médicas com fila de espera e webhook de pagamento"* — muita gente trava:
- *Qual tabela eu crio primeiro?*
- *Coloco tudo em um serviço só ou separo?*
- *Uso SQLite, PostgreSQL ou fila?*
- *Como sei se minha arquitetura aguenta crescer sem virar espaguete?*

> 🧠 **Conceito — A Metáfora do Mestre Tom (Laugh Tale / Water 7):**
> Mestre Tom não sabia construir apenas um modelo de navio: ele dominava os **princípios da engenharia naval**. Quando mudava o mar (ou o domínio do software), os princípios continuavam os mesmos. Dominar este capítulo é conquistar independência técnica para **qualquer** backend.

---

## 3.2 O Framework Universal em 7 Passos (Do Zero ao Deploy)

Sempre que iniciar um backend inédito, execute esta sequência sem pular etapas:

### Passo 1 — Extrair Domínio, Fronteiras e Invariantes (`SPEC.md`)
Antes de pensar em tabelas, liste:
- **Atores:** Quem chama o sistema? (usuário final, app offline, webhook externo, cron job).
- **Comandos (Escrita) vs. Consultas (Leitura):** O que altera estado vs. o que apenas lê dados?
- **Invariantes (RNs críticas):** O que *nunca* pode acontecer mesmo sob concorrência? (Ex.: *"Dois pacientes não podem reservar o mesmo horário com o mesmo médico"*; *"Um treino offline não pode ser duplicado no `/sync`"*).

### Passo 2 — System Design Quantitativo e Escolha de Infraestrutura
Faça as contas de padaria:
- Quantas requisições por segundo no pico?
- Qual o tamanho máximo de um payload? (Se passar de 1 MB, ajuste `bodyLimit` ou use *streaming* / upload direto).
- Precisa de **transação ACID** (dinheiro, estoque, agendamento)? → Banco relacional (SQLite WAL para local/single-node; PostgreSQL para multi-instância em nuvem).
- Há trabalho pesado (> 200ms) ou chamada a API externa lenta? → **Nunca segure a requisição HTTP**: grave o evento e processe em fila/worker assíncrono.

### Passo 3 — Instanciar o Estaleiro Universal (`src/*`)
Crie o repositório a partir do template do Capítulo 1 (`tsconfig.json` estrito, `biome.json`, `vitest.config.ts`, `src/env/index.ts` com Fail-Fast, `src/app.ts` com `setErrorHandler` e `src/server.ts` com *Graceful Shutdown*).

### Passo 4 — Modelagem de Dados Orientada a Fluxos (`src/db/schemas/`)
Modele as tabelas pensando em **como os dados são consultados**:
- Use `UUID` (`text`) ou chaves naturais idempotentes (`client_activity_id`) para evitar colisões.
- Adicione índices (`index()`) nas colunas usadas em `WHERE` e `ORDER BY` frequentes (ex.: `athlete_id`, `created_at`).
- Prefira timestamps em ISO-8601 UTC ou epoch milissegundos — nunca horário local ambíguo sem fuso.

### Passo 5 — Contratos e Fronteiras (`src/repositories/*-repository.ts`)
Defina as interfaces antes de escrever SQL. Pergunte: *"O que o meu Service precisa pedir ao armazém?"*.
Mantenha a interface enxuta e expressiva (`findById`, `create`, `findManyByAthleteId`).

### Passo 6 — TDD nos Services com `InMemoryRepository` (`src/services/`)
Escreva o `*-service.ts` e o `*-service.spec.ts` **antes** de criar rotas HTTP.
- Teste o caminho feliz;
- Teste **cada Regra de Negócio** violada (`expect(...).rejects.toBeInstanceOf(...)`);
- Teste casos de borda (array vazio, valor zero, data limite com `vi.useFakeTimers()`).

### Passo 7 — Infraestrutura, Contratos HTTP e Blindagem (`src/repositories/drizzle/`, `src/http/`)
Implemente o repositório Drizzle real, crie as `factories`, escreva os `controllers` validando tudo com `Zod` e adicione testes de integração ponta a ponta com `app.inject()`.

---

## 3.3 Estudo de Caso Completo: Aplicando os 7 Passos em um Novo Domínio (Agendamento Médico)

Para provar que você consegue criar **qualquer** backend e não apenas o do App Atleta Pro, veja o mesmo método aplicado em 60 segundos a um sistema de **Clínica Médica**:

1. **Invariante crítica:** Não permitir dois agendamentos para o mesmo `doctorId` no mesmo `slotIso`.
2. **Contrato (`src/repositories/appointments-repository.ts`):** `findByDoctorAndSlot(doctorId, slotIso)` + `create(...)`.
3. **Service (`src/services/book-appointment-service.ts`):**

```ts
// src/services/book-appointment-service.ts
import { AppError } from './errors/app-error.js'

export interface AppointmentsRepository {
  findByDoctorAndSlot(
    doctorId: string,
    slotIso: string,
  ): Promise<{ id: string } | null>
  create(data: {
    doctorId: string
    patientId: string
    slotIso: string
  }): Promise<{ id: string; doctorId: string; patientId: string; slotIso: string }>
}

export class SlotAlreadyBookedError extends AppError {
  constructor() {
    super('This time slot is already booked.', 409, 'SLOT_ALREADY_BOOKED')
  }
}

export class BookAppointmentService {
  constructor(private appointmentsRepository: AppointmentsRepository) {}

  async execute(input: {
    doctorId: string
    patientId: string
    slotIso: string
  }) {
    const conflict = await this.appointmentsRepository.findByDoctorAndSlot(
      input.doctorId,
      input.slotIso,
    )

    if (conflict) {
      throw new SlotAlreadyBookedError()
    }

    const appointment = await this.appointmentsRepository.create(input)
    return { appointment }
  }
}
```

> 🔧 **Na prática (Atenção de Engenheiro Sênior):** E se dois pacientes clicarem exatamente no mesmo milissegundo (*Race Condition*)? A checagem no Service passa para os dois! Como resolvemos na vida real? Com uma **restrição `UNIQUE(doctor_id, slot_iso)` no banco de dados**! O banco garante atomicidade; o Service garante a regra de negócio legível. **Esse é o nível de raciocínio que separa um júnior de um profissional.**

---

## 3.4 Como Debugar Problemas Difíceis em Produção

Quando algo quebrar de verdade, siga este roteiro de investigação:
1. **Reproduza em um teste automatizado (`*.spec.ts`)** antes de tentar corrigir às cegas. Se você não consegue reproduzir no teste, não tem certeza de que corrigiu.
2. **Isole a camada:** O erro ocorreu na validação (Zod `400`), na regra de negócio (Service `4xx`), na query SQL (Drizzle/SQLite) ou na rede/JSON (`bodyLimit`, CORS, timeout)?
3. **Verifique estado e concorrência:** Logs estruturados com `request.id` e `clientActivityId` permitem rastrear exatamente qual requisição falhou sem poluir o terminal.

---

## 3.5 Laboratório Prático (Exercícios)

1. **[System Design]** Escolha um domínio novo (ex.: *Controle de Estoque de Loja* ou *Sistema de Entregas*) e escreva os Passos 1 e 2 (Invariantes críticas + Estimativa de volume + Trade-offs de banco).
2. **[Código na Raça]** Implemente o `MemoryAppointmentsRepository` e um `book-appointment-service.spec.ts` testando agendamento válido e conflito de horário (`SlotAlreadyBookedError`).
3. **[Concorrência]** Explique por que apenas `if (conflict)` no código TypeScript não basta contra *race conditions* e como o índice `UNIQUE` no SQLite/Postgres resolve isso.

---

## 3.6 Quadro de Transcrição para o Caderno (1 Página)

```text
+-----------------------------------------------------------------------------+
| DATA: ____/____/______   ARCO: Laugh Tale   CAP. 3: Qualquer Backend        |
+-----------------------------------------------------------------------------+
| 1. A DOR REAL:                                                              |
|    Travar diante de um dominio novo sem saber por onde comecar, qual banco  |
|    escolher ou como evitar bugs de concorrencia (race conditions).          |
|                                                                             |
| 2. METAFORA DE ONE PIECE:                                                   |
|    Mestre Tom: quem domina os principios da carpintaria naval constroi      |
|    qualquer navio, independente do mar ou da missao.                        |
|                                                                             |
| 3. OS 7 PASSOS UNIVERSAIS:                                                  |
|    1.SPEC (RFs/RNs) -> 2.System Design -> 3.Estaleiro -> 4.Schemas DB ->   |
|    5.Interfaces Repo -> 6.Services + InMemory TDD -> 7.Drizzle + HTTP       |
|                                                                             |
| 4. LICAO DE SANGUE (GOTCHA):                                                |
|    Validacao no Service evita erro logico; mas apenas UNIQUE / Transacao    |
|    ACID no banco protege contra Race Conditions no mesmo milissegundo!      |
+-----------------------------------------------------------------------------+
```

---

## 3.7 Resumo (TL;DR)

- Os **7 Passos Universais** permitem sair de qualquer ideia para um backend sólido, testável e escalável.
- **Race Conditions** e **volume de payload** são pensados no System Design, nunca depois do incêndio em produção.
- Com o **Livro 1** concluído, você domina o método, a mentalidade e o workflow profissional. Agora partimos para o **Livro 2**, construindo do zero e linha por linha todo o **Backend Local-First do App Atleta Pro**.
