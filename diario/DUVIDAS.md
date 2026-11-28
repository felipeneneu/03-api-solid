# ❓ Pergaminho de Dúvidas do Capitão (Sabatina & Conceitos)

> *"Um marinheiro que não faz perguntas navega às cegas. Cada dúvida registrada aqui é um recife que você aprendeu a desviar."*  
> — **Silvers Rayleigh**

Este documento é o registro vivo de todas as dúvidas conceituais, reflexões e debates técnicos entre o **Capitão Felipe** e o mentor **Silvers Rayleigh** durante a travessia pelo mar do backend Node.js.

---

## 🧭 Arco 02: Alabasta (Fastify, TypeScript, REST & Banco de Dados)

### 📌 Dúvida 01: O Node.js não entende TypeScript por padrão?
* **Pergunta do Capitão:** *"No Node 18 do professor, ele diz que o Node não entende TypeScript por padrão e precisa converter para JavaScript?"*
* **Explicação do Rayleigh:**  
  A fornalha do Node (a engine Google V8) só queima **JavaScript puro (ECMAScript)**. O TypeScript é apenas a planta de engenharia naval de Water 7: serve para guiar o carpinteiro durante o desenvolvimento (*compile-time*). Antes de executar, todo tipo, interface ou generic é arrancado (*strip/transpilação*).
* **Conceito Chave:** *Compile-time (design-time) vs Runtime*.

---

### 📌 Dúvida 02: A tipagem do TypeScript não valida a requisição HTTP?
* **Pergunta do Capitão:** *"Minha validação não deixaria passar, certo? (Ao receber dados errados na rota HTTP)"*
* **Explicação do Rayleigh:**  
  A maior armadilha de marinheiros novatos: como o TypeScript evapora na compilação, em tempo de execução ele **não existe mais**. Se um usuário enviar `{ "preco": "gratis" }` pela rede, o Node em JS puro recebe essa string diretamente. Por isso, a tipagem estática sozinha não protege a fronteira; é mandatório usar um validador de schema em *runtime* (como o **Zod**).
* **Conceito Chave:** *Static Types vs Runtime Validation*.

---

### 📌 Dúvida 03: Ainda preciso do `tsx` mesmo usando o Node 24?
* **Pergunta do Capitão:** *"Ainda preciso usar tsx para rodar typescript? Tô perguntando porque estou com o Node 24."*
* **Explicação do Rayleigh:**  
  O Node 24 trouxe o modo nativo experimental (*strip-only*), mas ele encalha em duas pedras afiadas:
  1. Obriga colocar `.ts` no final de todos os imports relativos (`ERR_MODULE_NOT_FOUND`).
  2. Não suporta sintaxes que geram código em runtime como `enums` (`ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`) e path aliases.  
  O `tsx` usa o motor `esbuild` por baixo dos panos e resolve tudo sem atritos, com recarga a quente instantânea.
* **Conceito Chave:** *Tooling de desenvolvimento vs Native Node Strip-Types*.

---

### 📌 Dúvida 04: Por que o ESLint quebrou silenciosamente na instalação?
* **Pergunta do Capitão:** *"Instalei o eslint mas não tá funcionando / TypeError: Cannot read properties of undefined (reading 'Intrinsic')"*
* **Explicação do Rayleigh:**  
  O pacote `@rocketseat/eslint-config` foi criado para o ecossistema do TypeScript 5. No ano de 2026, o `npm i -D typescript` instalou o novíssimo TypeScript 7, que mudou a estrutura interna do compilador (`TypeFlags`). A correção definitiva foi fixar a versão estável compatível: `typescript@^5.7.3`.
* **Conceito Chave:** *Compatibilidade de ecossistema e travamento de versões (Semantic Versioning)*.

---

