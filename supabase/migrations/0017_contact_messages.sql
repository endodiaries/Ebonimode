-- EBONIMODE: messages sent from the Contact page's form (run after 0016).
-- Anyone may send one (the form is public, rate limited and checked in the server action);
-- only admins can read, mark or delete them. Visitors can never read anything back.
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  first_name text not null check (char_length(first_name) between 1 and 80),
  last_name text check (char_length(last_name) <= 80),
  email text not null check (char_length(email) between 3 and 254),
  phone text check (char_length(phone) <= 40),
  reply_by text[] not null default '{}' check (reply_by <@ array['email','phone','whatsapp']::text[]),
  message text not null check (char_length(message) between 1 and 4000),
  handled boolean not null default false,
  created_at timestamptz not null default now()
);
create index contact_messages_created_idx on public.contact_messages(created_at desc);

alter table public.contact_messages enable row level security;
create policy "send contact message" on public.contact_messages for insert to anon, authenticated with check (handled = false);
create policy "admin all contact_messages" on public.contact_messages for all using (public.is_admin()) with check (public.is_admin());

grant insert on public.contact_messages to anon, authenticated;
grant select, update, delete on public.contact_messages to authenticated;
