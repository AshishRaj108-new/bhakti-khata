#!/usr/bin/env bash
# Writes the store's signing key from the secrets KEY (base64) and PASS to the file $1, and says plainly what is wrong with them.
# The key's alias is read from the key itself and handed to the next steps as BK_KEY_ALIAS.
set -u
if [ -z "${KEY:-}" ] || [ -z "${PASS:-}" ]; then echo "::error::Add the secrets STORE_KEYSTORE_BASE64, STORE_KEYSTORE_PASSWORD and STORE_KEY_PASSWORD first (README, Store version)"; exit 1; fi
echo "$KEY" | tr -d '[:space:]' | base64 -d > "$1" 2> /dev/null || { echo "::error::STORE_KEYSTORE_BASE64 is not complete. Copy it again"; exit 1; }
LIST=$(keytool -list -keystore "$1" -storepass:env PASS 2> /dev/null) || { echo "::error::The key and STORE_KEYSTORE_PASSWORD do not match"; exit 1; }
ALIAS=$(echo "$LIST" | grep PrivateKeyEntry | head -1 | cut -d, -f1)
if [ -z "$ALIAS" ]; then echo "::error::There is no signing key in this file"; exit 1; fi
echo "BK_KEY_ALIAS=$ALIAS" >> "$GITHUB_ENV"
