#!/bin/bash
# usage: q.sh "sql"   (read-only session)
export PGOPTIONS="-c default_transaction_read_only=on -c statement_timeout=900000"
exec psql "$(/private/tmp/claude-501/s/205247016384/scratchpad/sgurl.sh)?sslmode=require" -X -q -A -F$'\t' -P footer=off "$@"
