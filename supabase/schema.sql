-- =====================================================================
-- LACHOR — Schéma de base de données Supabase
-- À exécuter une seule fois dans : Supabase > SQL Editor > New query
-- Le script est ré-exécutable (idempotent) sur une base vide ou existante.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------
do $$ begin
  create type public.order_status as enum ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- Administrateurs
-- Les mots de passe sont gérés (hachés) par Supabase Auth, jamais ici.
-- ---------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------
-- Paramètres de la boutique (une seule ligne, id = 1)
-- ---------------------------------------------------------------------
create table if not exists public.settings (
  id               smallint primary key default 1 check (id = 1),
  brand_name       text        not null default 'LACHOR',
  slogan           text        not null default 'CONSISTENCY OVER EXCUSES',
  drop_label       text        not null default 'DROP 01',
  launch_date      timestamptz not null default '2026-12-11 00:00:00+01',
  orders_open      boolean     not null default true,
  delivery_fee     integer     not null default 1000 check (delivery_fee >= 0 and delivery_fee <= 1000000),
  delivery_info    text        not null default 'Livraison sous 24 à 72 h après confirmation par téléphone. Vous payez à la réception de votre commande.',
  brand_story      text        not null default 'LACHOR n’est pas simplement une marque de vêtements. C’est un état d’esprit. La discipline avant les excuses. La constance avant les résultats. Chaque pièce représente une mentalité.',
  hero_image_url   text        not null default '',
  contact_phone    text        not null default '',
  contact_whatsapp text        not null default '',
  contact_email    text        not null default '',
  contact_address  text        not null default '',
  instagram_url    text        not null default '',
  tiktok_url       text        not null default '',
  updated_at       timestamptz not null default now()
);

