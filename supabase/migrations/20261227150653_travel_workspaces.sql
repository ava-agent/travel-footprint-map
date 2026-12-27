-- One document per authenticated user. The browser never receives an admin key.
create schema if not exists travel_private;
revoke all on schema travel_private from public, anon, authenticated;

create function travel_private.valid_workspace(doc jsonb) returns boolean
language plpgsql immutable strict set search_path = '' as $$
declare
  visit jsonb;
  pref jsonb := doc->'filters';
  name text;
begin
  if jsonb_typeof(doc) <> 'object' or octet_length(doc::text) > 100000
    or not (doc ?& array['version','visits','filters','statuses'])
    or doc - array['version','visits','filters','statuses'] <> '{}'
    or doc->'version' <> '1'::jsonb or jsonb_typeof(doc->'visits') <> 'array'
    or jsonb_typeof(pref) <> 'object' or jsonb_typeof(doc->'statuses') <> 'object'
  then return false; end if;

  if jsonb_array_length(doc->'visits') > 1000
    or not (pref ?& array['budgetPressure','transportDifficulty','freshness','weekendFit'])
    or pref - array['budgetPressure','transportDifficulty','freshness','weekendFit'] <> '{}'
    or (pref->'weekendFit') not in ('"any"', '"good"', '"great"')
    or (doc->'statuses') - array['shanxi-architecture','yulin-heritage','jingmai-wengding',
      'western-sichuan','jeju-olle','uzbekistan-silk-road'] <> '{}'
    or exists (select from jsonb_each(doc->'statuses') where value not in ('"want"', '"later"', '"visited"'))
  then return false; end if;
  foreach name in array array['budgetPressure','transportDifficulty','freshness'] loop
    if jsonb_typeof(pref->name) <> 'number'
      or (pref->>name)::numeric not between 0 and 100 or (pref->>name)::numeric % 5 <> 0
    then return false; end if;
  end loop;

  for visit in select value from jsonb_array_elements(doc->'visits') loop
    if jsonb_typeof(visit) <> 'object' or not (visit ?& array['placeId','quarter'])
      or visit - array['placeId','quarter'] <> '{}'
      or jsonb_typeof(visit->'placeId') <> 'string' or (visit->>'placeId') !~ '^[0-9]{6}$'
      or jsonb_typeof(visit->'quarter') <> 'string' or (visit->>'quarter') !~ '^(19|20)[0-9]{2}-Q[1-4]$'
    then return false; end if;
  end loop;
  return (select count(distinct value) = count(*) from jsonb_array_elements(doc->'visits'));
end
$$;

create table public.travel_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null check (travel_private.valid_workspace(data)),
  revision uuid not null default gen_random_uuid(),
  updated_at timestamptz not null default now()
);

create function travel_private.bump_revision() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.revision := gen_random_uuid();
  new.updated_at := now();
  return new;
end
$$;

create trigger travel_workspace_revision before update on public.travel_workspaces
  for each row execute function travel_private.bump_revision();

revoke all on function travel_private.bump_revision() from public, anon, authenticated;
revoke all on function travel_private.valid_workspace(jsonb) from public, anon;
grant execute on function travel_private.valid_workspace(jsonb) to authenticated;
alter table public.travel_workspaces enable row level security;
revoke all on public.travel_workspaces from public, anon, authenticated;
grant select, insert (user_id, data), update (data) on public.travel_workspaces to authenticated;

create policy read_own on public.travel_workspaces for select
  to authenticated using ((select auth.uid()) = user_id);
create policy create_own on public.travel_workspaces for insert
  to authenticated with check ((select auth.uid()) = user_id);
create policy change_own on public.travel_workspaces for update
  to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
