# Supabase exposes the public schema to its web API. This app only uses Supabase for sign-in,
# so row-level security is on with no policies: only the owning role (this API) can reach the rows.
class LockDownPublicTables < ActiveRecord::Migration[7.2]
  TABLES = %w[clips tags clip_tags schema_migrations ar_internal_metadata].freeze

  def up
    TABLES.each { |table| execute "ALTER TABLE IF EXISTS #{table} ENABLE ROW LEVEL SECURITY" }

    # Tables added later get no public access either. These roles exist only on Supabase.
    execute <<~SQL
      DO $$
      DECLARE role_name text;
      BEGIN
        FOREACH role_name IN ARRAY ARRAY['anon', 'authenticated'] LOOP
          IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = role_name) THEN
            EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I', role_name);
            EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', role_name);
          END IF;
        END LOOP;
      END $$;
    SQL
  end

  def down
    TABLES.each { |table| execute "ALTER TABLE IF EXISTS #{table} DISABLE ROW LEVEL SECURITY" }
  end
end
