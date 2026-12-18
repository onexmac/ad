-- Babychain on Postgres: the cold store's reference shape (PostgreSQL 15+). Not deployed from this repository:
-- it's the contract the dev stack builds to. Fingerprints, signatures and the state print are bytea; amounts are
-- bigint in a unit's smallest denomination. See SPEC.md for every field.

create table babychain_block (
  height  bigint      primary key check (height >= 0),
  at      timestamptz not null,
  prev    bytea       not null check (length(prev) = 16),
  root    bytea       not null check (length(root) = 16),
  count   integer     not null check (count > 0),
  state   bytea       not null check (length(state) = 16),
  fp      bytea       not null unique check (length(fp) = 16),
  seal    bytea       not null check (length(seal) = 64)
);

-- Partition by block height in ranges sized to about a month of blocks; old partitions can move to cheaper storage.
create table babychain_event (
  block   bigint      not null references babychain_block (height),
  idx     integer     not null check (idx >= 0),
  stream  text        not null,
  seq     bigint      not null check (seq >= 0),
  at      timestamptz not null,
  actor   text        not null check (length(actor) = 16),
  kind    text        not null,
  v       smallint    not null default 1,
  body    bytea       not null,            -- the canonical value tree (SPEC.md §1.3)
  links   bytea[]     not null default '{}',
  prev    bytea       not null check (length(prev) = 16),
  fp      bytea       not null check (length(fp) = 16),
  sig     bytea       not null check (length(sig) = 64),
  primary key (block, idx),
  unique (stream, seq),
  unique (fp)
);

create table babychain_move (
  fp      bytea   not null references babychain_event (fp),
  n       smallint not null,
  account_from text not null,
  account_to   text not null check (account_to <> account_from),
  amount  bigint  not null check (amount > 0),
  unit    text    not null,
  primary key (fp, n)
);

-- Device keys, as the chain enrolled them (a projection of the "keys" stream, rebuilt from it).
create table babychain_key (
  id         text  primary key check (length(id) = 16),
  public_key bytea not null check (length(public_key) = 65),
  label      text  not null,
  enrolled   bytea not null references babychain_event (fp)
);

-- What apps read: balances, rebuilt from moves at any time, and checked against the blocks' state prints.
create table babychain_balance (
  account text   not null,
  unit    text   not null,
  balance bigint not null,
  primary key (account, unit)
);

-- The daily anchors, and where each one was sent.
create table babychain_anchor (
  height  bigint      primary key references babychain_block (height),
  fp      bytea       not null,
  sent_to text        not null,
  sent_at timestamptz not null default now()
);

-- Append-only: history tables refuse updates, deletes and truncation for everyone, owner included. Corrections
-- are new events that reverse old ones.
create function babychain_append_only() returns trigger language plpgsql as $$
begin
  raise exception 'babychain: % is append-only; correct it with a reversing event', tg_table_name;
end
$$;

create trigger babychain_block_append_only before update or delete or truncate on babychain_block
  for each statement execute function babychain_append_only();
create trigger babychain_event_append_only before update or delete or truncate on babychain_event
  for each statement execute function babychain_append_only();
create trigger babychain_move_append_only before update or delete or truncate on babychain_move
  for each statement execute function babychain_append_only();
create trigger babychain_anchor_append_only before update or delete or truncate on babychain_anchor
  for each statement execute function babychain_append_only();

-- The sealer is the only writer. Apps read.
-- create role babychain_sealer; create role babychain_reader;
-- grant insert on babychain_block, babychain_event, babychain_move, babychain_key, babychain_anchor to babychain_sealer;
-- grant insert, update, delete on babychain_balance to babychain_sealer;
-- grant select on all tables in schema public to babychain_reader;

-- Clearing: the pipes that haven't emptied, in one query (Stripe's Ledger calls this the clearing check).
create view babychain_open_pipes as
  select account, unit, balance from babychain_balance
  where account like 'transit/%' and balance <> 0;

-- Sealing a block is one transaction:
--   begin;
--   insert into babychain_block values (...);
--   copy babychain_event from stdin (format binary);   -- the block's events
--   copy babychain_move from stdin (format binary);
--   insert into babychain_balance ... on conflict (account, unit) do update set balance = babychain_balance.balance + excluded.balance;
--   commit;                                             -- only now are the block's receipts resolved
