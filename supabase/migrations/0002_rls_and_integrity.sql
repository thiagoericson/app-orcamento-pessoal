-- 0002_rls_and_integrity.sql
-- Row Level Security (RLS), triggers de updated_at e validação de integridade multi-tenant.

-- 1. Função genérica para atualizar updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_accounts_updated_at on public.accounts;
create trigger trg_accounts_updated_at
  before update on public.accounts
  for each row execute function public.set_updated_at();

drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

drop trigger if exists trg_transactions_updated_at on public.transactions;
create trigger trg_transactions_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();

drop trigger if exists trg_budgets_updated_at on public.budgets;
create trigger trg_budgets_updated_at
  before update on public.budgets
  for each row execute function public.set_updated_at();

-- 2. Integridade referencial entre tabelas pertencentes ao mesmo usuário
create or replace function public.validate_transaction_ownership()
returns trigger
language plpgsql
as $$
declare
  v_account_owner uuid;
  v_dest_owner uuid;
  v_cat_owner uuid;
  v_cat_type text;
begin
  select user_id into v_account_owner
  from public.accounts
  where id = new.account_id;

  if v_account_owner is null or v_account_owner <> new.user_id then
    raise exception 'Conta de origem inválida para este usuário.';
  end if;

  if new.destination_account_id is not null then
    select user_id into v_dest_owner
    from public.accounts
    where id = new.destination_account_id;

    if v_dest_owner is null or v_dest_owner <> new.user_id then
      raise exception 'Conta de destino inválida para este usuário.';
    end if;
  end if;

  if new.category_id is not null then
    select user_id, type into v_cat_owner, v_cat_type
    from public.categories
    where id = new.category_id;

    if v_cat_owner is null or v_cat_owner <> new.user_id then
      raise exception 'Categoria inválida para este usuário.';
    end if;

    if v_cat_type <> new.type then
      raise exception 'Tipo da categoria (%) incompatível com o tipo da transação (%).', v_cat_type, new.type;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_transactions_validate_ownership on public.transactions;
create trigger trg_transactions_validate_ownership
  before insert or update on public.transactions
  for each row execute function public.validate_transaction_ownership();

create or replace function public.validate_budget_ownership()
returns trigger
language plpgsql
as $$
declare
  v_cat_owner uuid;
  v_cat_type text;
begin
  select user_id, type into v_cat_owner, v_cat_type
  from public.categories
  where id = new.category_id;

  if v_cat_owner is null or v_cat_owner <> new.user_id then
    raise exception 'Categoria inválida para este usuário.';
  end if;

  if v_cat_type <> 'expense' then
    raise exception 'Orçamentos só podem ser definidos para categorias de despesa.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_budgets_validate_ownership on public.budgets;
create trigger trg_budgets_validate_ownership
  before insert or update on public.budgets
  for each row execute function public.validate_budget_ownership();

-- 3. Habilitar Row Level Security em todas as tabelas
alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;

-- Políticas: profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Políticas: accounts
drop policy if exists "accounts_select_own" on public.accounts;
create policy "accounts_select_own"
  on public.accounts for select
  using (auth.uid() = user_id);

drop policy if exists "accounts_insert_own" on public.accounts;
create policy "accounts_insert_own"
  on public.accounts for insert
  with check (auth.uid() = user_id);

drop policy if exists "accounts_update_own" on public.accounts;
create policy "accounts_update_own"
  on public.accounts for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "accounts_delete_own" on public.accounts;
create policy "accounts_delete_own"
  on public.accounts for delete
  using (auth.uid() = user_id);

-- Políticas: categories
drop policy if exists "categories_select_own" on public.categories;
create policy "categories_select_own"
  on public.categories for select
  using (auth.uid() = user_id);

drop policy if exists "categories_insert_own" on public.categories;
create policy "categories_insert_own"
  on public.categories for insert
  with check (auth.uid() = user_id);

drop policy if exists "categories_update_own" on public.categories;
create policy "categories_update_own"
  on public.categories for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "categories_delete_own" on public.categories;
create policy "categories_delete_own"
  on public.categories for delete
  using (auth.uid() = user_id);

-- Políticas: transactions
drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own"
  on public.transactions for select
  using (auth.uid() = user_id);

drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own"
  on public.transactions for insert
  with check (auth.uid() = user_id);

drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own"
  on public.transactions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own"
  on public.transactions for delete
  using (auth.uid() = user_id);

-- Políticas: budgets
drop policy if exists "budgets_select_own" on public.budgets;
create policy "budgets_select_own"
  on public.budgets for select
  using (auth.uid() = user_id);

drop policy if exists "budgets_insert_own" on public.budgets;
create policy "budgets_insert_own"
  on public.budgets for insert
  with check (auth.uid() = user_id);

drop policy if exists "budgets_update_own" on public.budgets;
create policy "budgets_update_own"
  on public.budgets for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "budgets_delete_own" on public.budgets;
create policy "budgets_delete_own"
  on public.budgets for delete
  using (auth.uid() = user_id);
