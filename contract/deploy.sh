#!/usr/bin/env bash
# Compila el contrato y lo despliega a Stellar Testnet.
# Requiere el Stellar CLI (https://developers.stellar.org/docs/tools/cli)
# y una identidad ya configurada (stellar keys generate --network testnet --fund).
set -euo pipefail

IDENTITY="${1:-rps-deployer}"

cd "$(dirname "$0")"
stellar contract build

stellar contract deploy \
  --wasm target/wasm32v1-none/release/rps.wasm \
  --source "$IDENTITY" \
  --network testnet \
  --alias rps
