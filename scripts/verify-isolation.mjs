import assert from "node:assert/strict"
import { alice, bob, workspaceDatabase, insert, read, update } from "./workspace-postgres.mjs"

const { pg, request } = await workspaceDatabase()
const sample = {
  version: 1,
  filters: { budgetPressure: 45, freshness: 70, transportDifficulty: 45, weekendFit: "great" },
  visits: [{ placeId: "330100", quarter: "2025-Q3" }],
  statuses: { "shanxi-architecture": "want" },
}

const denied = (code) => error => error.code === code

try {
  await assert.rejects(request(null, read), denied("42501"))
  await assert.rejects(request(null, insert, [alice, sample]), denied("42501"))
  await assert.rejects(request(bob, insert, [alice, sample]), denied("42501"))
  const [{ revision }] = await request(alice, insert, [alice, sample])
  assert.deepEqual(await request(bob, read), [])
  assert.deepEqual(await request(bob, update, [sample, alice, revision]), [])
  await assert.rejects(request(alice, insert, [alice, sample]), denied("23505"))
  await request(bob, insert, [bob, { ...sample, visits: [] }])
  assert.deepEqual((await request(alice, read)).map(row => row.user_id), [alice])
  assert.deepEqual((await request(bob, read)).map(row => row.user_id), [bob])
  await assert.rejects(request(alice, "update public.travel_workspaces set user_id=$1", [bob]), denied("42501"))
  await assert.rejects(request(alice, "delete from public.travel_workspaces"), denied("42501"))
  console.log("PASS: anonymous denial, separate accounts, no forged owner, no cross-account writes")
  for (const invalid of [
    { email: "private@example.invalid" }, { version: 2 }, { visits: null },
    { visits: [{ ...sample.visits[0], latitude: 30.2 }] },
    { visits: [{ placeId: "330100", quarter: "2025-09-01" }] },
    { visits: [sample.visits[0], sample.visits[0]] },
    { visits: Array(1001).fill(sample.visits[0]) },
    { statuses: { private: "want" } }, { statuses: { "jeju-olle": null } },
    { filters: { ...sample.filters, freshness: 120 } }, { filters: { ...sample.filters, weekendFit: null } },
    { filters: { ...sample.filters, note: "secret" } },
  ]) {
    await assert.rejects(request(alice, update, [{ ...sample, ...invalid }, alice, revision]), denied("23514"))
  }
  console.log("PASS: rejected 12 invalid or non-allowlisted documents")
  const [{ revision: next }] = await request(alice, update, [{ ...sample, visits: [] }, alice, revision])
  assert.notEqual(next, revision)
  assert.deepEqual(await request(alice, update, [sample, alice, revision]), [])
  assert.deepEqual((await request(alice, read))[0].data.visits, [])
  await pg.query("delete from auth.users where id = $1", [alice])
  assert.equal((await pg.query(read)).rows[0].user_id, bob)
  assert.equal((await pg.query(read)).rows.length, 1)
  console.log("PASS: stale writes, server-managed revision and account deletion cascade")
} finally {
  await pg.close()
}
