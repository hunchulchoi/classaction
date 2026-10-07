#!/bin/sh
set -eu

attempt=0
until ./node_modules/.bin/payload migrate; do
  attempt=$((attempt + 1))
  [ "$attempt" -ge 10 ] && exit 1
  sleep 3
done

# Repair backfilled/imported documents too, rather than relying only on save hooks.
if [ -n "${OPENSEARCH_URL:-}" ]; then
  ./node_modules/.bin/tsx scripts/reindex-search.ts
fi

exec ./node_modules/.bin/next start