insert into public.settings (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Produits et stocks (un stock par couleur × taille)
-- colors : [{ "name": "Noir", "hex": "#000000", "image": "https://…" (optionnel) }]
-- ---------------------------------------------------------------------
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name        text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  price       integer not null default 15000 check (price >= 0 and price <= 10000000),
  images      text[] not null default '{}',
  colors      jsonb  not null default '[]'::jsonb check (jsonb_typeof(colors) = 'array'),
  sizes       text[] not null default '{S,M,L,XL,XXL}',
  is_active   boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.product_variants (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  color      text not null,
  size       text not null,
  stock      integer not null default 0 check (stock >= 0),
  unique (product_id, color, size)
);

create index if not exists product_variants_product_idx on public.product_variants (product_id);

-- ---------------------------------------------------------------------
-- Commandes
-- ---------------------------------------------------------------------
create table if not exists public.orders (
  id             uuid primary key default gen_random_uuid(),
  order_number   text not null unique,
  public_token   uuid not null unique default gen_random_uuid(),
  customer_name  text not null,
  phone          text not null,
  city           text not null,
  district       text not null,
  address        text not null,
  notes          text,
  subtotal       integer not null check (subtotal >= 0),
  delivery_fee   integer not null check (delivery_fee >= 0),
  total          integer not null check (total >= 0),
  status         public.order_status not null default 'pending',
  payment_method text not null default 'cash_on_delivery',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists orders_phone_idx on public.orders (phone);

create table if not exists public.order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders (id) on delete cascade,
  product_id   uuid references public.products (id) on delete set null,
  product_name text not null,
  product_slug text,
  image        text,
  color        text not null,
  size         text not null,
  quantity     integer not null check (quantity > 0),
  unit_price   integer not null check (unit_price >= 0),
  line_total   integer not null check (line_total >= 0)
);

create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_items_product_idx on public.order_items (product_id);

create table if not exists public.order_status_history (
  id         bigint generated always as identity primary key,
  order_id   uuid not null references public.orders (id) on delete cascade,
  status     public.order_status not null,
  note       text,
  changed_by uuid,
  created_at timestamptz not null default now()
);

create index if not exists order_history_order_idx on public.order_status_history (order_id, created_at);

-- ---------------------------------------------------------------------
-- updated_at automatique
-- ---------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

drop trigger if exists settings_touch on public.settings;
create trigger settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Sécurité : Row Level Security
-- ---------------------------------------------------------------------
alter table public.admin_users          enable row level security;
alter table public.settings             enable row level security;
alter table public.products             enable row level security;
alter table public.product_variants     enable row level security;
alter table public.orders               enable row level security;
alter table public.order_items          enable row level security;
alter table public.order_status_history enable row level security;

-- admin_users : un administrateur peut voir la liste ; personne ne peut la modifier via l'API
drop policy if exists "admin_users_read" on public.admin_users;
create policy "admin_users_read" on public.admin_users
  for select to authenticated using (public.is_admin());

-- settings : lecture publique, modification par les administrateurs
drop policy if exists "settings_read" on public.settings;
create policy "settings_read" on public.settings
  for select using (true);
drop policy if exists "settings_admin_update" on public.settings;
create policy "settings_admin_update" on public.settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- products : produits actifs visibles par tous, tout visible et modifiable par les administrateurs
drop policy if exists "products_read_active" on public.products;
create policy "products_read_active" on public.products
  for select using (is_active or public.is_admin());
drop policy if exists "products_admin_write" on public.products;
create policy "products_admin_write" on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- product_variants : stocks visibles par tous (pour l'affichage), modifiables par les administrateurs
drop policy if exists "variants_read" on public.product_variants;
create policy "variants_read" on public.product_variants
  for select using (
    exists (select 1 from public.products p where p.id = product_id and (p.is_active or public.is_admin()))
  );
drop policy if exists "variants_admin_write" on public.product_variants;
create policy "variants_admin_write" on public.product_variants
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Commandes : uniquement les administrateurs. Les clients passent par place_order() côté serveur.
drop policy if exists "orders_admin_read" on public.orders;
create policy "orders_admin_read" on public.orders
  for select to authenticated using (public.is_admin());
drop policy if exists "order_items_admin_read" on public.order_items;
create policy "order_items_admin_read" on public.order_items
  for select to authenticated using (public.is_admin());
drop policy if exists "order_history_admin_read" on public.order_status_history;
create policy "order_history_admin_read" on public.order_status_history
  for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- Fonction : passer une commande (appelée UNIQUEMENT par le serveur Next.js)
-- - Prix lus en base (jamais ceux envoyés par le navigateur)
-- - Vérification et réservation du stock de façon atomique
-- - Numéro de commande unique
-- ---------------------------------------------------------------------
create or replace function public.place_order(p_customer jsonb, p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_settings     public.settings%rowtype;
  v_name         text := btrim(coalesce(p_customer->>'name', ''));
  v_phone        text := regexp_replace(coalesce(p_customer->>'phone', ''), '[^0-9+]', '', 'g');
  v_city         text := btrim(coalesce(p_customer->>'city', ''));
  v_district     text := btrim(coalesce(p_customer->>'district', ''));
  v_address      text := btrim(coalesce(p_customer->>'address', ''));
  v_notes        text := nullif(btrim(coalesce(p_customer->>'notes', '')), '');
  v_item         record;
  v_product      public.products%rowtype;
  v_variant      public.product_variants%rowtype;
  v_subtotal     integer := 0;
  v_order_id     uuid;
  v_order_number text;
  v_token        uuid;
  v_image        text;
  v_alphabet     constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_suffix       text;
  i              integer;
  v_recent       integer;
begin
  select * into v_settings from public.settings where id = 1;
  if not found or not v_settings.orders_open then
    raise exception 'ORDERS_CLOSED' using errcode = 'P0001';
  end if;

  if char_length(v_name) < 2 or char_length(v_name) > 100
     or v_phone !~ '^\+?[0-9]{8,15}$'
     or char_length(v_city) < 2 or char_length(v_city) > 80
     or char_length(v_district) < 2 or char_length(v_district) > 80
     or char_length(v_address) < 5 or char_length(v_address) > 300
     or char_length(coalesce(v_notes, '')) > 500 then
    raise exception 'INVALID_CUSTOMER' using errcode = 'P0001';
  end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 30 then
    raise exception 'INVALID_ITEMS' using errcode = 'P0001';
  end if;

  -- Anti-abus : 3 commandes en attente maximum par numéro sur 24 h
  select count(*) into v_recent from public.orders
   where phone = v_phone and status = 'pending' and created_at > now() - interval '24 hours';
  if v_recent >= 3 then
    raise exception 'TOO_MANY_ORDERS' using errcode = 'P0001';
  end if;

  -- Numéro de commande unique : LCH-AAMMJJ-XXXXX
  loop
    v_suffix := '';
    for i in 1..5 loop
      v_suffix := v_suffix || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1);
    end loop;
    v_order_number := 'LCH-' || to_char(now() at time zone 'Africa/Porto-Novo', 'YYMMDD') || '-' || v_suffix;
    exit when not exists (select 1 from public.orders where order_number = v_order_number);
  end loop;

  insert into public.orders (order_number, customer_name, phone, city, district, address, notes,
                             subtotal, delivery_fee, total)
  values (v_order_number, v_name, v_phone, v_city, v_district, v_address, v_notes, 0, v_settings.delivery_fee, 0)
  returning id, public_token into v_order_id, v_token;

  -- Lignes regroupées (même produit / couleur / taille) et triées pour éviter les verrous croisés
  for v_item in
    select (e->>'product_id')::uuid as product_id,
           btrim(e->>'color') as color,
           btrim(e->>'size') as size,
           sum((e->>'quantity')::int)::int as quantity
      from jsonb_array_elements(p_items) e
     group by 1, 2, 3
     order by 1, 2, 3
  loop
    if v_item.quantity is null or v_item.quantity < 1 or v_item.quantity > 20 then
      raise exception 'INVALID_QUANTITY' using errcode = 'P0001';
    end if;

    select * into v_product from public.products where id = v_item.product_id and is_active;
    if not found then
      raise exception 'PRODUCT_UNAVAILABLE' using errcode = 'P0001';
    end if;

    if not (v_item.size = any (v_product.sizes))
       or not exists (select 1 from jsonb_array_elements(v_product.colors) c where c->>'name' = v_item.color) then
      raise exception 'INVALID_OPTION:%', v_product.name using errcode = 'P0001';
    end if;

    select * into v_variant from public.product_variants
     where product_id = v_product.id and color = v_item.color and size = v_item.size
     for update;

    if not found or v_variant.stock < v_item.quantity then
      raise exception 'OUT_OF_STOCK:%|%|%|%', v_product.name, v_item.color, v_item.size, coalesce(v_variant.stock, 0)
        using errcode = 'P0001';
    end if;

    update public.product_variants set stock = stock - v_item.quantity where id = v_variant.id;

    select coalesce(
             (select c->>'image' from jsonb_array_elements(v_product.colors) c
               where c->>'name' = v_item.color and coalesce(c->>'image', '') <> '' limit 1),
             v_product.images[1])
      into v_image;

    insert into public.order_items (order_id, product_id, product_name, product_slug, image, color, size,
                                    quantity, unit_price, line_total)
    values (v_order_id, v_product.id, v_product.name, v_product.slug, v_image, v_item.color, v_item.size,
            v_item.quantity, v_product.price, v_product.price * v_item.quantity);

    v_subtotal := v_subtotal + v_product.price * v_item.quantity;
  end loop;

  update public.orders
     set subtotal = v_subtotal, total = v_subtotal + delivery_fee
   where id = v_order_id;

  insert into public.order_status_history (order_id, status, note)
  values (v_order_id, 'pending', 'Commande passée sur le site');

  return jsonb_build_object('order_number', v_order_number, 'token', v_token);
end $$;

revoke all on function public.place_order(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.place_order(jsonb, jsonb) to service_role;

-- ---------------------------------------------------------------------
-- Fonction : changer le statut d'une commande (administrateurs)
-- Une commande annulée remet automatiquement les articles en stock.
-- ---------------------------------------------------------------------
create or replace function public.admin_set_order_status(p_order_id uuid, p_status public.order_status, p_note text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'ORDER_NOT_FOUND' using errcode = 'P0001';
  end if;

  if v_order.status = 'cancelled' then
    raise exception 'ORDER_ALREADY_CANCELLED' using errcode = 'P0001';
  end if;

  if v_order.status = p_status then
    if nullif(btrim(coalesce(p_note, '')), '') is not null then
      insert into public.order_status_history (order_id, status, note, changed_by)
      values (p_order_id, p_status, btrim(p_note), auth.uid());
    end if;
    return;
  end if;

  if p_status = 'cancelled' then
    update public.product_variants v
       set stock = v.stock + oi.quantity
      from public.order_items oi
     where oi.order_id = p_order_id
       and v.product_id = oi.product_id
       and v.color = oi.color
       and v.size = oi.size;
  end if;

  update public.orders set status = p_status where id = p_order_id;

  insert into public.order_status_history (order_id, status, note, changed_by)
  values (p_order_id, p_status, nullif(btrim(coalesce(p_note, '')), ''), auth.uid());
end $$;

revoke all on function public.admin_set_order_status(uuid, public.order_status, text) from public, anon;
grant execute on function public.admin_set_order_status(uuid, public.order_status, text) to authenticated;

-- ---------------------------------------------------------------------
-- Fonction : enregistrer un produit et ses stocks en une seule opération
-- p_data  : { slug, name, description, price, images[], colors[], sizes[], is_active, sort_order }
-- p_stock : [{ color, size, stock }]
-- ---------------------------------------------------------------------
create or replace function public.admin_save_product(p_id uuid, p_data jsonb, p_stock jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id     uuid := p_id;
  v_colors text[];
  v_sizes  text[];
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  select coalesce(array_agg(btrim(x)), '{}') into v_sizes
    from jsonb_array_elements_text(coalesce(p_data->'sizes', '[]'::jsonb)) x;
  select coalesce(array_agg(btrim(c->>'name')), '{}') into v_colors
    from jsonb_array_elements(coalesce(p_data->'colors', '[]'::jsonb)) c;

  if v_id is null then
    insert into public.products (slug, name, description, price, images, colors, sizes, is_active, sort_order)
    values (
      p_data->>'slug',
      p_data->>'name',
      coalesce(p_data->>'description', ''),
      (p_data->>'price')::int,
      coalesce((select array_agg(x) from jsonb_array_elements_text(p_data->'images') x), '{}'),
      coalesce(p_data->'colors', '[]'::jsonb),
      v_sizes,
      coalesce((p_data->>'is_active')::boolean, true),
      coalesce((p_data->>'sort_order')::int, 0)
    )
    returning id into v_id;
  else
    update public.products set
      slug        = p_data->>'slug',
      name        = p_data->>'name',
      description = coalesce(p_data->>'description', ''),
      price       = (p_data->>'price')::int,
      images      = coalesce((select array_agg(x) from jsonb_array_elements_text(p_data->'images') x), '{}'),
      colors      = coalesce(p_data->'colors', '[]'::jsonb),
      sizes       = v_sizes,
      is_active   = coalesce((p_data->>'is_active')::boolean, true),
      sort_order  = coalesce((p_data->>'sort_order')::int, 0)
    where id = v_id;
    if not found then
      raise exception 'PRODUCT_NOT_FOUND' using errcode = 'P0001';
    end if;
  end if;

  -- Supprime les variantes dont la couleur ou la taille n'existe plus
  delete from public.product_variants
   where product_id = v_id
     and (not (color = any (v_colors)) or not (size = any (v_sizes)));

  -- Crée / met à jour chaque combinaison couleur × taille
  insert into public.product_variants (product_id, color, size, stock)
  select v_id, c, s,
         greatest(0, coalesce((
           select (e->>'stock')::int from jsonb_array_elements(coalesce(p_stock, '[]'::jsonb)) e
            where btrim(e->>'color') = c and btrim(e->>'size') = s
            limit 1), 0))
    from unnest(v_colors) c cross join unnest(v_sizes) s
  on conflict (product_id, color, size) do update set stock = excluded.stock;

  return v_id;
end $$;

revoke all on function public.admin_save_product(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.admin_save_product(uuid, jsonb, jsonb) to authenticated;

-- ---------------------------------------------------------------------
-- Fonction : statistiques du tableau de bord (administrateurs)
-- ---------------------------------------------------------------------
create or replace function public.admin_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v jsonb;
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'total',            count(*),
    'pending',          count(*) filter (where status = 'pending'),
    'confirmed',        count(*) filter (where status = 'confirmed'),
    'shipped',          count(*) filter (where status = 'shipped'),
    'delivered',        count(*) filter (where status = 'delivered'),
    'cancelled',        count(*) filter (where status = 'cancelled'),
    'revenue',          coalesce(sum(total) filter (where status = 'delivered'), 0),
    'revenue_products', coalesce(sum(subtotal) filter (where status = 'delivered'), 0)
  ) into v
  from public.orders;

  return v;
end $$;

revoke all on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;

-- ---------------------------------------------------------------------
-- Stockage des photos produits (bucket public en lecture)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read" on storage.objects
  for select using (bucket_id = 'product-images');

drop policy if exists "product_images_admin_insert" on storage.objects;
create policy "product_images_admin_insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product_images_admin_update" on storage.objects;
create policy "product_images_admin_update" on storage.objects
  for update to authenticated using (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product_images_admin_delete" on storage.objects;
create policy "product_images_admin_delete" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());

-- ---------------------------------------------------------------------
-- Secret serveur : seules les requêtes du serveur Next.js (qui connaît
-- ORDER_SERVER_SECRET) peuvent passer une commande ou lire une confirmation.
-- ---------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.config (
  key   text primary key,
  value text not null
);
revoke all on private.config from public, anon, authenticated;

create or replace function private.check_server_secret(p_secret text)
returns void language plpgsql stable security definer set search_path = private, public as $$
begin
  if p_secret is null or length(p_secret) < 32
     or p_secret is distinct from (select value from private.config where key = 'server_secret') then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
end $$;

create or replace function public.place_order_secure(p_secret text, p_customer jsonb, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform private.check_server_secret(p_secret);
  return public.place_order(p_customer, p_items);
end $$;
revoke all on function public.place_order_secure(text, jsonb, jsonb) from public;
grant execute on function public.place_order_secure(text, jsonb, jsonb) to anon, authenticated, service_role;

create or replace function public.get_order_by_token(p_secret text, p_token uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v jsonb;
begin
  perform private.check_server_secret(p_secret);
  select to_jsonb(o) || jsonb_build_object(
           'order_items',
           coalesce((select jsonb_agg(to_jsonb(i) order by i.product_name, i.color, i.size)
                       from public.order_items i where i.order_id = o.id), '[]'::jsonb))
    into v
    from public.orders o
   where o.public_token = p_token;
  return v;
end $$;
revoke all on function public.get_order_by_token(text, uuid) from public;
grant execute on function public.get_order_by_token(text, uuid) to anon, authenticated, service_role;

-- ⚠️ Enregistrez votre secret (la MÊME valeur que ORDER_SERVER_SECRET), puis exécutez :
-- insert into private.config (key, value) values ('server_secret', 'VOTRE_SECRET_DE_64_CARACTERES')
-- on conflict (key) do update set value = excluded.value;

-- ---------------------------------------------------------------------
-- Texte « Notre histoire » et messages du formulaire de contact
-- ---------------------------------------------------------------------
alter table public.settings add column if not exists history_text text not null default '';

create table if not exists public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 2 and 100),
  phone      text,
  email      text,
  message    text not null check (char_length(message) between 5 and 3000),
  handled    boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists contact_messages_created_idx on public.contact_messages (created_at desc);

alter table public.contact_messages enable row level security;

drop policy if exists "contact_admin_read" on public.contact_messages;
create policy "contact_admin_read" on public.contact_messages
  for select to authenticated using (public.is_admin());
drop policy if exists "contact_admin_update" on public.contact_messages;
create policy "contact_admin_update" on public.contact_messages
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "contact_admin_delete" on public.contact_messages;
create policy "contact_admin_delete" on public.contact_messages
  for delete to authenticated using (public.is_admin());

create or replace function public.submit_contact_secure(p_secret text, p_name text, p_phone text, p_email text, p_message text)
returns void language plpgsql security definer set search_path = public as $$
declare v_recent int;
begin
  perform private.check_server_secret(p_secret);
  select count(*) into v_recent from public.contact_messages
   where created_at > now() - interval '1 hour'
     and ((nullif(p_phone, '') is not null and phone = p_phone) or (nullif(p_email, '') is not null and email = p_email));
  if v_recent >= 5 then
    raise exception 'TOO_MANY_MESSAGES' using errcode = 'P0001';
  end if;
  insert into public.contact_messages (name, phone, email, message)
  values (btrim(p_name), nullif(btrim(coalesce(p_phone, '')), ''), nullif(lower(btrim(coalesce(p_email, ''))), ''), btrim(p_message));
end $$;
revoke all on function public.submit_contact_secure(text, text, text, text, text) from public;
grant execute on function public.submit_contact_secure(text, text, text, text, text) to anon, authenticated, service_role;
-- ---------------------------------------------------------------------
-- Notifications de commande (Web Push) : appareils des administrateurs
-- ---------------------------------------------------------------------
create table if not exists public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  endpoint   text not null unique check (char_length(endpoint) between 20 and 1000 and endpoint like 'https://%'),
  p256dh     text not null check (char_length(p256dh) between 20 and 200),
  auth       text not null check (char_length(auth) between 8 and 100),
  device     text check (char_length(device) <= 200),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;

drop policy if exists "push_admin_read" on public.push_subscriptions;
create policy "push_admin_read" on public.push_subscriptions
  for select to authenticated using (public.is_admin());
drop policy if exists "push_admin_insert" on public.push_subscriptions;
create policy "push_admin_insert" on public.push_subscriptions
  for insert to authenticated with check (public.is_admin() and user_id = auth.uid());
drop policy if exists "push_admin_update" on public.push_subscriptions;
create policy "push_admin_update" on public.push_subscriptions
  for update to authenticated using (public.is_admin()) with check (public.is_admin() and user_id = auth.uid());
drop policy if exists "push_admin_delete" on public.push_subscriptions;
create policy "push_admin_delete" on public.push_subscriptions
  for delete to authenticated using (public.is_admin());

-- Lecture et nettoyage côté serveur (au moment d'une commande), protégés par le secret serveur
create or replace function public.get_push_subscriptions(p_secret text)
returns table (endpoint text, p256dh text, auth text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform private.check_server_secret(p_secret);
  return query select s.endpoint, s.p256dh, s.auth from public.push_subscriptions s;
end $$;
revoke all on function public.get_push_subscriptions(text) from public;
grant execute on function public.get_push_subscriptions(text) to anon, authenticated, service_role;

create or replace function public.delete_push_subscription(p_secret text, p_endpoint text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform private.check_server_secret(p_secret);
  delete from public.push_subscriptions where endpoint = p_endpoint;
end $$;
revoke all on function public.delete_push_subscription(text, text) from public;
grant execute on function public.delete_push_subscription(text, text) to anon, authenticated, service_role;
