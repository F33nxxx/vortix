#!/usr/bin/env bash
# Deploy vor7ix.org: the Cloudflare Pages project "vor7ix-site" (direct upload, no Git link).
#
#   tools/deploy.sh            # preview at https://preview.vor7ix-site.pages.dev
#   tools/deploy.sh --live     # production: vor7ix.org and www.vor7ix.org
#
# Needs wrangler 4 (Node 22+) logged in to the account that owns vor7ix-site: npx wrangler login.
# What gets uploaded: the built pages at the repo root, _headers, _redirects, _routes.json, the
# functions/ forwarder (keeps the old back end running; see functions/_lib/backend.js), and the
# $MISHKIT pages from ../MISHKIT, so the voucher terms stay online at /mishkit/.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BRANCH=preview
[ "${1:-}" = "--live" ] && BRANCH=main
MISHKIT="$ROOT/../MISHKIT"
[ -d "$MISHKIT/mishkit" ] || { echo "Missing $MISHKIT (git clone F33nxxx/MISHKIT next to this repo)." >&2; exit 1; }

python3 "$ROOT/tools/build.py" >/dev/null
OUT="$(mktemp -d)"; trap 'rm -rf "$OUT"' EXIT
mkdir -p "$OUT/public"
(cd "$ROOT" && git ls-files -z) | (cd "$ROOT" && xargs -0 cp --parents -t "$OUT/public")
rm -rf "$OUT/public/site-src" "$OUT/public/tools" "$OUT/public/functions" \
       "$OUT/public/README.md" "$OUT/public/TEMPLATES.md" "$OUT/public/.gitignore"
cp -r "$MISHKIT/mishkit" "$OUT/public/mishkit"
cp "$MISHKIT/assets/mishkit-thumb.jpg" "$OUT/public/assets/"
cp -r "$ROOT/functions" "$OUT/functions"
cd "$OUT"
npx wrangler pages deploy public --project-name vor7ix-site --branch "$BRANCH" --commit-dirty=true \
  --commit-message "vor7ix.org from $(git -C "$ROOT" rev-parse --short HEAD)"
