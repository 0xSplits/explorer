#!/bin/bash
# usage: q.sh -c "sql"  or  q.sh -f file.sql   (read-only session)
# Reads the connection string from DATABASE_URL. Never echo it.
: "${DATABASE_URL:?set DATABASE_URL to the indexer database URL}"
export PGOPTIONS="-c default_transaction_read_only=on -c statement_timeout=900000"
exec psql "$DATABASE_URL" -X -q -A -F$'\t' -P footer=off "$@"
