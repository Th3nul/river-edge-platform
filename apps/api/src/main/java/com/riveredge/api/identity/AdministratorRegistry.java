package com.riveredge.api.identity;

import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
class AdministratorRegistry {
    private final JdbcTemplate database;

    AdministratorRegistry(JdbcTemplate database) {
        this.database = database;
    }

    public boolean active(String issuer, UUID subject) {
        return Boolean.TRUE.equals(database.queryForObject("""
            SELECT EXISTS (
                SELECT 1 FROM river_edge.administrator_access
                WHERE issuer = ? AND subject = ? AND state = 'ACTIVE'
            )
            """, Boolean.class, issuer, subject));
    }
}
