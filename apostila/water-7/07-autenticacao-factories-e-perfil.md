# Capítulo 7 — Autenticação, Factory Pattern & Perfil de Usuário

**Arco:** Water 7 (SOLID & Segurança)  
**Tema:** `AuthenticateService`, `factories/make-*`, `GetUserProfileService`, User Enumeration e Contrato de Erro

---

## 1. Pontos-Chave Consolidados na Sabatina
- **Prevenção de User Enumeration:** Nunca diferencie "e-mail não encontrado" de "senha incorreta" na resposta de login. Sempre retorne `InvalidCredentialsError` (400/401).
- **Factory Pattern (`make-*`):** Centraliza a injeção de dependências concretas em um único ponto. Se o Service ganhar um novo repositório no construtor, você atualiza apenas 1 Factory.
- **Exceção de Domínio vs `null`:** Listagens vazias retornam `[]` (ausência esperada). Buscar entidade específica por ID viola uma pré-condição quando não existe -> lance `ResourceNotFoundError`.

---

## 2. Quadro de Transcrição para o Caderno (1 Página)

```text
+------------------------------------------------------------------------------+
| DATA: 2026-12-06 | ARCO: WATER 7 | CONCEITO: AUTH, FACTORIES & GET PROFILE   |
+------------------------------------------------------------------------------+
| 1. O PROBLEMA REAL (A DOR)                                                   |
| - Dizer "email nao existe" no login revela contas validas (User Enumeration).|
| - Dar `new DrizzleRepo()` e `new Service()` em todo controller gera acopla-  |
|   mento e quebra multiplos arquivos quando o construtor do Service cresce.   |
+------------------------------------------------------------------------------+
| 2. A METAFORA DE ONE PIECE                                                   |
| - Factory e a oficina da Galley-La entregando o motor pronto pro Controller. |
| - InvalidCredentialsError unico e a senha secreta contra espioes da CP9.     |
+------------------------------------------------------------------------------+
| 3. DIAGRAMA DE FLUXO (CONTROLLER -> FACTORY -> SERVICE -> REPOSITORY)        |
|                                                                              |
|  [ HTTP Controller ] --> [ makeAuthenticateService() ]                       |
|                                  |                                           |
|                                  +--> new DrizzleUsersRepository()           |
|                                  +--> new AuthenticateService(repo)          |
|                                            |                                 |
|                                   email existe? & bcrypt.compare() ok?       |
|                                      |-- NAO --> throw InvalidCredentials    |
|                                      '-- SIM --> return { user }             |
+------------------------------------------------------------------------------+
| 4. LICAO DE SANGUE (SEGURANCA & CONTRATO)                                    |
| - UX nunca justifica vazar se um email existe na base durante o login.       |
| - NUNCA devolva `password_hash` no JSON do `/me` ou perfil do usuario!       |
| - Ausencia esperada (lista) = `[]` | Pre-condicao quebrada (ID) = `throw`.   |
+------------------------------------------------------------------------------+
```
