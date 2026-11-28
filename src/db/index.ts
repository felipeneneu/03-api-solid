// Barrel file dos schemas e relações do banco (NÃO abre conexão aqui).
// Centraliza as tabelas para o `drizzle.config.ts` (migrations) e para o `src/lib/drizzle.ts` (client `db`).
export * from './schemas/check-in'
export * from './schemas/gym'
export * from './schemas/user'