### 📌 Dúvida 05: Por que o mundo real não usa arquivos JSON como banco de dados?
* **Reflexão do Capitão:** *"É fácil invadir, não é performático para múltiplos acessos concorrentes e a chance de bugar a escrita é imensa."*
* **Lapidação Técnica do Rayleigh:**  
  Exatamente: escritas simultâneas causam **Condições de Corrida (*Race Conditions*)** e corrompem o arquivo. Não há suporte a **Transações (ACID)**. E buscar dados exige ler o arquivo inteiro na memória RAM (I/O pesado), enquanto bancos de dados usam **Índices em Árvore (B-Tree)** para buscas em microssegundos.
* **Conceito Chave:** *Concorrência, Integridade Relacional e Indexação*.

---

### 📌 Dúvida 06: Knex.js vs Drizzle ORM — Qual a diferença e por que aprender Knex?
* **Pergunta do Capitão:** *"Ele vai usar Knex, eu já trabalhei com Drizzle ORM. Qual a diferença entre eles?"*
* **Explicação do Rayleigh:**  
  * **Knex.js (2013):** Query builder clássico. Canhão de pólvora: robusto, presente em milhares de sistemas legados de grandes empresas. Tipagem foi adicionada por fora.
  * **Drizzle ORM (Moderno):** Headless ORM TypeScript-First. Mira laser do Vegapunk: inferência estrita de tipos em tempo real a partir do schema em código.
  * **Por que Knex agora?** Para aprender a mecânica pura de conexão, pool e migrations (`up`/`down`) sem a "mágica" que mascara o funcionamento interno do banco de dados.
* **Conceito Chave:** *Query Builders vs Modern Headless ORMs*.


---

### 📌 Dúvida 07: O Erro `Delete ␍` (`prettier/prettier`) no Windows
* **Pergunta do Capitão:** *"Estou com esses erros 'Delete ␍' sendo que tá certo meu database.ts"*
* **Explicação do Rayleigh:**  
  O código TypeScript estava 100% perfeito! O problema é uma guerra histórica de sistemas operacionais: o caractere `␍` é o **Carriage Return (`\r`)**. No Windows, o final de cada linha é gravado como `CRLF` (`\r\n`), enquanto no Linux/Mac é apenas `LF` (`\n`). O Prettier vem de fábrica exigindo o padrão Linux (`LF`), acusando erro em cada quebra de linha do Windows!
* **Solução de Engenharia:**  
  1. Criamos um arquivo `.prettierrc` definindo `"endOfLine": "auto"` (para aceitar qualquer formato sem chiar) junto com `"semi": false` e `"singleQuote": true`.
  2. Adicionamos `"files.eol": "\n"` no `.vscode/settings.json` para que o editor sempre salve novos arquivos no padrão universal.
* **Conceito Chave:** *Quebras de linha (CRLF vs LF) e compatibilidade cross-platform*.


---

### 📌 Dúvida 08: Por que o TypeScript exigiu `.js` na importação (`ts(2835)`)?
* **Pergunta do Capitão:** *"Os caminhos de importação relativos precisam de extensões de arquivo explícitas nas importações do ECMAScript quando '--moduleResolution' for 'node16' ou 'nodenext'. Você quis dizer './database.js'?ts(2835)"*
* **Explicação do Rayleigh:**  
  O arquivo `tsconfig.json` estava com `"module": "node20"` configurado. No modo `node16/nodenext`, o compilador do TypeScript adota a especificação estrita do Node ESM, que proíbe importar arquivos relativos sem a extensão do arquivo compilado (`./database.js`).
* **Solução de Engenharia:**  
  Como usamos o `tsx` e o ecossistema moderno do Node, configuramos `"module": "esnext"` e `"moduleResolution": "bundler"` no `tsconfig.json`. Isso permite a importação limpa e idiomática (`import { knex } from './database'`) sem extensões manuais.
* **Conceito Chave:** *Module Resolution (NodeNext vs Bundler) e resolução de módulos em ESM*.


---

