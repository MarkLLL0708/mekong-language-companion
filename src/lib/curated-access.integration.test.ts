import { test, after } from "node:test";
import { strict as assert } from "node:assert";
import postgres from "postgres";

const url = process.env['SUPABASE_DB_URL'];
if (!url) throw new Error("SUPABASE_DB_URL required for access integration tests");
const db = postgres(url, { max: 1, prepare: false });
after(async () => { await db.end(); });

for (const table of ["voice_profiles", "persona_image_moments", "shared_image_moments"]) {
  test(`${table}: only service role has SELECT, including when caller is an admin`, async () => {
    const [row] = await db`SELECT
      has_table_privilege('anon', ${'public.' + table}, 'SELECT') AS guest,
      has_table_privilege('authenticated', ${'public.' + table}, 'SELECT') AS client,
      has_table_privilege('service_role', ${'public.' + table}, 'SELECT') AS service`;
    if (!row) throw new Error("Missing grant result");
    assert.equal(row['guest'], false);
    assert.equal(row['client'], false);
    assert.equal(row['service'], true);
  });
}

// Persona media is no longer directly readable by any role: display URLs come
// from server-side signed URLs (media.functions.ts), so no read policy may
// cover the bucket regardless of session state.
for (const session of [null, false, true]) {
  test(`persona media policy: session=${session} gets no direct read policy`, async () => {
    const policies = await db`SELECT policyname, roles::text, qual FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND cmd IN ('SELECT','ALL')`;
    const personaCoverage = policies.filter(
      (policy) => typeof policy['qual'] === 'string' && (policy['qual'] as string).includes("'persona-media'"),
    );
    assert.equal(personaCoverage.length, 0);
  });
}