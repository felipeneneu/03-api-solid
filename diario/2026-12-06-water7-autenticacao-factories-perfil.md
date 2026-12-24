# Diário de Bordo da Grand Line

**Data:** 2026-12-06  
**Arco Atual:** Water 7 (SOLID, Casos de Uso & Segurança)  
**Conceito Central:** `AuthenticateService`, Factory Pattern (`make-*`), `GetUserProfileService`, `InvalidCredentialsError` & `ResourceNotFoundError`  
**Instrutor:** Silvers Rayleigh  
**Status do Aprendiz:** Aprovado na Sabatina Encadeada — Autorizado a Zarpar

---

## 1. O Conceito Técnico no Backend
- **Autenticação Segura (`AuthenticateService`):** Validação de credenciais com `bcryptjs.compare`, lançando `InvalidCredentialsError` genérico tanto para e-mail inexistente quanto para senha incorreta (prevenção contra *User Enumeration*).
- **Factory Pattern (`src/services/factories/`):** `makeAuthenticateService()` e `makeRegisterService()` centralizam a montagem das dependências concretas (`DrizzleUsersRepository`), mantendo os Controllers limpos e desacoplados.
- **Perfil de Usuário (`GetUserProfileService`):** Busca por `userId` via `UsersRepository.findById(userId)`, lançando `ResourceNotFoundError` quando há violação de pré-condição (usuário não encontrado), diferenciando de uma ausência esperada em listagens.
- **Testes Unitários:** `authenticate.spec.ts` (3/3) e `get-user-by-id.spec.ts` (2/2), somando **8/8 testes passando** no Vitest.

---

## 2. A Metáfora de One Piece
*"As Factories em Water 7 são os mestres carpinteiros da Galley-La entregando o leme já montado na mão do navegador: o Controller não precisa saber quais engrenagens (`DrizzleUsersRepository`) vão dentro do motor (`Service`), ele só gira o leme. Já o `InvalidCredentialsError` único é o código secreto do bando: se um espião da CP9 bater na porta errada, você nunca diz se errou o nome ou a senha."*

---

## 3. Pontos de Atenção para as Próximas Ilhas
1. **Serialização segura no `ProfileController`:** `GetUserProfileService` retorna `{ user }` (que inclui `password_hash` na tipagem `User`). Ao criar a rota HTTP `/me`, remover `password_hash` antes de enviar o JSON (Regra de Ouro de *Least Privilege*).
2. **Mapeamento HTTP em `src/app.ts`:** Hoje o `setErrorHandler` global ainda não trata `ResourceNotFoundError` (devolveria `500` se não tratado no controller). Mapear ou tratar adequadamente para `404 Not Found`.

---

## 4. Diagrama Mental do Fluxo

```mermaid
flowchart LR
    CTRL["Controller (HTTP)"] -->|"Chama"| FAC["Factory (make-*)"]
    FAC -->|"Injeta"| DRZ["DrizzleUsersRepository"]
    FAC -->|"Retorna"| SVC["Service (Authenticate / GetUserProfile)"]
    SVC -->|"Não encontrado / Senha inválida"| ERR["Erro de Domínio (InvalidCredentials / ResourceNotFound)"]
```