### 📌 Dúvida 09: SyntaxError: The requested module 'knex' does not provide an export named 'knex'
* **Pergunta do Capitão:** *"No vídeo o professor escreveu `import { knex as setupKnex } from 'knex'`, mas o meu Node explode dizendo que não existe exportação chamada 'knex'. Por quê?"*
* **Explicação do Rayleigh:**  
  O Knex é uma biblioteca construída no formato **CommonJS** (`module.exports = knex`). Em ambientes antigos de Node com CJS, o compilador criava propriedades nomeadas sintéticas. No entanto, no **Node 24** rodando com **ESM nativo (`"type": "module"`)**, o Node segue as regras estritas da especificação ECMAScript: módulos CJS que exportam a si mesmos como função só podem ser importados via **Default Export** (`import setupKnex from 'knex'`).
* **Solução de Engenharia:**  
  Trocar `import { knex as setupKnex } from 'knex'` por `import setupKnex from 'knex'`. Para importar tipos, usar type-only imports: `import type { Knex } from 'knex'`.
* **Conceito Chave:** *Interoperabilidade ESM vs CommonJS e Default Exports*.


---

### 📌 Dúvida 10: Error: tsx must be loaded with --import instead of --loader (Node 24 & Knex CLI)
* **Pergunta do Capitão:** *"Ao rodar `npm run knex`, deu erro: `tsx must be loaded with --import instead of --loader`. Qual é esse erro?"*
* **Explicação do Rayleigh:**  
  No Node 18, loaders customizados de TypeScript eram registrados com a flag experimental `--loader tsx`. A partir do **Node 20.6+** (e no seu **Node 24**), essa flag foi descontinuada e substituída pela flag padrão `--import tsx`. Além disso, no Windows, o caminho `./node_modules/.bin/knex` aponta para um script bash/cmd, enquanto o arquivo JavaScript real da CLI do Knex fica em `./node_modules/knex/bin/cli.js`.
* **Solução de Engenharia:**  
  Atualizar o script no `package.json` para:  
  `"knex": "node --import tsx ./node_modules/knex/bin/cli.js"`
* **Conceito Chave:** *Deprecação da flag `--loader` em favor de `--import` a partir do Node 20+ e resolução de executáveis no Windows*.


---

### 📌 Dúvida 11: Ainda preciso usar o pacote `dotenv` no Node?
* **Pergunta do Capitão:** *"Ainda preciso usar dotenv no node?"*
* **Explicação do Rayleigh:**  
  A resposta curta para o seu **Node 24** é: **Não, para ler arquivos `.env` básicos o pacote `dotenv` não é mais obrigatório!**
  A partir do Node 20.6+, o Node introduziu suporte nativo a arquivos de ambiente via flag de terminal (`node --env-file=.env`), e a partir do Node 21.7+, adicionou a função nativa `process.loadEnvFile()`.
* **Por que ainda usamos ou vemos em projetos?**  
  1. O curso foi gravado no Node 18, onde o suporte nativo ainda não existia.  
  2. Carregamento condicional em código (ex: alternar para `.env.test` durante testes automatizados).  
  3. **A Lição de Ouro:** Ler `.env` é apenas metade da batalha. O perigo real não é *ler* o arquivo, mas sim **validar** se as variáveis estão presentes e com o tipo correto. Nem o `dotenv` nem o Node nativo validam isso; essa responsabilidade é do **Zod**.
* **Conceito Chave:** *Nativismo de `.env` no Node moderno vs Validação de Schema em Runtime*.


---

### 📌 Dúvida 12: ZodError: Invalid input: expected number, received string (PORT no .env)
* **Pergunta do Capitão:** *"ZodError: Invalid input: expected number, received string no PORT. Consegui esse erro!"*
* **Explicação do Rayleigh:**  
  No sistema operacional e no Node.js, **toda e qualquer variável em `process.env` é lida como uma string de texto (`string`)**, mesmo se você escrever `PORT=3335` sem aspas. Quando o Zod vê `z.number()`, ele é intransigente: *"Você me prometeu um número, mas recebi a string '3335'!"*.
