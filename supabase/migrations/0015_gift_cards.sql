-- EBONIMODE: gift cards (run after 0014).
-- Admins issue cards here; the code is made by the database (60 random bits), never typed or
-- guessed. Checkout checks a code through gift_card_lookup, which reveals only the balance.
-- The balance is deducted when the order is paid (finalize_order_payment, 0002/0005).

-- EBO-XXXX-XXXX-XXXX from a 32-letter alphabet without look-alikes (no I, O, 0, 1).
create or replace function public.new_gift_card_code()
returns text language plpgsql volatile set search_path = public, extensions as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea := extensions.gen_random_bytes(12);
  out text := 'EBO-';
begin
  for i in 0..11 loop
    out := out || substr(alphabet, (get_byte(bytes, i) % 32) + 1, 1);
    if i in (3, 7) then out := out || '-'; end if;
  end loop;
  return out;
end $$;
revoke all on function public.new_gift_card_code() from public, anon, authenticated;

-- What a shopper types ("ebo xxxx-xxxx xxxx") in the stored form ("EBO-XXXX-XXXX-XXXX").
create or replace function public.normalise_gift_card_code(p_code text)
returns text language sql immutable as $$
  select case
    when length(c) = 15 and left(c, 3) = 'EBO' then 'EBO-' || substr(c, 4, 4) || '-' || substr(c, 8, 4) || '-' || substr(c, 12, 4)
    else null
  end
  from (select upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')) as c) s;
$$;

-- Admin: issue a card. Returns its id and code.
create or replace function public.admin_issue_gift_card(
  p_amount_ngn numeric,
  p_recipient_name text default null,
  p_recipient_email text default null,
  p_message text default null
) returns table (id uuid, code text)
language plpgsql security definer set search_path = public, extensions as $$
declare v_id uuid; v_code text;
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  if p_amount_ngn is null or p_amount_ngn <= 0 or p_amount_ngn > 10000000 then
    raise exception 'amount must be between 1 and 10,000,000 naira';
  end if;
  loop
    v_code := public.new_gift_card_code();
    begin
      insert into public.gift_cards (code, initial_amount_ngn, balance_ngn, recipient_name, recipient_email, message, purchaser_id)
      values (v_code, round(p_amount_ngn), round(p_amount_ngn), nullif(trim(p_recipient_name), ''), nullif(lower(trim(p_recipient_email)), ''), nullif(trim(p_message), ''), auth.uid())
      returning gift_cards.id into v_id;
      exit;
    exception when unique_violation then
      -- astronomically unlikely; draw another code
    end;
  end loop;
  insert into public.gift_card_transactions (gift_card_id, amount_ngn, note) values (v_id, round(p_amount_ngn), 'Issued');
  return query select v_id, v_code;
end $$;

-- Admin: add to or take from a balance (a refund, a correction), with a required reason.
create or replace function public.admin_adjust_gift_card(p_id uuid, p_delta_ngn numeric, p_note text)
returns numeric language plpgsql security definer set search_path = public as $$
declare v_balance numeric;
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  if p_delta_ngn is null or p_delta_ngn = 0 then raise exception 'enter an amount'; end if;
  if nullif(trim(p_note), '') is null then raise exception 'a reason is required'; end if;
  update public.gift_cards set balance_ngn = balance_ngn + round(p_delta_ngn)
  where id = p_id and balance_ngn + round(p_delta_ngn) >= 0
  returning balance_ngn into v_balance;
  if not found then raise exception 'the balance cannot go below zero'; end if;
  insert into public.gift_card_transactions (gift_card_id, amount_ngn, note) values (p_id, round(p_delta_ngn), trim(p_note));
  return v_balance;
end $$;

-- Anyone: the balance of an active card, or nothing. No names, emails or history.
create or replace function public.gift_card_lookup(p_code text)
returns table (balance_ngn numeric)
language sql stable security definer set search_path = public as $$
  select g.balance_ngn from public.gift_cards g
  where g.code = public.normalise_gift_card_code(p_code) and g.is_active;
$$;

revoke all on function public.admin_issue_gift_card(numeric, text, text, text), public.admin_adjust_gift_card(uuid, numeric, text), public.gift_card_lookup(text) from public, anon, authenticated;
grant execute on function public.admin_issue_gift_card(numeric, text, text, text), public.admin_adjust_gift_card(uuid, numeric, text) to authenticated;
grant execute on function public.gift_card_lookup(text) to anon, authenticated;

create index if not exists orders_gift_card_idx on public.orders(gift_card_id) where gift_card_id is not null;
