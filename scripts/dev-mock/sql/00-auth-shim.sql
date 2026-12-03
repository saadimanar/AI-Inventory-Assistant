-- Local dev only (docker-compose.dev.yml). Never run against Supabase.
--
-- backend/migrations/supabase-migration.sql references Supabase's auth.users
-- table and auth.uid() function. Plain Postgres has neither, so create minimal
-- stand-ins. The API connects as the table owner, so RLS policies don't apply.

CREATE SCHEMA IF NOT EXISTS auth;

CREATE TABLE IF NOT EXISTS auth.users (
  id UUID PRIMARY KEY
);

CREATE OR REPLACE FUNCTION auth.uid() RETURNS UUID
LANGUAGE sql STABLE AS $$ SELECT NULL::uuid $$;

-- The fixed mock user (must match MOCK_USER_ID in docker-compose.dev.yml).
INSERT INTO auth.users (id)
VALUES ('00000000-0000-0000-0000-000000000001')
ON CONFLICT DO NOTHING;
