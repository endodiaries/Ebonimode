-- EBONIMODE: a record of every email sent with Resend (run after 0013).
-- One row per (kind, ref, recipient) makes sending idempotent: a replayed webhook, a double
-- click or a retried action can never email the same person twice for the same thing.
create table public.email_log (
  id uuid primary key default gen_random_uuid(),
  kind text not null,              -- order_confirmation, admin_new_order, shipped, back_in_stock, welcome, test…
  ref text not null,               -- what it is about: an order id, a restock request id, a user id…
  recipient text not null,
  subject text,
  status text not null default 'sending' check (status in ('sending','sent','failed')),
  provider_id text,                -- Resend's email id
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (kind, ref, recipient)
);
create index email_log_created_idx on public.email_log(created_at desc);

alter table public.email_log enable row level security;
-- Admins read and write it (the admin app sends shipping and restock emails); the payment
-- functions use the service role. Customers never see it.
create policy "admin all email_log" on public.email_log for all using (public.is_admin()) with check (public.is_admin());

-- Welcome email: a newly confirmed customer can claim their OWN welcome once (sent after the
-- email link is confirmed, so nobody can make the shop email a stranger). Returns the row id
-- when this is the first time, or null.
create or replace function public.claim_welcome_email()
returns uuid language plpgsql security definer set search_path = public, auth as $$
declare v_email text; v_id uuid;
begin
  if auth.uid() is null then return null; end if;
  select email into v_email from auth.users where id = auth.uid() and email_confirmed_at is not null;
  if v_email is null then return null; end if;
  insert into public.email_log (kind, ref, recipient, subject)
  values ('welcome', auth.uid()::text, lower(v_email), 'Welcome to Ebonímode')
  on conflict (kind, ref, recipient) do nothing
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.finish_welcome_email(p_id uuid, p_ok boolean, p_provider_id text default null, p_error text default null)
returns void language sql security definer set search_path = public as $$
  update public.email_log
  set status = case when p_ok then 'sent' else 'failed' end, provider_id = p_provider_id, error = left(p_error, 500), updated_at = now()
  where id = p_id and kind = 'welcome' and ref = auth.uid()::text;
$$;

revoke all on function public.claim_welcome_email(), public.finish_welcome_email(uuid, boolean, text, text) from public, anon;
grant execute on function public.claim_welcome_email(), public.finish_welcome_email(uuid, boolean, text, text) to authenticated;
