# Capítulo 3 — Schemas Modulares, Foreign Keys vs `relations()` no Drizzle

**Arco:** Water 7 (Arquitetura SOLID)  
**Tema:** Integridade Referencial no Banco vs Mapa Relacional no Query Builder  

---

## 1. `.references()` vs `relations()` no Drizzle

Uma das maiores confusões ao sair do Prisma para o Drizzle é achar que `relations()` cria chave estrangeira no banco. **Não cria!** Eles atuam em camadas diferentes:

| Recurso | Onde atua | Gera SQL na migration? | Para que serve |
| :--- | :--- | :--- | :--- |
| **`.references(() => tabela.id)`** | **Banco de Dados (SQLite/PG)** | **Sim** (`FOREIGN KEY`) | Garante integridade física. O banco bloqueia inserir um `check_in` com `user_id` ou `gym_id` inexistente. |
| **`relations(tabela, ...)`** | **Aplicação (TypeScript / Drizzle)** | **Não** | Ensina ao `db.query` como fazer `with: { checkIns: true }` com tipagem automática, sem alterar o banco. |

---

## 2. Regra de Domínio em `check_ins`: `created_at` vs `validated_at`

- `created_at`: nasce preenchido automaticamente (`$defaultFn(() => new Date())` + `.notNull()`).
- `validated_at`: **nunca** deve ter `$defaultFn(() => new Date())`, pois o check-in nasce **não validado** (`null`) e só recebe data quando o administrador valida dentro da janela permitida.

---

## 3. Quadro de Transcrição para o Caderno (1 Página)

```text
+------------------------------------------------------------------------------+
| DATA: 2026-11-27 | ARCO: WATER 7 | CONCEITO: FK (.references) vs relations() |
+------------------------------------------------------------------------------+
| 1. O PROBLEMA REAL (A DOR)                                                   |
| - Confiar so em relations() deixa registros orfaos no banco (sem FK real).   |
| - Colocar $defaultFn(new Date) em validated_at faz check-in nascer validado. |
+------------------------------------------------------------------------------+
| 2. A METAFORA DE ONE PIECE                                                   |
| - .references() e o FERROLHO DE FERRO no casco do Thousand Sunny: impede     |
|   fisicamente que entre carga invalida no porao (o banco trava).             |
| - relations() e a PLANTA DO NAVIO na mao do Franky: mostra como navegar      |
|   de users para check_ins no codigo (db.query) sem mexer na madeira real.    |
+------------------------------------------------------------------------------+
| 3. DIAGRAMA DE FLUXO (CAMADAS DE RELACIONAMENTO)                             |
|                                                                              |
|  [ Drizzle relations() ] ---> Apenas TypeScript (db.query ... with: {...})   |
|                                                                              |
|  [ .references() ] ---------> Migration SQL ---> FOREIGN KEY no SQLite       |
|                                                  (Bloqueia dado orfao!)      |
+------------------------------------------------------------------------------+
| 4. LICAO DE SANGUE (GOTCHA DE ENTREVISTA)                                    |
| - Passou a tabela errada em relations(userTable, ...) dentro de gym.ts?      |
|   Voce sobrescreve a relacao de users e deixa gyms sem navigacao no Drizzle! |
| - Em check-ins, validated_at precisa nascer NULL (opcional, sem default).    |
+------------------------------------------------------------------------------+
```