* **Solução de Engenharia:**  
  Usar a coerção de tipos do Zod: **`z.coerce.number().default(3333)`**.  
  O `.coerce` força a conversão do dado de entrada (fazendo `Number(val)`) antes de validar a regra.
* **Conceito Chave:** *Coerção de tipos (Type Coercion) no Zod e a natureza em string de `process.env`*.

---

### 📌 Dúvida 13: TypeScript acusando sobrecarga inválida em `.set('Cookie', cookies)` no Supertest
* **Pergunta do Capitão:** *"Estou com Erro: Nenhuma sobrecarga corresponde a esta chamada... O argumento do tipo 'string[] | undefined' não é atribuível ao parâmetro do tipo 'string[]'."*
* **Explicação do Rayleigh:**  
  O método `createTransactionResponse.get('Set-Cookie')` do Supertest retorna `string[] | undefined` porque o compilador não pode adivinhar em tempo de compilação se a resposta HTTP conterá ou não esse cabeçalho. Já o método `.set('Cookie', ...)` exige obrigatoriamente uma `string` ou `string[]`, rejeitando `undefined`.
* **Solução de Engenharia:**  
  Utilizar o operador de coalescência nula (**Nullish Coalescing Operator**):  
  `.set('Cookie', cookies ?? [])`  
  Caso o valor seja `undefined`, o fallback entrega um array vazio `[]`, satisfazendo a tipagem estrita.
* **Conceito Chave:** *Type Narrowing, Nullish Coalescing (`??`) e Headers Opcionais em Testes*.

---

### 📌 Dúvida 14: Limpeza do Banco de Testes: `beforeEach` (Rollback + Latest) vs `beforeEach` (Latest) + `afterEach` (Rollback)
* **Pergunta do Capitão:** *"Na aula ele usou `beforeEach` com rollback e latest juntos. Eu imaginei que fazer latest no `beforeEach` e rollback no `afterEach` faz a mesma coisa, certo?"*
* **Explicação do Rayleigh:**  
  Em condições normais de teste passando, ambas as abordagens limpam o banco. Porém, a prática sênior de executar o `rollback` junto com o `latest` dentro do **`beforeEach`** traz duas vantagens decisivas de resiliência:
  1. **Tolerância a Falhas e Quedas (`Ctrl + C`):** Se a suíte de testes for interrompida no meio (queda de energia, aborto manual ou travamento), o `afterEach` nunca executa, deixando o banco sujo. Na próxima execução, o `beforeEach` isolado falharia. Colocando o rollback no início do próximo teste, você garante um estado limpo não importa o desastre anterior.
  2. **Preservação da Cena do Crime (Post-Mortem Debugging):** Se um teste quebrar, o `afterEach` apaga todas as tabelas imediatamente. Limpando no `beforeEach`, o banco após a falha fica preservado no disco para inspeção visual (via DBeaver ou SQLite Viewer), permitindo entender o porquê do erro.
* **Conceito Chave:** *Princípio da Tábula Rasa, Idempotência de Testes e Post-Mortem Debugging*.



---

## ⚔️ Sabatinas de Haki (Perguntas do Mentor & Respostas do Capitão)

### 🎯 Sabatina 01: O Poder do `.index()` nas Catacumbas do Banco
* **Pergunta do Mentor Rayleigh:**  
  *"Na sua segunda migration (`add-session-id-to-transactions`), você adicionou a coluna `session_id` com `.index()`. Se essa tabela tiver 1.000.000 de transações no futuro, qual a diferença real entre buscar por uma coluna COM índice versus SEM índice? O que o banco faz por baixo dos panos?"*
* **Transcrição da Resposta do Capitão Felipe:**  
  > *"add o index vc ja prepara o banco para receber bastante consultas no index() tornando ele um valor altamente buscado usando index, alem de garantir performance com a busca"*
