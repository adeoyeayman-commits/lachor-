-- =====================================================================
-- LACHOR — Produits PROVISOIRES (à exécuter après schema.sql)
-- Ces 4 modèles servent uniquement à voir le site rempli.
-- Remplacez-les (noms, photos, descriptions, stocks) depuis /admin/produits.
-- =====================================================================

do $$
declare
  v_id uuid;
  v_colors jsonb;
  r record;
begin
  for r in
    select * from (values
      ('modele-01', 'Modèle 01', 1, '[{"name":"Noir","hex":"#000000","image":"/placeholders/tee-noir.svg"},{"name":"Blanc","hex":"#FFFFFF","image":"/placeholders/tee-blanc.svg"}]'),
      ('modele-02', 'Modèle 02', 2, '[{"name":"Vert forêt","hex":"#0B3D2A","image":"/placeholders/tee-vert.svg"},{"name":"Noir","hex":"#000000","image":"/placeholders/tee-noir.svg"}]'),
      ('modele-03', 'Modèle 03', 3, '[{"name":"Blanc","hex":"#FFFFFF","image":"/placeholders/tee-blanc.svg"},{"name":"Vert forêt","hex":"#0B3D2A","image":"/placeholders/tee-vert.svg"}]'),
      ('modele-04', 'Modèle 04', 4, '[{"name":"Noir","hex":"#000000","image":"/placeholders/tee-noir.svg"},{"name":"Blanc","hex":"#FFFFFF","image":"/placeholders/tee-blanc.svg"},{"name":"Vert forêt","hex":"#0B3D2A","image":"/placeholders/tee-vert.svg"}]')
    ) as t(slug, name, sort_order, colors)
  loop
    if exists (select 1 from public.products where slug = r.slug) then
      continue;
    end if;

    v_colors := r.colors::jsonb;

    insert into public.products (slug, name, description, price, images, colors, sizes, is_active, sort_order)
    values (
      r.slug,
      r.name,
      'Description provisoire. Remplacez ce texte par la description réelle du modèle (matière, coupe, impression, entretien) depuis l''administration.',
      15000,
      (select array_agg(c->>'image') from jsonb_array_elements(v_colors) c),
      v_colors,
      '{S,M,L,XL,XXL}',
      true,
      r.sort_order
    )
    returning id into v_id;

    insert into public.product_variants (product_id, color, size, stock)
    select v_id, c->>'name', s, 10
      from jsonb_array_elements(v_colors) c cross join unnest(array['S','M','L','XL','XXL']) s;
  end loop;
end $$;
