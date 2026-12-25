-- ============================================================
-- 掌柜账本 / 订单管理：多表结构 + RPC（新加坡项目）
-- 所有业务表开启 RLS，撤销 anon / authenticated 权限；
-- 前端只通过 Edge Function（service_role）访问。
-- ============================================================

set check_function_bodies = off;

create or replace function public.zg_try_ts(txt text) returns timestamptz
language plpgsql stable as $$
begin
  if txt is null or btrim(txt) = '' then return null; end if;
  return txt::timestamptz;
exception when others then
  return null;
end;
$$;

create or replace function public.zg_touch_meta() returns void
language sql security definer set search_path = public as $$
  insert into public.ledger_meta(id, updated_at) values ('default', now())
  on conflict (id) do update set updated_at = excluded.updated_at;
$$;

create table if not exists public.customers (
  id text primary key,
  name text not null default '',
  phone text not null default '',
  note text not null default '',
  raw jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.dishes (
  id text primary key,
  name text not null default '',
  price numeric(10,2) not null default 0,
  category text not null default '',
  raw jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 食物分类：每个分类一行，id 直接用分类名称；分类随菜品同步生成
create table if not exists public.dish_categories (
  id text primary key,
  name text not null default '',
  sort integer not null default 0,
  raw jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.flavors (
  id text primary key,
  text text not null default '',
  raw jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key,
  order_no text not null default '',
  customer_id text not null default '',
  customer_name text not null default '',
  status text not null default 'pending',
  total numeric(10,2) not null default 0,
  received numeric(10,2),
  deliver_at text not null default '',
  remark text not null default '',
  self_order boolean not null default false,
  order_by text not null default '',
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  paid_at timestamptz,
  owner_edited_at timestamptz,
  cancelled_at timestamptz,
  cancelled_by text not null default '',
  cancelled_by_name text not null default '',
  deleted_at timestamptz,
  raw jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  order_id text not null references public.orders(id) on delete cascade,
  line_no integer not null,
  dish_id text not null default '',
  name text not null default '',
  price numeric(10,2) not null default 0,
  qty numeric(10,2) not null default 1,
  remark text not null default '',
  raw jsonb not null default '{}'::jsonb,
  primary key (order_id, line_no)
);

create table if not exists public.order_feedback (
  id bigserial primary key,
  order_id text not null references public.orders(id) on delete cascade,
  text text not null default '',
  at text not null default '',
  by_id text not null default '',
  name text not null default '',
  kind text not null default '',
  raw jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id text primary key,
  pay_date text not null default '',
  deliver_date text not null default '',
  shop text not null default '',
  expected numeric(10,2),
  amount numeric(10,2) not null default 0,
  method text not null default '',
  note text not null default '',
  raw jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.settings (
  key text primary key,
  value jsonb not null default 'null'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.super_perms (
  super_id text primary key,
  customer_ids text[] not null default '{}'::text[],
  updated_at timestamptz not null default now()
);

create table if not exists public.history_snapshots (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.ledger_meta (
  id text primary key,
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_customer on public.orders(customer_id);
create index if not exists idx_orders_order_no on public.orders(order_no);
create index if not exists idx_orders_deliver_at on public.orders(deliver_at);
create index if not exists idx_orders_deleted on public.orders(deleted_at);
create index if not exists idx_orders_created on public.orders(created_at);
create index if not exists idx_orders_order_by on public.orders(order_by);
create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_order_feedback_order on public.order_feedback(order_id);
create index if not exists idx_expenses_deliver on public.expenses(deliver_date);
create index if not exists idx_dish_categories_sort on public.dish_categories(sort, name);

alter table public.customers enable row level security;
alter table public.dishes enable row level security;
alter table public.dish_categories enable row level security;
alter table public.flavors enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_feedback enable row level security;
alter table public.expenses enable row level security;
alter table public.settings enable row level security;
alter table public.super_perms enable row level security;
alter table public.history_snapshots enable row level security;
alter table public.ledger_meta enable row level security;

revoke all on table public.customers, public.dishes, public.dish_categories, public.flavors, public.orders, public.order_items, public.order_feedback, public.expenses, public.settings, public.super_perms, public.history_snapshots, public.ledger_meta from anon, authenticated;
revoke all on sequence public.order_feedback_id_seq from anon, authenticated;
grant all privileges on table public.customers, public.dishes, public.dish_categories, public.flavors, public.orders, public.order_items, public.order_feedback, public.expenses, public.settings, public.super_perms, public.history_snapshots, public.ledger_meta to service_role;
grant usage, select on all sequences in schema public to service_role;

create or replace function public.zg_order_json(p_id text) returns jsonb
language sql stable security definer set search_path = public as $$
  select (o.raw - 'items' - 'feedback')
    || jsonb_build_object('items', coalesce((
        select jsonb_agg(i.raw order by i.line_no) from public.order_items i where i.order_id = o.id
      ), '[]'::jsonb))
    || case when exists(select 1 from public.order_feedback f where f.order_id = o.id)
        then jsonb_build_object('feedback', (
          select jsonb_agg(f.raw order by f.id) from public.order_feedback f where f.order_id = o.id
        ))
        else '{}'::jsonb
      end
  from public.orders o where o.id = p_id;
$$;

create or replace function public.zg_load_ledger() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'app', 'myapplication20261225',
    'version', 1,
    'exportedAt', to_char(now() at time zone 'Asia/Shanghai', 'YYYY-MM-DD"T"HH24:MI:SS.MS"+08:00"'),
    'customers', coalesce((select jsonb_agg(c.raw order by c.id) from public.customers c), '[]'::jsonb),
    'dishes', coalesce((select jsonb_agg(d.raw order by d.id) from public.dishes d), '[]'::jsonb),
    'categories', coalesce((select jsonb_agg(c.raw order by c.sort, c.name) from public.dish_categories c), '[]'::jsonb),
    'flavors', coalesce((select jsonb_agg(f.raw order by case when (f.raw->>'sort') ~ '^[0-9]+$' then (f.raw->>'sort')::int else 2147483647 end, f.id) from public.flavors f), '[]'::jsonb),
    'orders', coalesce((select jsonb_agg(public.zg_order_json(o.id) order by o.created_at desc, o.id) from public.orders o where o.deleted_at is null), '[]'::jsonb),
    'trashOrders', coalesce((select jsonb_agg(public.zg_order_json(o.id) order by o.deleted_at desc, o.id) from public.orders o where o.deleted_at is not null), '[]'::jsonb),
    'expenses', coalesce((select jsonb_agg(e.raw order by e.updated_at desc) from public.expenses e), '[]'::jsonb),
    'superPerms', coalesce((select jsonb_object_agg(sp.super_id, to_jsonb(sp.customer_ids)) from public.super_perms sp), '{}'::jsonb),
    'settings', coalesce((select jsonb_object_agg(s.key, s.value) from public.settings s), '{}'::jsonb),
    'summary', jsonb_build_object(
      'customers', (select count(*) from public.customers),
      'dishes', (select count(*) from public.dishes),
      'categories', (select count(*) from public.dish_categories),
      'flavors', (select count(*) from public.flavors),
      'orders', (select count(*) from public.orders where deleted_at is null)
    )
  );
$$;

create or replace function public.zg_insert_order(r jsonb, p_trash boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_id text;
  v_deleted timestamptz;
  it jsonb;
  fb jsonb;
  n integer;
  v_total numeric := 0;
  v_raw jsonb;
begin
  v_id := nullif(r->>'id', '');
  if v_id is null then return; end if;
  v_deleted := case
    when p_trash then coalesce(public.zg_try_ts(r->>'deletedAt'), public.zg_try_ts(r->>'cancelledAt'), now())
    else public.zg_try_ts(r->>'deletedAt')
  end;
  v_total := 0;
  if v_deleted is null then
    select coalesce(sum(coalesce(nullif(i.it->>'price','')::numeric,0) * coalesce(nullif(i.it->>'qty','')::numeric,1)), 0)
      into v_total
      from jsonb_array_elements(case when jsonb_typeof(r->'items')='array' then r->'items' else '[]'::jsonb end) as i(it);
  else
    v_total := coalesce(nullif(r->>'total','')::numeric, 0);
  end if;

  v_raw := r - 'items' - 'feedback';
  if p_trash then
    v_raw := v_raw || jsonb_build_object('deletedAt', to_jsonb(v_deleted));
  end if;
  v_raw := v_raw || jsonb_build_object('total', v_total);

  insert into public.orders(
    id, order_no, customer_id, customer_name, status, total, received,
    deliver_at, remark, self_order, order_by, created_at, accepted_at, paid_at,
    owner_edited_at, cancelled_at, cancelled_by, cancelled_by_name, deleted_at, raw, updated_at
  ) values (
    v_id,
    coalesce(r->>'orderNo', ''),
    coalesce(r->>'customerId', ''),
    coalesce(r->>'customerName', ''),
    coalesce(r->>'status', 'pending'),
    v_total,
    nullif(r->>'received', '')::numeric,
    coalesce(r->>'deliverAt', ''),
    coalesce(r->>'remark', ''),
    coalesce(nullif(r->>'selfOrder','')::boolean, false),
    coalesce(r->>'orderBy', ''),
    coalesce(public.zg_try_ts(r->>'createdAt'), now()),
    public.zg_try_ts(r->>'acceptedAt'),
    public.zg_try_ts(r->>'paidAt'),
    public.zg_try_ts(r->>'ownerEditedAt'),
    public.zg_try_ts(r->>'cancelledAt'),
    coalesce(r->>'cancelledBy', ''),
    coalesce(r->>'cancelledByName', ''),
    v_deleted,
    v_raw,
    now()
  );

  if jsonb_typeof(r->'items') = 'array' then
    for it, n in select value, ord from jsonb_array_elements(r->'items') with ordinality as t(value, ord) loop
      insert into public.order_items(order_id, line_no, dish_id, name, price, qty, remark, raw)
      values (
        v_id, n,
        coalesce(it->>'dishId', ''),
        coalesce(it->>'name', ''),
        coalesce(nullif(it->>'price','')::numeric, 0),
        coalesce(nullif(it->>'qty','')::numeric, 1),
        coalesce(it->>'remark', ''),
        it
      );
    end loop;
  end if;

  if jsonb_typeof(r->'feedback') = 'array' then
    for fb in select value from jsonb_array_elements(r->'feedback') loop
      if coalesce(btrim(fb->>'text'), '') = '' then continue; end if;
      insert into public.order_feedback(order_id, text, at, by_id, name, kind, raw)
      values (
        v_id,
        left(btrim(fb->>'text'), 520),
        coalesce(fb->>'at', ''),
        coalesce(fb->>'by', ''),
        coalesce(fb->>'name', ''),
        coalesce(fb->>'kind', ''),
        fb
      );
    end loop;
  end if;
end;
$$;

create or replace function public.zg_replace_items(p_order_id text, p_items jsonb) returns numeric
language plpgsql security definer set search_path = public as $$
declare
  it jsonb;
  n integer := 0;
  v_total numeric := 0;
  v_dish_id text;
  v_dish_name text;
  v_dish_price numeric;
  v_price numeric;
  v_qty numeric;
  v_raw jsonb;
  v_found boolean;
begin
  delete from public.order_items where order_id = p_order_id;
  if jsonb_typeof(p_items) <> 'array' then return 0; end if;
  for it in select value from jsonb_array_elements(p_items) loop
    n := n + 1;
    v_dish_id := coalesce(it->>'dishId', '');
    v_price := coalesce(nullif(it->>'price','')::numeric, 0);
    v_dish_name := null;
    select d.name, d.price into v_dish_name, v_dish_price from public.dishes d where d.id = v_dish_id;
    v_found := found;
    if v_found then
      v_price := v_dish_price;
    end if;
    v_qty := coalesce(nullif(it->>'qty','')::numeric, 1);
    if v_qty <= 0 then v_qty := 1; end if;
    v_total := v_total + v_price * v_qty;
    v_raw := it || jsonb_build_object(
      'dishId', v_dish_id,
      'name', coalesce(v_dish_name, it->>'name', ''),
      'price', v_price,
      'qty', v_qty,
      'remark', coalesce(it->>'remark', '')
    );
    insert into public.order_items(order_id, line_no, dish_id, name, price, qty, remark, raw)
    values (p_order_id, n, v_dish_id, coalesce(v_dish_name, it->>'name', ''), v_price, v_qty, coalesce(it->>'remark', ''), v_raw);
  end loop;
  return round(v_total, 2);
end;
$$;

create or replace function public.zg_apply_owner(p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  r jsonb;
  v_key text;
  v_val jsonb;
  v_ids text[];
begin
  if p_data is null or jsonb_typeof(p_data) <> 'object' then
    raise exception '数据格式不对';
  end if;
  perform pg_advisory_xact_lock(726391);

  delete from public.order_feedback where true;
  delete from public.order_items where true;
  delete from public.orders where true;
  delete from public.customers where true;
  delete from public.dishes where true;
  delete from public.dish_categories where true;
  delete from public.flavors where true;
  delete from public.expenses where true;
  delete from public.settings where true;
  delete from public.super_perms where true;

  for r in select value from jsonb_array_elements(coalesce(p_data->'customers', '[]'::jsonb)) loop
    if nullif(r->>'id','') is null then continue; end if;
    insert into public.customers(id, name, phone, note, raw, updated_at)
    values (r->>'id', coalesce(r->>'name',''), coalesce(r->>'phone',''), coalesce(r->>'note',''), r, now());
  end loop;

  for r in select value from jsonb_array_elements(coalesce(p_data->'dishes', '[]'::jsonb)) loop
    if nullif(r->>'id','') is null then continue; end if;
    insert into public.dishes(id, name, price, category, raw, updated_at)
    values (r->>'id', coalesce(r->>'name',''), coalesce(nullif(r->>'price','')::numeric, 0), coalesce(r->>'category',''), r, now());
  end loop;

  -- 食物分类表：按菜品顺序提取不重复的分类名称
  insert into public.dish_categories(id, name, sort, raw, updated_at)
  select c.name, c.name, (row_number() over (order by c.ord) - 1)::int,
         jsonb_build_object('id', c.name, 'name', c.name, 'sort', (row_number() over (order by c.ord) - 1)::int), now()
  from (
    select btrim(coalesce(d->>'category', '')) as name, min(t.ord) as ord
    from jsonb_array_elements(coalesce(p_data->'dishes', '[]'::jsonb)) with ordinality as t(d, ord)
    where btrim(coalesce(d->>'category', '')) <> ''
    group by btrim(coalesce(d->>'category', ''))
  ) c
  order by c.ord;

  for r in select value from jsonb_array_elements(coalesce(p_data->'flavors', '[]'::jsonb)) loop
    if nullif(r->>'id','') is null then continue; end if;
    insert into public.flavors(id, text, raw, updated_at)
    values (r->>'id', coalesce(r->>'text',''), r, now());
  end loop;

  for r in select value from jsonb_array_elements(coalesce(p_data->'expenses', '[]'::jsonb)) loop
    if nullif(r->>'id','') is null then continue; end if;
    insert into public.expenses(id, pay_date, deliver_date, shop, expected, amount, method, note, raw, updated_at)
    values (
      r->>'id', coalesce(r->>'payDate',''), coalesce(r->>'deliverDate',''), coalesce(r->>'shop',''),
      nullif(r->>'expected','')::numeric, coalesce(nullif(r->>'amount','')::numeric, 0),
      coalesce(r->>'method',''), coalesce(r->>'note',''), r, coalesce(public.zg_try_ts(r->>'updatedAt'), now())
    );
  end loop;

  for r in select value from jsonb_array_elements(coalesce(p_data->'orders', '[]'::jsonb)) loop
    perform public.zg_insert_order(r, false);
  end loop;
  for r in select value from jsonb_array_elements(coalesce(p_data->'trashOrders', '[]'::jsonb)) loop
    perform public.zg_insert_order(r, true);
  end loop;

  for v_key, v_val in select key, value from jsonb_each(coalesce(p_data->'settings', '{}'::jsonb)) loop
    if v_key in ('feishuWebhook','dingWebhook','feishu_webhook','ding_webhook') then continue; end if;
    insert into public.settings(key, value, updated_at) values (v_key, v_val, now());
  end loop;

  for v_key, v_val in select key, value from jsonb_each(coalesce(p_data->'superPerms', '{}'::jsonb)) loop
    if jsonb_typeof(v_val) <> 'array' then continue; end if;
    select coalesce(array_agg(x), '{}'::text[]) into v_ids from jsonb_array_elements_text(v_val) x;
    insert into public.super_perms(super_id, customer_ids, updated_at) values (v_key, v_ids, now());
  end loop;

  perform public.zg_touch_meta();
  return public.zg_load_ledger();
end;
$$;

create or replace function public.zg_customer_save_order(
  p_order jsonb,
  p_auth_id text,
  p_auth_name text,
  p_is_super boolean
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_id text;
  v_cust text;
  v_name text;
  v_ex public.orders%rowtype;
  v_ids text[];
  v_perm_found boolean := false;
  v_total numeric;
  v_no text;
  v_raw jsonb;
  v_now timestamptz := now();
  v_order_by text;
begin
  v_id := nullif(btrim(coalesce(p_order->>'id','')), '');
  if v_id is null then raise exception '订单 ID 为空'; end if;
  if p_is_super then
    v_cust := nullif(btrim(coalesce(p_order->>'customerId','')), '');
    if v_cust is null then raise exception '请选择代点的顾客'; end if;
    select customer_ids into v_ids from public.super_perms where super_id = p_auth_id;
    v_perm_found := found;
    if v_perm_found and not (v_cust = any(coalesce(v_ids, '{}'::text[]))) then
      raise exception '无权给这位顾客代点';
    end if;
    v_order_by := p_auth_id;
    select name into v_name from public.customers where id = v_cust;
    if v_name is null then v_name := coalesce(p_order->>'customerName', ''); end if;
  else
    v_cust := p_auth_id;
    v_order_by := '';
    select name into v_name from public.customers where id = v_cust;
    if v_name is null then v_name := coalesce(nullif(p_auth_name,''), p_order->>'customerName', ''); end if;
  end if;

  select * into v_ex from public.orders where id = v_id and deleted_at is null for update;
  if found then
    if p_is_super then
      if coalesce(v_ex.order_by,'') <> p_auth_id then raise exception '无权修改该订单'; end if;
    else
      if v_ex.customer_id <> p_auth_id then raise exception '无权修改该订单'; end if;
    end if;
    if v_ex.status = 'paid' or v_ex.accepted_at is not null then
      raise exception '订单已接单或已收款，不能直接修改';
    end if;
    v_total := public.zg_replace_items(v_id, p_order->'items');
    v_raw := (v_ex.raw - 'items' - 'feedback')
      || (p_order - 'id' - 'orderNo' - 'customerId' - 'customerName' - 'status' - 'received'
                  - 'paidAt' - 'createdAt' - 'acceptedAt' - 'orderBy' - 'selfOrder'
                  - 'deletedAt' - 'cancelledAt' - 'cancelledBy' - 'cancelledByName' - 'ownerEditedAt'
                  - 'items' - 'feedback');
    v_raw := jsonb_set(v_raw, '{total}', to_jsonb(v_total), true);
    update public.orders set
      total = v_total,
      deliver_at = coalesce(p_order->>'deliverAt', deliver_at),
      remark = coalesce(p_order->>'remark', ''),
      status = 'pending',
      received = null,
      paid_at = null,
      accepted_at = null,
      owner_edited_at = null,
      self_order = true,
      raw = v_raw,
      updated_at = v_now
    where id = v_id;
  else
    v_no := coalesce(nullif(p_order->>'orderNo',''), to_char(now() at time zone 'Asia/Shanghai', 'YYYYMMDD') || '-NEW');
    v_raw := (p_order - 'status' - 'received' - 'paidAt' - 'createdAt' - 'acceptedAt' - 'ownerEditedAt'
                      - 'deletedAt' - 'cancelledAt' - 'cancelledBy' - 'cancelledByName' - 'items' - 'feedback')
      || jsonb_build_object(
          'id', v_id, 'orderNo', v_no, 'customerId', v_cust, 'customerName', coalesce(v_name,''),
          'status', 'pending', 'selfOrder', true, 'received', null, 'paidAt', null,
          'orderBy', v_order_by, 'total', 0,
          'createdAt', coalesce(p_order->>'createdAt', to_char(now() at time zone 'Asia/Shanghai', 'YYYY-MM-DD"T"HH24:MI:SS.MS"+08:00"'))
        );
    insert into public.orders(
      id, order_no, customer_id, customer_name, status, total, received,
      deliver_at, remark, self_order, order_by, created_at, accepted_at, paid_at,
      owner_edited_at, deleted_at, raw, updated_at
    ) values (
      v_id, v_no, v_cust, coalesce(v_name,''), 'pending', 0, null,
      coalesce(p_order->>'deliverAt',''), coalesce(p_order->>'remark',''), true, v_order_by,
      coalesce(public.zg_try_ts(p_order->>'createdAt'), v_now), null, null,
      null, null, v_raw, v_now
    );
    v_total := public.zg_replace_items(v_id, p_order->'items');
    v_raw := jsonb_set(v_raw, '{total}', to_jsonb(v_total), true);
    update public.orders set total = v_total, raw = v_raw where id = v_id;
  end if;

  perform public.zg_touch_meta();
  return public.zg_order_json(v_id);
end;
$$;

create or replace function public.zg_add_order_feedback(
  p_order_id text,
  p_auth_id text,
  p_auth_name text,
  p_is_super boolean,
  p_feedback jsonb
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_o public.orders%rowtype;
  fb jsonb;
  v_text text;
  v_at text;
  v_kind text;
begin
  select * into v_o from public.orders where id = p_order_id and deleted_at is null;
  if not found then raise exception '订单不存在'; end if;
  if p_is_super then
    if coalesce(v_o.order_by,'') <> p_auth_id then raise exception '无权操作该订单'; end if;
  else
    if v_o.customer_id <> p_auth_id then raise exception '无权操作该订单'; end if;
  end if;
  if jsonb_typeof(p_feedback) = 'array' then
    for fb in select value from jsonb_array_elements(p_feedback) loop
      v_text := left(btrim(coalesce(fb->>'text','')), 520);
      if v_text = '' then continue; end if;
      v_at := coalesce(nullif(fb->>'at',''), to_char(now() at time zone 'Asia/Shanghai', 'YYYY-MM-DD"T"HH24:MI:SS.MS"+08:00"'));
      v_kind := case when fb->>'kind' = 'modify' then 'modify' else '' end;
      if exists(select 1 from public.order_feedback f where f.order_id = p_order_id and f.at = v_at and f.by_id = p_auth_id and f.text = v_text) then
        continue;
      end if;
      insert into public.order_feedback(order_id, text, at, by_id, name, kind, raw)
      values (
        p_order_id, v_text, v_at, p_auth_id, coalesce(p_auth_name,''), v_kind,
        jsonb_strip_nulls(jsonb_build_object('text', v_text, 'at', v_at, 'by', p_auth_id, 'name', coalesce(p_auth_name,''), 'kind', nullif(v_kind,'')))
      );
    end loop;
  end if;
  perform public.zg_touch_meta();
  return public.zg_order_json(p_order_id);
end;
$$;

create or replace function public.zg_cancel_customer_order(
  p_order_id text,
  p_auth_id text,
  p_auth_name text,
  p_is_super boolean,
  p_at text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_o public.orders%rowtype;
  v_ts timestamptz;
  v_raw jsonb;
begin
  select * into v_o from public.orders where id = p_order_id for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if v_o.deleted_at is not null then return jsonb_build_object('ok', true, 'already', true, 'id', p_order_id); end if;
  if p_is_super then
    if coalesce(v_o.order_by,'') <> p_auth_id then raise exception '无权取消该订单'; end if;
  else
    if v_o.customer_id <> p_auth_id then raise exception '无权取消该订单'; end if;
  end if;
  if v_o.status = 'paid' then raise exception '已收款的订单不能自己取消'; end if;
  v_ts := coalesce(public.zg_try_ts(p_at), now());
  v_raw := jsonb_set(v_o.raw, '{deletedAt}', to_jsonb(v_ts), true);
  v_raw := jsonb_set(v_raw, '{cancelledAt}', to_jsonb(v_ts), true);
  v_raw := jsonb_set(v_raw, '{cancelledBy}', to_jsonb(p_auth_id), true);
  v_raw := jsonb_set(v_raw, '{cancelledByName}', to_jsonb(coalesce(p_auth_name,'')), true);
  update public.orders set
    deleted_at = v_ts, cancelled_at = v_ts, cancelled_by = p_auth_id,
    cancelled_by_name = coalesce(p_auth_name,''), raw = v_raw, updated_at = now()
  where id = p_order_id;
  perform public.zg_touch_meta();
  return public.zg_order_json(p_order_id);
end;
$$;

create or replace function public.zg_write_snapshot(p_id text, p_data jsonb, p_updated_at timestamptz) returns void
language sql security definer set search_path = public as $$
  insert into public.history_snapshots(id, data, updated_at)
  values (p_id, p_data, coalesce(p_updated_at, now()))
  on conflict (id) do update set data = excluded.data, updated_at = excluded.updated_at;
$$;

revoke all on function public.zg_try_ts(text) from public;
revoke all on function public.zg_touch_meta() from public;
revoke all on function public.zg_order_json(text) from public;
revoke all on function public.zg_load_ledger() from public;
revoke all on function public.zg_insert_order(jsonb, boolean) from public;
revoke all on function public.zg_replace_items(text, jsonb) from public;
revoke all on function public.zg_apply_owner(jsonb) from public;
revoke all on function public.zg_customer_save_order(jsonb, text, text, boolean) from public;
revoke all on function public.zg_add_order_feedback(text, text, text, boolean, jsonb) from public;
revoke all on function public.zg_cancel_customer_order(text, text, text, boolean, text) from public;
revoke all on function public.zg_write_snapshot(text, jsonb, timestamptz) from public;

grant execute on function public.zg_touch_meta() to service_role;
grant execute on function public.zg_load_ledger() to service_role;
grant execute on function public.zg_apply_owner(jsonb) to service_role;
grant execute on function public.zg_customer_save_order(jsonb, text, text, boolean) to service_role;
grant execute on function public.zg_add_order_feedback(text, text, text, boolean, jsonb) to service_role;
grant execute on function public.zg_cancel_customer_order(text, text, text, boolean, text) to service_role;
grant execute on function public.zg_write_snapshot(text, jsonb, timestamptz) to service_role;

-- ============================================================
-- 第一次迁移：从旧 ledger.default 拆到多表（保留旧 ledger 作为备份）
-- ============================================================
insert into public.ledger_meta(id, updated_at) values ('default', now())
on conflict (id) do nothing;

do $$
declare
  d jsonb;
begin
  select data::jsonb into d from public.ledger where id = 'default';
  if d is not null then
    if d->'settings' is null or jsonb_typeof(d->'settings') <> 'object' then
      d := jsonb_set(d, '{settings}', '{}'::jsonb, true);
    end if;
    if coalesce(d->'settings'->>'appName', '') = '' then
      d := jsonb_set(d, '{settings,appName}', to_jsonb('订单管理'::text), true);
    end if;
    perform public.zg_apply_owner(d);
  end if;
end $$;