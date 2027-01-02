#!/usr/bin/env bash
# Builds the site for Cloudflare into .site-out. The site's own files stay as they are.
set -euo pipefail
cd "$(dirname "$0")/.."
command -v jekyll >/dev/null && gem list -i jekyll-redirect-from >/dev/null || gem install --no-document jekyll:4.4.1 jekyll-redirect-from:0.16.0
rm -rf .site-out
python3 hosting/credits.py || echo "::warning::The credits list was not refreshed; the saved one is used."
JEKYLL_ENV=production jekyll build -q -d .site-out
python3 hosting/topics.py .site-out
python3 hosting/thanks.py .site-out || echo "::warning::The thank-you lines were not added."
python3 hosting/report.py .site-out || echo "::warning::The Coming Next lines were not added."
python3 hosting/prepare.py .site-out
