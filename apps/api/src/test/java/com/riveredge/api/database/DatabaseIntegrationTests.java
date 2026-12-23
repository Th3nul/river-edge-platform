package com.riveredge.api.database;

import com.zaxxer.hikari.HikariDataSource;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class DatabaseIntegrationTests {

    @Autowired
    private DataSource dataSource;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private Flyway flyway;

    @Test
    void databaseConnectionShouldBeValid() throws SQLException {
        try (Connection connection = dataSource.getConnection()) {
            assertTrue(connection.isValid(5));
        }
    }

    @Test
    void shouldConnectToPostgreSQL() throws SQLException {
        try (Connection connection = dataSource.getConnection()) {
            assertEquals(
                "PostgreSQL",
                connection.getMetaData().getDatabaseProductName()
            );
        }
    }

    @Test
    void shouldUseCorrectDatabase() {
        assertEquals(
            "river_edge",
            jdbcTemplate.queryForObject(
                "SELECT current_database()",
                String.class
            )
        );
    }

    @Test
    void shouldUseCorrectSchema() {
        assertEquals(
            "river_edge",
            jdbcTemplate.queryForObject(
                "SELECT current_schema()",
                String.class
            )
        );
    }

    @Test
    void shouldUseRestrictedApplicationRole() {
        assertEquals(
            "river_edge_app",
            jdbcTemplate.queryForObject(
                "SELECT current_user",
                String.class
            )
        );
    }

    @Test
    void applicationShouldNotBePrivileged() {
        Boolean privileged = jdbcTemplate.queryForObject(
            """
            SELECT rolsuper OR rolcreatedb OR rolcreaterole
                   OR rolreplication OR rolbypassrls
            FROM pg_roles
            WHERE rolname = current_user
            """,
            Boolean.class
        );

        assertEquals(false, privileged);
    }

    @Test
    void applicationShouldHaveSchemaUsage() {
        Boolean allowed = jdbcTemplate.queryForObject(
            """
            SELECT has_schema_privilege(
                current_user, 'river_edge', 'USAGE'
            )
            """,
            Boolean.class
        );

        assertEquals(true, allowed);
    }

    @Test
    void applicationShouldNotCreateSchemaObjects() {
        Boolean allowed = jdbcTemplate.queryForObject(
            """
            SELECT has_schema_privilege(
                current_user, 'river_edge', 'CREATE'
            )
            """,
            Boolean.class
        );

        assertEquals(false, allowed);
    }

    @Test
    void applicationShouldNotModifyMigrationHistory() {
        Boolean allowed = jdbcTemplate.queryForObject(
            """
            SELECT has_table_privilege(
                current_user,
                'river_edge.flyway_schema_history',
                'INSERT, UPDATE, DELETE, TRUNCATE'
            )
            """,
            Boolean.class
        );

        assertEquals(false, allowed);
    }

    @Test
    void migrationHistoryShouldBelongToMigrator() {
        String owner = jdbcTemplate.queryForObject(
            """
            SELECT tableowner
            FROM pg_tables
            WHERE schemaname = 'river_edge'
              AND tablename = 'flyway_schema_history'
            """,
            String.class
        );

        assertEquals("river_edge_migrator", owner);
    }

    @Test
    void connectionPoolShouldMatchConfiguration()
            throws SQLException {

        HikariDataSource pool =
            dataSource.unwrap(HikariDataSource.class);

        assertEquals("RiverEdgePool", pool.getPoolName());
        assertEquals(5, pool.getMaximumPoolSize());
        assertEquals(1, pool.getMinimumIdle());
        assertEquals(30000L, pool.getConnectionTimeout());
        assertEquals(5000L, pool.getValidationTimeout());
    }

    @Test
    void flywayMigrationsShouldBeValid() {
        assertDoesNotThrow(() -> flyway.validate());
        assertNotNull(flyway.info().current());
        assertEquals(0, flyway.info().pending().length);
    }
}
