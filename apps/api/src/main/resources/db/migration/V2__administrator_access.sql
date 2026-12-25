-- Provisioning requires a separate privileged process. No accounts are seeded.
DO $$
BEGIN
    IF current_user <> 'river_edge_migrator' THEN
        RAISE EXCEPTION 'Unexpected migration role';
    END IF;
END
$$;

CREATE TABLE river_edge.administrator_access (
    slot smallint PRIMARY KEY CHECK (slot BETWEEN 1 AND 3),
    issuer text NOT NULL CHECK (length(issuer) BETWEEN 1 AND 255),
    subject uuid NOT NULL,
    state text NOT NULL DEFAULT 'INACTIVE'
        CHECK (state IN ('INACTIVE', 'ACTIVE', 'SUSPENDED', 'REVOKED')),
    created_at timestamptz NOT NULL DEFAULT current_timestamp,
    UNIQUE (issuer, subject)
);

REVOKE ALL ON river_edge.administrator_access FROM PUBLIC, river_edge_app;
GRANT SELECT ON river_edge.administrator_access TO river_edge_app;
