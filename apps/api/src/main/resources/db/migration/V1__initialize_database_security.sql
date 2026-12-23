-- River Edge Platform
-- V1: Database permission foundation

DO $$
BEGIN
    IF current_user <> 'river_edge_migrator' THEN
        RAISE EXCEPTION 'Unexpected migration role';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_tables
        WHERE schemaname = 'river_edge'
          AND tablename = 'flyway_schema_history'
          AND tableowner = 'river_edge_migrator'
    ) THEN
        RAISE EXCEPTION 'Unexpected Flyway history ownership';
    END IF;

    IF has_table_privilege(
        'river_edge_app',
        'river_edge.flyway_schema_history',
        'INSERT, UPDATE, DELETE, TRUNCATE'
    ) THEN
        RAISE EXCEPTION 'Application can modify migration history';
    END IF;
END
$$;

-- Restrict access to the application schema.
REVOKE ALL ON SCHEMA river_edge FROM PUBLIC;
GRANT USAGE ON SCHEMA river_edge TO river_edge_app;
REVOKE CREATE ON SCHEMA river_edge FROM river_edge_app;

-- Require explicit grants for future functions.
ALTER DEFAULT PRIVILEGES
    REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- Business table permissions will be granted
-- explicitly in their respective migrations.
