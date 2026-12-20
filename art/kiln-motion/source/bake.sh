#!/bin/bash
# Rebuild the small runtime asset. This is separate from rendering videos.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../.." && pwd)"
scratch="$(mktemp -d "${TMPDIR:-/tmp}/kiln-bake.XXXXXXXX")"
"${CXX:-c++}" -std=c++17 -O2 "$here/bake.cpp" -o "$scratch/bake"
"$scratch/bake" > "$scratch/kiln.bin"
node - "$scratch/kiln.bin" "$root/src/kiln-data.js" <<'NODE'
const fs = require('node:fs');
const bytes = fs.readFileSync(process.argv[2]);
const payload = bytes.toString('base64');
fs.writeFileSync(process.argv[3], '// Generated with art/kiln-motion/source/bake.sh. Do not edit by hand.\nexport default "' + payload + '";\n');
console.log('Kiln asset', bytes.length, 'bytes before base64');
NODE
