# Finanças Pessoais — Orçamento Pessoal com Next.js & Supabase

Aplicação full-stack de controle financeiro e orçamento pessoal construída com **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS** e **Supabase** (Auth + PostgreSQL + Row Level Security).

## Funcionalidades

- **Autenticação completa**: Login, cadastro e recuperação de senha via Supabase Auth, com criação automática de perfil, categorias padrão e conta inicial (*Carteira*).
- **Dashboard Executivo (`/`)**: Seletor mensal, saldo consolidado, receitas/despesas/balanço com variação mensal, gráfico de fluxo de caixa (6 meses), despesas por categoria, progresso dos orçamentos e últimas transações.
- **Transações (`/transacoes`)**: Receitas, despesas e transferências entre contas com status (`Pago` / `Pendente`), filtros avançados via URL e exportação em CSV (UTF-8 com BOM).
- **Orçamentos Mensais (`/orcamentos`)**: Limites por categoria de despesa com faixas visuais de alerta (`< 75%`, `75–99%`, `≥ 100%`) e cópia de metas do mês anterior.
- **Contas e Carteiras (`/contas`)**: Gestão de contas com saldo atual calculado dinamicamente pela view `account_balances`.
- **Categorias (`/categorias`)**: Categorias de receita e despesa customizáveis com cor e ícone, incluindo reatribuição segura antes da exclusão.
- **Configurações (`/configuracoes`)**: Edição de perfil e tema (Claro, Escuro ou Sistema).

## Pré-requisitos

- Node.js 20+ (testado com Node 24)
- Uma conta/projeto no [Supabase](https://supabase.com) (ou Supabase CLI local)

## Configuração Local

1. **Instale as dependências**:
   ```bash
   npm install
   ```

2. **Configure as variáveis de ambiente**:
   ```bash
   cp .env.example .env.local
   ```
   Preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` com as credenciais do seu projeto Supabase.

3. **Aplique as migrations SQL**:
   Execute os arquivos de `supabase/migrations/` em ordem numérica no **SQL Editor** do painel do Supabase (ou via `supabase db push` se estiver usando o Supabase CLI):
   1. `supabase/migrations/0001_initial_schema.sql`
   2. `supabase/migrations/0002_rls_and_integrity.sql`
   3. `supabase/migrations/0003_views_and_onboarding.sql`

4. **Configure as URLs de redirecionamento no Supabase Auth** (Authentication → URL Configuration):
   - Site URL: `http://localhost:3000`
   - Redirect URLs: `http://localhost:3000/auth/callback` e `http://localhost:3000/auth/confirm`

5. **Inicie o servidor de desenvolvimento**:
   ```bash
   npm run dev
   ```
   Acesse [http://localhost:3000](http://localhost:3000).

## Scripts Úteis

- `npm run dev` — inicia o servidor de desenvolvimento
- `npm run typecheck` — executa verificação estrita de tipos (`tsc --noEmit`)
- `npm run lint` — executa o ESLint
- `npm test` — executa os testes unitários com Vitest
- `npm run build` — gera o build de produção
