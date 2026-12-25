package com.riveredge.api.identity;

import java.util.UUID;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class AdministratorDatabaseTests {
    @Autowired JdbcTemplate app;
    @Autowired Flyway flyway;
    @Autowired AdministratorRegistry registry;

    @Test void runtimeRoleIsReadOnly() {
        assertEquals(Boolean.TRUE, app.queryForObject("""
            SELECT has_table_privilege(current_user, 'river_edge.administrator_access', 'SELECT')
               AND NOT has_table_privilege(current_user, 'river_edge.administrator_access',
                   'INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')
            """, Boolean.class));
        assertFalse(registry.active("https://test.invalid", UUID.randomUUID()));
    }

    @Test void registryStatesInRolledBackTransaction() throws Exception {
        try (var connection = flyway.getConfiguration().getDataSource().getConnection()) {
            connection.setAutoCommit(false);
            try {
                // Exercise the real registry through an uncommitted test transaction.
                // No real account is changed. A full registry requires a separate test DB.
                var testDb = new JdbcTemplate(
                    new org.springframework.jdbc.datasource.SingleConnectionDataSource(connection, true));
                var lookup = new AdministratorRegistry(testDb);
                var subject = UUID.randomUUID();
                String issuer = "https://fixture.invalid/auth/v1";
                int created = testDb.update("""
                    INSERT INTO river_edge.administrator_access (slot, issuer, subject)
                    SELECT n, ?, ? FROM generate_series(1,3) AS candidate(n)
                    WHERE NOT EXISTS (
                        SELECT 1 FROM river_edge.administrator_access WHERE slot = candidate.n
                    )
                    ORDER BY n LIMIT 1
                    """, issuer, subject);
                assertEquals(1, created, "Use an isolated test database with a vacant slot");
                assertFalse(lookup.active(issuer, subject));
                for (String state : new String[] {"ACTIVE", "SUSPENDED", "REVOKED", "INACTIVE"}) {
                    assertEquals(1, testDb.update("""
                        UPDATE river_edge.administrator_access SET state = ?
                        WHERE issuer = ? AND subject = ?
                        """, state, issuer, subject));
                    assertEquals("ACTIVE".equals(state), lookup.active(issuer, subject));
                    assertFalse(lookup.active("https://other.invalid", subject));
                    assertFalse(lookup.active(issuer, UUID.randomUUID()));
                }
            } finally {
                connection.rollback();
            }
        }
    }
}
