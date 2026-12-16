-- 0001_initial_schema.sql
-- Estrutura inicial de tabelas, constraints e índices para o App de Orçamento Pessoal.

create extension if not exists pgcrypto;

-- 1. Perfis de usuário (1:1 com auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  theme_preference text not null default 'system'
    check (theme_preference in ('light', 'dark', 'system')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Contas e carteiras financeiras
create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  type text not null
    check (type in ('checking', 'wallet', 'savings', 'credit_card', 'other')),
  initial_balance_cents bigint not null default 0,
  color text not null default '#0f766e',
  icon text not null default 'wallet',
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Categorias de receitas e despesas
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 60),
  type text not null check (type in ('income', 'expense')),
  color text not null default '#64748b',
  icon text not null default 'tag',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists uq_categories_user_type_name
  on public.categories (user_id, type, lower(trim(name)));

-- 4. Transações (receitas, despesas e transferências entre contas)
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense', 'transfer')),
  amount_cents bigint not null check (amount_cents > 0),
  date date not null,
  description text not null check (char_length(trim(description)) between 1 and 160),
  notes text,
  status text not null default 'paid' check (status in ('paid', 'pending')),
  account_id uuid not null references public.accounts(id) on delete restrict,
  destination_account_id uuid references public.accounts(id) on delete restrict,
  category_id uuid references public.categories(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_transactions_transfer_rules check (
    (
      type = 'transfer'
      and destination_account_id is not null
      and destination_account_id <> account_id
      and category_id is null
    )
    or
    (
      type in ('income', 'expense')
      and category_id is not null
      and destination_account_id is null
    )
  )
);

-- 5. Orçamentos mensais por categoria de despesa
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  year smallint not null check (year between 2000 and 2100),
  month smallint not null check (month between 1 and 12),
  limit_cents bigint not null check (limit_cents > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_budgets_user_category_period unique (user_id, category_id, year, month)
);

-- Índices para consultas frequentes
create index if not exists idx_accounts_user
  on public.accounts (user_id, is_archived, created_at);

create index if not exists idx_categories_user_type
  on public.categories (user_id, type, name);

create index if not exists idx_transactions_user_date
  on public.transactions (user_id, date desc, created_at desc);

create index if not exists idx_transactions_user_type_date
  on public.transactions (user_id, type, date desc);

create index if not exists idx_transactions_user_account
  on public.transactions (user_id, account_id);

create index if not exists idx_transactions_user_dest_account
  on public.transactions (user_id, destination_account_id)
  where destination_account_id is not null;

create index if not exists idx_transactions_user_category
  on public.transactions (user_id, category_id)
  where category_id is not null;

create index if not exists idx_budgets_user_period
  on public.budgets (user_id, year, month);
