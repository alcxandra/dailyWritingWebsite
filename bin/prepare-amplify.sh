#!/usr/bin/env bash
set -euo pipefail
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"
OUTPUT_DIR=".amplify-hosting"
COMPUTE_DIR="$OUTPUT_DIR/compute/default"
STATIC_DIR="$OUTPUT_DIR/static"
rm -rf "$OUTPUT_DIR"
mkdir -p "$COMPUTE_DIR" "$STATIC_DIR"
cp index.js "$COMPUTE_DIR/index.js"
cp -R public "$COMPUTE_DIR/public"
cp -R public/. "$STATIC_DIR/"
cp package.json package-lock.json "$COMPUTE_DIR/"
cp deploy-manifest.json "$OUTPUT_DIR/deploy-manifest.json"
(
  cd "$COMPUTE_DIR"
  npm install --omit=dev
)