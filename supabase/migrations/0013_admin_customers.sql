-- EBONIMODE: customer accounts for the admin Customers page (run after 0012).
-- Email addresses live in auth.users, which the API cannot read. This function returns the
-- account details an admin needs, and only to an admin.
create or replace function public.admin_customers()
returns table (user_id uuid, email text, full_name text, phone text, joined_at timestamptz, last_sign_in_at timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  return query
    select u.id, u.email::text, p.full_name, p.phone, u.created_at, u.last_sign_in_at
    from auth.users u
    left join public.profiles p on p.id = u.id
    order by u.created_at desc;
end $$;

revoke all on function public.admin_customers() from public, anon;
grant execute on function public.admin_customers() to authenticated; -- is_admin() is enforced inside
