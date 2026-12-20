#!/usr/bin/env bash
set -euo pipefail

repo=$(git -C "$(dirname "${BASH_SOURCE[0]}")" rev-parse --show-toplevel)
cd "$repo"
branch=$(git symbolic-ref --quiet --short HEAD)
commit=$(git rev-parse HEAD)
if [[ -n "$(git status --porcelain --untracked-files=no)" ]]; then
  printf 'Commit tracked workspace changes before building a release.\n' >&2
  exit 1
fi
test "$(git remote get-url origin)" = https://github.com/keesee/bambuddy-workspace.git
remote_sha=$(curl -fsS --retry 2 --max-time 12 "https://api.github.com/repos/keesee/bambuddy-workspace/git/ref/heads/$branch" |
  python3 -c 'import json,sys; print(json.load(sys.stdin)["object"]["sha"])')
if [[ "$remote_sha" != "$commit" ]]; then
  printf 'Push and verify the source branch before building a release.\n' >&2
  exit 1
fi

# The archive supplies the build inputs, so untracked files and local
# dependencies in the editable checkout cannot affect the image.
build_dir=$(mktemp -d)
trap 'rm -rf -- "$build_dir"' EXIT
# This source revision is the upstream v1.4.0 image pinned in the Dockerfile.
upstream=a3b38bce639bc0033e1ba58c105809531428d97c
git merge-base --is-ancestor "$upstream" "$commit"
git diff --no-renames --diff-filter=D --quiet "$upstream" "$commit" -- backend/app
mapfile -d '' -t backend_files < <(git diff -z --name-only --no-renames "$upstream" "$commit" -- backend/app)
git archive "$commit" frontend deploy/Dockerfile.workspace "${backend_files[@]}" | tar -x -C "$build_dir"

node_image=${BAMBUDDY_NODE_IMAGE:-node:24-bookworm}
node=(docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp
      --mount "type=bind,source=$build_dir,target=/workspace" -w /workspace/frontend)
"${node[@]}" "$node_image" npm ci --no-audit --no-fund
# npm can omit this optional native package even on the supported build platform.
# Recover only the exact artifact named by the lockfile and verify it before use.
package=node_modules/@rolldown/binding-linux-x64-gnu
if [[ "$(uname -m)" == x86_64 && ! -d "$build_dir/frontend/$package" ]]; then
  python3 - "$build_dir/frontend" "$package" <<'PACKAGE'
import base64
import hashlib
import hmac
import io
import json
import subprocess
import sys
import tarfile
from pathlib import Path

frontend, package = Path(sys.argv[1]), sys.argv[2]
entry = json.loads((frontend / 'package-lock.json').read_text())['packages'][package]
payload = subprocess.check_output(['curl', '-fSsL', '--retry', '3', '--max-time', '45', entry['resolved']])
actual = 'sha512-' + base64.b64encode(hashlib.sha512(payload).digest()).decode()
if not hmac.compare_digest(actual, entry['integrity']):
    sys.exit('Rolldown package integrity mismatch')
directory = frontend / package
directory.mkdir(parents=True, exist_ok=True)
with tarfile.open(fileobj=io.BytesIO(payload), mode='r:gz') as archive:
    for name in ('package.json', 'rolldown-binding.linux-x64-gnu.node'):
        (directory / name).write_bytes(archive.extractfile('package/' + name).read())
print(f"Restored locked Rolldown package {entry['version']} with matching SHA-512 integrity")
PACKAGE
fi
"${node[@]}" --network none "$node_image" npm run build

# Pass only the generated assets and reviewed backend files to Docker.
image_dir="$build_dir/image"
install -d "$image_dir/backend"
mv "$build_dir/static" "$image_dir/static"
chmod -R a+rX "$image_dir/static"
mv "$build_dir/backend/app" "$image_dir/backend/app"
chmod -R a+rX "$image_dir/backend/app"
image="bambuddy-workspace:git-$commit"
docker build --pull=false --label "org.opencontainers.image.revision=$commit" \
  --tag "$image" --file "$build_dir/deploy/Dockerfile.workspace" "$image_dir"
printf 'Built %s from published commit %s.\n' "$image" "$commit"