* **Veredito do Rayleigh (APROVADO COM LOUVOR):**  
  Perfeito! A mecânica por baixo dos panos:  
  * **Sem índice:** O banco executa um *Full Table Scan* ($O(N)$), lendo 1.000.000 de linhas uma por uma do disco para encontrar os registros.
  * **Com índice:** O banco gera uma estrutura em árvore ordenada (**B-Tree**), permitindo busca binária ($O(\log N)$). A busca de 1 milhão de registros cai de segundos para milissegundos com apenas 2 a 3 saltos de ponteiro.

---

### 🎯 Sabatina 02: A Lei de Sangue das Migrations (Imutabilidade)
* **Pergunta do Mentor Rayleigh:**  
  *"Se você descobrir que precisa de um novo campo na tabela, por que você NUNCA DEVE abrir o arquivo antigo da primeira migration e adicionar a linha lá? O que acontece com o banco de dados do seu colega de equipe se você fizer isso?"*
* **Transcrição da Resposta do Capitão Felipe:**  
  > *"Por regra vc nunca deve alterar migrations afinal se vc ja compartilhou essa migration o banco nunca mais vai ler ela se vc mudar nunca vai atualizar, vc so consegue mudar uma migration se ela nao subiu para producao ou para a equipe ai sim consegue mudar, caso contrario cria outra migration nomeando ela como add_nomedocampo-to-table"*
* **Veredito do Rayleigh (APROVADO COM LOUVOR):**  
  Resposta de Engenheiro Sênior! O Knex mantém a tabela interna `knex_migrations` que armazena os arquivos já executados. Uma vez que o arquivo rodou, o banco **nunca mais olha para ele**. Alterar migration antiga gera descompasso silencioso (*drift de schema*) entre desenvolvimento e produção. A regra de ouro é sempre criar uma migration incremental (`alterTable`).


---

### 🎯 Sabatina 03: Status Code Semântico no `GET /transactions/:id`
* **Pergunta do Mentor Rayleigh:**  
  *"Se um marinheiro tentar buscar um ID que não existe no banco de dados, o `first()` vai retornar `undefined`. 1. Qual é o Status Code HTTP que a sua API vai responder para o cliente hoje? 2. Esse status code está correto? Qual seria o ideal?"*
* **Transcrição da Resposta do Capitão Felipe:**  
  > *"1 - a - vai retornar 500 Internal Server Error, b - deveria retornar um 404 not found"*
* **Veredito do Rayleigh (REFINAMENTO TÉCNICO IMPORTANTE):**  
  * **O Gotcha do 500 vs 200:** Quase! Na verdade, **o Fastify responde 200 OK**! Como você não tentou acessar nenhuma propriedade de `transaction` (não fez `transaction.title`), nenhum erro de execução ocorre. O Fastify simplesmente serializa `{ transaction: undefined }` como `{}` e cospe `200 OK` para o cliente! Esse é um perigo silencioso: o cliente acha que a busca foi um sucesso, mas recebe um objeto vazio.
  * **O Status Correto:** Você acertou em cheio na parte **b**: o padrão REST exige estritamente um **`404 Not Found`** quando o recurso não existe na base de dados (`if (!transaction) return reply.status(404).send()`).

---

### 🎯 Sabatina 04: A Matemática do Livro-Razão (Ledger) com Números Negativos
* **Pergunta do Mentor Rayleigh:**  
  *"Por que salvar débitos como números negativos (`amount * -1`) simplificou a rota `/summary` com `.sum('amount')`? O que você teria que fazer se salvasse tudo como positivo?"*
* **Transcrição da Resposta do Capitão Felipe:**  
  > *"2 - a- sim afinal ele grava numeros negativos direto no banco, b - transformar em negativo registros que tenha where type = debit"*
