#!/usr/bin/env bash
# Puts one image tag of uchiddenhorario live, or goes back to the one that was live when the new one isn't healthy.
#
# CI calls it through the deploy user's forced ssh command, with the tag as the ssh "command" and a short-lived GHCR token on stdin:
#   printf '%s\n' "$GITHUB_TOKEN" | ssh hiddenhorario@vps sha-abc1234
# By hand on the VPS (rolls back to an image that's already pulled, no token needed):
#   sudo -u hiddenhorario /opt/hiddenhorario/deploy.sh sha-abc1234
#   sudo -u hiddenhorario /opt/hiddenhorario/deploy.sh status
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")"
export DOCKER_CONFIG="$PWD/.docker"
IMAGE=ghcr.io/luvvyamy/uchiddenhorario

arg="${SSH_ORIGINAL_COMMAND:-${1:-}}"
arg="${arg##*/deploy.sh }" # tolerate "…/deploy.sh sha-x"
current="$(cat current-tag 2>/dev/null || true)"

if [[ "$arg" == "status" ]]; then
  echo "live: ${current:-none}"
  docker compose ps
  docker image ls "$IMAGE" --format '{{.Tag}}  {{.CreatedSince}}  {{.Size}}'
  exit 0
fi
if [[ ! "$arg" =~ ^(sha-[0-9a-f]{7,40}|latest)$ ]]; then
  echo "usage: deploy.sh sha-<commit> | latest | status" >&2
  exit 2
fi
tag="$arg"

# a token on stdin means "pull it from GHCR"; it's only kept for the pull
token=""
if [[ ! -t 0 ]]; then read -r token || true; fi
if [[ -n "$token" ]]; then
  printf '%s' "$token" | docker login ghcr.io -u luvvyamy --password-stdin >/dev/null
  trap 'docker logout ghcr.io >/dev/null 2>&1 || true' EXIT
  docker pull -q "$IMAGE:$tag"
  docker logout ghcr.io >/dev/null 2>&1 || true
elif ! docker image inspect "$IMAGE:$tag" >/dev/null 2>&1; then
  echo "$IMAGE:$tag isn't here and there's no token to pull it" >&2
  exit 1
fi

up() { TAG="$1" docker compose up -d --remove-orphans --wait --wait-timeout 60; }

echo "deploying $tag (was: ${current:-none})"
if up "$tag"; then
  echo "$tag" > current-tag
  echo "live: $tag"
  # keep the live image and the one before it, drop older hiddenhorario images so they don't pile up
  keep="$tag ${current:-}"
  docker image ls "$IMAGE" --format '{{.Tag}}' | while read -r t; do
    [[ " $keep " == *" $t "* || "$t" == "latest" ]] || docker image rm -f "$IMAGE:$t" >/dev/null 2>&1 || true
  done
  docker image prune -f >/dev/null
  exit 0
fi

echo "$tag didn't come up healthy" >&2
docker compose logs --tail 40 >&2 || true
if [[ -n "$current" && "$current" != "$tag" ]]; then
  echo "rolling back to $current" >&2
  up "$current" || true
fi
exit 1
