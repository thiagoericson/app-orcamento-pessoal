-- 0003_views_and_onboarding.sql
-- View dinâmica de saldos das contas, função atômica de reatribuição de categoria e onboarding automático.

-- 1. View de saldos atuais das contas (respeita RLS via security_invoker = true)
create or replace view public.account_balances
with (security_invoker = true)
as
select
  a.id,
  a.user_id,
  a.name,
  a.type,
  a.initial_balance_cents,
  a.color,
  a.icon,
  a.is_archived,
  a.created_at,
  a.updated_at,
  (
    a.initial_balance_cents
    + coalesce(sum(
        case
          when t.status = 'paid' and t.type = 'income' and t.account_id = a.id then t.amount_cents
          when t.status = 'paid' and t.type = 'transfer' and t.destination_account_id = a.id then t.amount_cents
          when t.status = 'paid' and t.type = 'expense' and t.account_id = a.id then -t.amount_cents
          when t.status = 'paid' and t.type = 'transfer' and t.account_id = a.id then -t.amount_cents
          else 0
        end
      ), 0)
  )::bigint as current_balance_cents
from public.accounts a
left join public.transactions t
  on t.user_id = a.user_id
  and (t.account_id = a.id or t.destination_account_id = a.id)
group by a.id;

-- 2. Função para excluir categoria reatribuindo transações/orçamentos atomicamente
create or replace function public.reassign_and_delete_category(
  p_source_category_id uuid,
  p_target_category_id uuid default null
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_source_type text;
  v_target_type text;
  v_usage_count integer;
begin
  if v_user_id is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select type into v_source_type
  from public.categories
  where id = p_source_category_id and user_id = v_user_id;

  if v_source_type is null then
    raise exception 'Categoria de origem não encontrada.';
  end if;

  select count(*) into v_usage_count
  from public.transactions
  where category_id = p_source_category_id and user_id = v_user_id;

  if v_usage_count > 0 and p_target_category_id is null then
    raise exception 'Selecione uma categoria de destino para reatribuir as transações existentes.';
  end if;

  if p_target_category_id is not null then
    if p_target_category_id = p_source_category_id then
      raise exception 'A categoria de destino deve ser diferente da categoria excluída.';
    end if;

    select type into v_target_type
    from public.categories
    where id = p_target_category_id and user_id = v_user_id;

    if v_target_type is null or v_target_type <> v_source_type then
      raise exception 'A categoria de destino deve existir e ter o mesmo tipo.';
    end if;

    update public.transactions
    set category_id = p_target_category_id
    where category_id = p_source_category_id and user_id = v_user_id;

    -- Mescla orçamentos para evitar conflito de chave única (user_id, category_id, year, month)
    insert into public.budgets (user_id, category_id, year, month, limit_cents)
    select user_id, p_target_category_id, year, month, limit_cents
    from public.budgets
    where category_id = p_source_category_id and user_id = v_user_id
    on conflict (user_id, category_id, year, month) do nothing;
  end if;

  delete from public.categories
  where id = p_source_category_id and user_id = v_user_id;
end;
$$;

-- 3. Onboarding automático ao criar usuário no Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;

  -- Conta inicial padrão
  insert into public.accounts (user_id, name, type, initial_balance_cents, color, icon)
  values (new.id, 'Carteira', 'wallet', 0, '#0f766e', 'wallet');

  -- Categorias padrão de receita
  insert into public.categories (user_id, name, type, color, icon, is_default)
  values
    (new.id, 'Salário', 'income', '#16a34a', 'briefcase', true),
    (new.id, 'Freelance', 'income', '#0d9488', 'laptop', true),
    (new.id, 'Investimentos', 'income', '#2563eb', 'trending-up', true),
    (new.id, 'Outros', 'income', '#64748b', 'plus-circle', true)
  on conflict do nothing;

  -- Categorias padrão de despesa
  insert into public.categories (user_id, name, type, color, icon, is_default)
  values
    (new.id, 'Moradia', 'expense', '#7c3aed', 'home', true),
    (new.id, 'Alimentação', 'expense', '#ea580c', 'utensils', true),
    (new.id, 'Transporte', 'expense', '#0284c7', 'car', true),
    (new.id, 'Saúde', 'expense', '#dc2626', 'heart-pulse', true),
    (new.id, 'Lazer', 'expense', '#db2777', 'gamepad-2', true),
    (new.id, 'Educação', 'expense', '#4f46e5', 'graduation-cap', true),
    (new.id, 'Assinaturas', 'expense', '#0891b2', 'repeat', true),
    (new.id, 'Outros', 'expense', '#64748b', 'tag', true)
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