* **Veredito do Rayleigh (APROVADO COM LOUVOR):**  
  Exatamente! Se você salvasse valores positivos com uma coluna de tipo, para calcular o saldo você teria que fazer condicionais complexas no SQL (`SUM(CASE WHEN type = 'credit' THEN amount ELSE -amount END)`) ou buscar todas as linhas e subtrair na memória RAM do Node. Gravando o débito já como número negativo, uma única função nativa do banco (`.sum('amount')`) resolve a contabilidade inteira em $O(1)$ de código!

---

### 🎯 Sabatina 05: Declaration Merging no TypeScript (`src/@types/knex.d.ts`)
* **Pergunta do Mentor Rayleigh:**  
  *"O que é o poder do Declaration Merging (Module Augmentation) e como ele ajuda no desenvolvimento?"*
* **Transcrição da Resposta do Capitão Felipe:**  
  > *"3 - bom com isso o vscode entende qual tabela estamos trabalhando, quais dados tem nela, quais tipos para cada dado que vai ser armazenado la, sem chance de vc criar propriedade errada que nao existe"*
* **Veredito do Rayleigh (APROVADO COM LOUVOR):**  
  Na mosca! O *Declaration Merging* funde as nossas definições de tipos locais diretamente dentro da interface `Tables` interna do Knex. Com isso, toda chamada a `knex('transactions')` passa a ter IntelliSense absoluto de colunas, autocompletion e validação estrita em tempo de compilação, impedindo erros de digitação de colunas.

---

### 🎯 Sabatina 06: Desacoplamento de `app.ts` e `server.ts` para Testes
* **Pergunta do Mentor Rayleigh:**  
  *"Por que extraímos as rotas e plugins para `src/app.ts` e deixamos o `app.listen()` isolado em `src/server.ts`? O que aconteceria se o Supertest tentasse rodar testes simultâneos importando diretamente um arquivo com `.listen()`?"*
* **Transcrição da Resposta do Capitão Felipe:**  
  > *"Imagina que simultaneamente a gente esta rodando o servidor junto com o teste, iria dar conflito entre eles afinal eu ja reservei a porta rodando meu servidor nela! por isso precisamos separar, o app e o server afinal, no vitest a gente sobe um servidor node nativo na porta predefinida por ele mesmo"*
* **Veredito do Rayleigh (APROVADO COM LOUVOR):**  
  Visão exata de arquitetura! Tentar chamar `.listen()` em ambiente de teste causaria colisão de portas (`EADDRINUSE`) caso o servidor de desenvolvimento já estivesse em execução ou se o Vitest executasse arquivos de teste em paralelo. Separando a instância, o Supertest dispara requisições diretamente contra a camada de abstração em memória (`app.server`), com máxima performance e zero conflito de portas no SO.

---

### 🎯 Sabatina 07: O Perigo Silencioso dos Cookies no `/summary`
* **Pergunta do Mentor Rayleigh:**  
  *"No seu 4º teste, você criou um crédito de 5000 e um débito de 2000, esperando um resumo de 3000. O que teria acontecido com o resultado do saldo se você tivesse esquecido de passar `.set('Cookie', cookies ?? [])` na requisição do débito de 2000?"*
* **Transcrição da Resposta do Capitão Felipe:**  
  > *"iria provavelmente dar um 404 ou 500 afinal ele nao tem informacao para buscar ja que depende do cookie para saber quem e quem no banco"*
* **Veredito do Rayleigh (REFINAMENTO DE OURO):**  
  O perigo é ainda mais traiçoeiro: **não daria erro 404 nem 500!**  
  Na rota `POST /transactions`, caso o cliente não envie cookie, a rota **cria um novo `sessionId` aleatório** e cadastra a transação com sucesso.  
  Portanto, o débito de 2000 seria registrado em nome de **outro usuário fantasma**. Quando você chamasse `GET /transactions/summary` com o seu cookie original, o banco só somaria a transação de 5000!  
  O teste falharia com a asserção: `Expected: { amount: 3000 }, Received: { amount: 5000 }`.  
  Essa é a demonstração prática do poder dos testes E2E: flagrar falhas sutis de contexto e isolamento de usuários!

