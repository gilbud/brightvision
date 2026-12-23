create table app_data (id text primary key, data jsonb not null);
create table units (slug text primary key, nama text not null);
alter table app_data enable row level security;
alter table units enable row level security;
create policy baca on app_data for select using (true);
create policy baca on units for select using (true);
create policy tulis on app_data for all to authenticated using (true) with check (true);
create policy tulis on units for all to authenticated using (true) with check (true);
insert into units values ('kertonatan', 'Unit Kertonatan');
