-- TEST DE RÉCEPTION (Testnet uniquement). Retirable : voir README.
create table test_receive_settings(
  id int primary key default 1 check (id = 1), open boolean not null default true,
  max_slots int not null default 5 check (max_slots between 1 and 50));
insert into test_receive_settings(id) values(1);
create table test_receive_claims(
  id uuid primary key default gen_random_uuid(), user_id bigint not null references users, pi_uid text not null,
  amount_pi numeric(20,7) not null check (amount_pi > 0 and amount_pi <= 1), payment_id text unique, txid text,
  status text not null default 'reserve' check (status in ('reserve','envoi','envoye','complete','echoue','a_verifier')),
  error_code text, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create unique index test_receive_one_per_user on test_receive_claims(user_id) where status <> 'echoue';
create unique index test_receive_single_flight on test_receive_claims((true)) where status in ('reserve','envoi');
create table test_receive_events(
  id bigint generated always as identity primary key, claim_id uuid not null references test_receive_claims on delete cascade,
  step text not null, error_code text, created_at timestamptz not null default now());
alter table test_receive_settings enable row level security;
alter table test_receive_claims enable row level security;
alter table test_receive_events enable row level security;

create function reserve_test_receive(p_user bigint, p_uid text, p_amount numeric) returns uuid language plpgsql as $$
declare s test_receive_settings; n uuid;
begin
  select * into s from test_receive_settings where id = 1 for update;
  if not found or not s.open then raise exception 'closed'; end if;
  if exists(select 1 from test_receive_claims where user_id = p_user and status <> 'echoue') then raise exception 'already'; end if;
  if (select count(*) from test_receive_claims where status <> 'echoue') >= s.max_slots then raise exception 'full'; end if;
  if exists(select 1 from test_receive_claims where status in ('reserve','envoi')) then raise exception 'busy'; end if;
  insert into test_receive_claims(user_id, pi_uid, amount_pi) values(p_user, p_uid, p_amount) returning id into n;
  return n;
end $$;
revoke execute on function reserve_test_receive(bigint, text, numeric) from public;
do $$ declare r text; begin
  foreach r in array array['anon','authenticated'] loop
    if exists(select 1 from pg_roles where rolname = r) then
      execute format('revoke execute on function reserve_test_receive(bigint, text, numeric) from %I', r);
    end if;
  end loop;
end $$;
