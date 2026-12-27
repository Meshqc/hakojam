#!/usr/bin/env bash
# Puts the newest collection into public/catalog. Needs GH_TOKEN in the environment.
set -euo pipefail
repo="${GITHUB_REPOSITORY:-Meshqc/meshfeed}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
name="$(gh release view catalog -R "$repo" --json assets --jq '.assets | map(select(.state == "uploaded")) | sort_by(.createdAt) | last | .name')" # an upload that was cut off is not "uploaded"
for try in 1 2 3; do
  gh release download catalog -R "$repo" -p "$name" -D "$tmp" --clobber && break
  [ "$try" = 3 ] && exit 1
  sleep 10
done
mkdir -p public/catalog
tar -xf "$tmp/$name" -C public/catalog
# nothing but our own data and pictures may end up on the site
find public/catalog -type l -delete
find public/catalog -type f ! -path 'public/catalog/i/*.webp' ! -name catalog.json ! -name issues.json ! -name skipped.json -delete
echo "Got $name: $(find public/catalog/i -type f | wc -l) pictures"
