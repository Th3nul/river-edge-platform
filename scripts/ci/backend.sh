#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
# Only the container ID returned by this invocation is eligible for cleanup.
export POSTGRES_PASSWORD RIVER_EDGE_DB_PASSWORD RIVER_EDGE_MIGRATOR_PASSWORD
POSTGRES_PASSWORD=$(openssl rand -hex 32)
RIVER_EDGE_DB_PASSWORD=$(openssl rand -hex 32)
RIVER_EDGE_MIGRATOR_PASSWORD=$(openssl rand -hex 32)
for secret in "$POSTGRES_PASSWORD" "$RIVER_EDGE_DB_PASSWORD" "$RIVER_EDGE_MIGRATOR_PASSWORD"; do
  if [[ ${GITHUB_ACTIONS:-} == true ]]; then echo "::add-mask::$secret"; fi
done
unset secret
db=$(docker run -d --rm --tmpfs /var/lib/postgresql/data \
  -p 127.0.0.1::5432 -e POSTGRES_PASSWORD -e POSTGRES_USER=river_edge_admin \
  -e POSTGRES_DB=river_edge postgres:17-alpine)
trap 'docker stop -t 5 "$db" >/dev/null' EXIT
unset POSTGRES_PASSWORD
for attempt in {1..60}; do
  if docker exec "$db" pg_isready -q -h 127.0.0.1 -U river_edge_admin -d river_edge; then break; fi
  if (( attempt == 60 )); then echo "PostgreSQL startup timed out" >&2; exit 1; fi
  sleep 1
done
docker exec -i "$db" psql -X -v ON_ERROR_STOP=1 -U river_edge_admin -d river_edge < scripts/ci/bootstrap.sql
docker exec -i -e RIVER_EDGE_DB_PASSWORD -e RIVER_EDGE_MIGRATOR_PASSWORD "$db" \
  psql -X -v ON_ERROR_STOP=1 -U river_edge_admin -d river_edge <<'SQL'
\getenv app RIVER_EDGE_DB_PASSWORD
\getenv migrator RIVER_EDGE_MIGRATOR_PASSWORD
ALTER ROLE river_edge_app PASSWORD :'app';
ALTER ROLE river_edge_migrator PASSWORD :'migrator';
SQL
address=$(docker port "$db" 5432/tcp)
[[ $address =~ ^127\.0\.0\.1:[0-9]+$ ]]
export SPRING_FLYWAY_URL="jdbc:postgresql://$address/river_edge"
export SPRING_DATASOURCE_URL="$SPRING_FLYWAY_URL?currentSchema=river_edge"
cd apps/api
wrapper=./mvnw
if [[ $OSTYPE == msys || $OSTYPE == cygwin ]]; then wrapper=./mvnw.cmd; fi
"$wrapper" --batch-mode clean verify -Dspring.profiles.active=local
