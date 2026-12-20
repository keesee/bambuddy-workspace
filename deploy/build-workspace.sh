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
remote_ref=$(git -c http.version=HTTP/1.1 ls-remote --exit-code origin "refs/heads/$branch")
if [[ "${remote_ref%%$'\t'*}" != "$commit" ]]; then
  printf 'Push and verify the source branch before building a release.\n' >&2
  exit 1
fi

# The archive supplies the build inputs, so untracked files and local
# dependencies in the editable checkout cannot affect the image.
build_dir=$(mktemp -d)
trap 'rm -rf -- "$build_dir"' EXIT
git archive "$commit" frontend backend/app/schemas/settings.py deploy/Dockerfile.workspace | tar -x -C "$build_dir"

node_image=${BAMBUDDY_NODE_IMAGE:-node:24-bookworm}
node=(docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp
      --mount "type=bind,source=$build_dir,target=/workspace" -w /workspace/frontend)
"${node[@]}" "$node_image" npm ci --no-audit --no-fund
"${node[@]}" --network none "$node_image" npm run build

# Pass only the generated assets and reviewed schema to Docker.
image_dir="$build_dir/image"
install -d "$image_dir/backend/app/schemas"
mv "$build_dir/static" "$image_dir/static"
chmod -R a+rX "$image_dir/static"
cp "$build_dir/backend/app/schemas/settings.py" "$image_dir/backend/app/schemas/"
image="bambuddy-workspace:git-$commit"
docker build --pull=false --label "org.opencontainers.image.revision=$commit" \
  --tag "$image" --file "$build_dir/deploy/Dockerfile.workspace" "$image_dir"
printf 'Built %s from published commit %s.\n' "$image" "$commit"
