-- EBONIMODE: apply many stock counts at once (run after 0003 and 0011).
-- Used by the admin's stocktake screen and CSV import: every count is applied in ONE
-- transaction (all or nothing), each change goes through admin_adjust_stock so it is logged
-- in stock_movements with its reason, and stock can never go negative.
create or replace function public.admin_apply_stock_counts(p_counts jsonb, p_reason text default 'stocktake', p_note text default null)
returns int language plpgsql security definer set search_path = public as $$
declare
  r record;
  v_old int;
  n int := 0;
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  if p_reason not in ('restock','return','damage','adjustment','stocktake') then raise exception 'invalid reason %', p_reason; end if;
  if jsonb_typeof(p_counts) <> 'array' or jsonb_array_length(p_counts) > 2000 then raise exception 'counts must be an array of at most 2000 rows'; end if;
  for r in
    select (e->>'variant_id')::uuid as vid, (e->>'stock')::int as qty
    from jsonb_array_elements(p_counts) e
  loop
    if r.vid is null or r.qty is null or r.qty < 0 then raise exception 'invalid count row'; end if;
    select stock into v_old from public.product_variants where id = r.vid for update;
    if not found then raise exception 'variant % not found', r.vid; end if;
    if v_old <> r.qty then
      perform public.admin_adjust_stock(r.vid, r.qty - v_old, p_reason, p_note);
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;

revoke all on function public.admin_apply_stock_counts(jsonb, text, text) from public, anon;
grant execute on function public.admin_apply_stock_counts(jsonb, text, text) to authenticated; -- is_admin() is enforced inside
