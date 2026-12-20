-- The test account of the dev branch: dev@terramath.local, the Neon Auth user the integration
-- tests of apps/api act as (apps/api/test/db.ts). A reset of dev from main removes it, since main
-- does not have it: run this script again after each reset.
--
--   pnpm --filter @terramath/db dev-test-account
--
-- On dev only: main is production, with real accounts, and has no use for this one. The command
-- above always reads DATABASE_URL (apps/api/.env), the dev branch.
--
-- Only the user row: the tests read its id, nothing more. Neon Auth hashes passwords itself, so
-- no SQL can set one; signing in with this account by password (DEV_TEST_PASSWORD) is not
-- needed by any test. Idempotent: a second run changes nothing.

insert into neon_auth."user" (name, email, "emailVerified")
values ('Dev test account', 'dev@terramath.local', true)
on conflict (email) do nothing;

select id, email from neon_auth."user" where email = 'dev@terramath.local';
