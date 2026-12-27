import { readFile } from "node:fs/promises"
import { PGlite } from "@electric-sql/pglite"

export const alice = "a0000000-0000-4000-8000-000000000001"
export const bob = "b0000000-0000-4000-8000-000000000002"
export const insert = "insert into public.travel_workspaces(user_id,data) values ($1,$2) returning revision"
export const update = "update public.travel_workspaces set data=$1 where user_id=$2 and revision=$3 returning revision"
export const read = "select user_id,data,revision from public.travel_workspaces"

export async function workspaceDatabase() {
  const migration = await readFile(new URL("../supabase/migrations/20261227150653_travel_workspaces.sql", import.meta.url), "utf8")
  const pg = new PGlite()
  // Reproduce the role and auth.uid() boundary supplied by Supabase.
  await pg.exec(`
    create role authenticated nologin;
    create role anon nologin;
    create schema auth;
    create table auth.users (id uuid primary key);
    grant usage on schema auth to authenticated, anon;
    create function auth.uid() returns uuid stable language sql as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
  `)
  await pg.query("insert into auth.users values ($1), ($2)", [alice, bob])
  await pg.exec(migration)

  async function request(id, sql, params = []) {
    return pg.transaction(async tx => {
      await tx.exec(id ? "set local role authenticated" : "set local role anon")
      if (id) await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [id])
      return (await tx.query(sql, params)).rows
    })
  }
  return { pg, request }
}
