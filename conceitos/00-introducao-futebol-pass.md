# Livro: Construindo o PeladaPass do Zero (Arquitetura SOLID em Node.js)

> *"Não basta saber copiar o navio do estaleiro. Um verdadeiro navegador sabe construir outro barco do zero, em qualquer mar, com a mesma engenharia."* — **Silvers Rayleigh**

Este livro paralelo em `conceitos/` traduz **cada passo técnico** que você construiu no `03-api-solid` (GymPass) para um **domínio inédito de Futebol**: o **PeladaPass** — uma API para jogadores encontrarem quadras próximas, confirmarem presença em partidas e validarem a entrada com o organizador.

---

## 1. Mapa de Tradução de Domínio (GymPass → PeladaPass)

| Conceito no `03-api-solid` | Equivalente no **PeladaPass** (Futebol) | Papel Arquitetural |
| :--- | :--- | :--- |
| `User` (`users`) | `Player` (`players`) | Jogador cadastrado na plataforma |
| `Gym` (`gyms`) | `Arena` (`arenas`) | Quadra / campo society com latitude e longitude |
| `CheckIn` (`check_ins`) | `Presence` (`presences`) | Confirmação de presença do jogador na arena |
| `RegisterService` | `RegisterPlayerService` | Cadastro com hash de senha (`bcryptjs`) |
| `AuthenticateService` | `AuthenticatePlayerService` | Login com prevenção de *User Enumeration* |
| `GetUserProfileService` | `GetPlayerProfileService` | Busca segura de perfil |
| `CreateGymService` | `CreateArenaService` | Cadastro de nova quadra/campo |
| `SearchGymsService` | `SearchArenasService` | Busca paginada (20/pág) por nome da arena |
| `FetchNearbyGymsService` | `FetchNearbyArenasService` | Busca de quadras num raio de até 10 km |
| `CheckInService` | `ConfirmPresenceService` | Confirma presença se distância ≤ 100 m e máx. 1 jogo/dia |
| `ValidateCheckInService` | `ValidatePresenceService` | Organizador valida presença em até 20 min |
| `FetchUserCheckInsHistoryService` | `FetchPlayerMatchesHistoryService` | Histórico paginado (20/pág) |
| `GetUserMetricsService` | `GetPlayerMetricsService` | Contagem total de peladas jogadas |

---

## 2. Especificação do PeladaPass (RFs, RNs e RNFs)

### Requisitos Funcionais (RFs)
- [x] Deve ser possível cadastrar um jogador;
- [x] Deve ser possível autenticar um jogador;
- [x] Deve ser possível obter o perfil do jogador logado;
- [x] Deve ser possível obter o número total de partidas confirmadas pelo jogador;
- [x] Deve ser possível listar o histórico de presenças do jogador;
- [x] Deve ser possível buscar arenas próximas (até 10 km);
- [x] Deve ser possível buscar arenas pelo nome;
- [x] Deve ser possível confirmar presença em uma arena;
- [x] Deve ser possível validar a presença de um jogador;
- [x] Deve ser possível cadastrar uma arena.

### Regras de Negócio (RNs)
- [x] Não deve ser possível cadastrar jogador com e-mail duplicado;
- [x] O jogador não pode confirmar presença 2 vezes no mesmo dia;
- [x] O jogador só pode confirmar presença se estiver a no máximo 100 metros da arena;
- [x] A presença só pode ser validada até 20 minutos após criada;
- [ ] Apenas organizadores (`ADMIN`) poderão validar presenças e cadastrar arenas *(próximo arco)*.

### Requisitos Não-Funcionais (RNFs)
- [x] Senha criptografada com `bcryptjs`;
- [x] Persistência em banco relacional (SQLite / LibSQL via Drizzle ORM);
- [x] Listagens paginadas em 20 itens por página;
- [ ] Identificação via JWT *(próximo arco)*.

---

## 3. Índice do Livro
1. [Capítulo 1 — Fundação do Estaleiro & Modelagem Relacional com Drizzle](./01-fundacao-e-modelagem-drizzle.md)
2. [Capítulo 2 — SOLID, Casos de Uso, Testes Unitários & Drizzle Repositories](./02-solid-repositorios-e-casos-de-uso.md)
3. *(Em breve — Módulo 6: Controllers, HTTP, JWT & Testes E2E)*
