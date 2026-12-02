#!/bin/sh
# Removes leftover Postgres containers started by integration tests (label jam-coffee-test=1).
# bun test never runs exit hooks, and Ryuk is off on rootless Podman, so clean up here.
for cli in docker podman; do
  command -v "$cli" >/dev/null 2>&1 || continue
  ids=$("$cli" ps -aq --filter label=jam-coffee-test=1 2>/dev/null)
  [ -n "$ids" ] && "$cli" rm -f $ids >/dev/null 2>&1
done
exit 0
