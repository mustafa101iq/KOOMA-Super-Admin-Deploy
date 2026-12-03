#!/bin/sh
set -eu

: "${GITHUB_TOKEN:?GITHUB_TOKEN is required}"

sourceRepository="https://github.com/tabarak21/KOOMA-Super-Admin-New.git"
deployRepository="https://github.com/mustafa101iq/KOOMA-Super-Admin-Deploy.git"
intervalSeconds="${SYNC_INTERVAL_SECONDS:-60}"

credentials=$(printf 'x-access-token:%s' "$GITHUB_TOKEN" | base64 | tr -d '\n')
authorizationHeader="Authorization: Basic $credentials"

git config --global user.name "KOOMA Source Sync"
git config --global user.email "source-sync@kooma.local"

while true; do
  workingDirectory=$(mktemp -d)

  if git -c http.extraHeader="$authorizationHeader" clone \
    --depth 1 \
    --branch master \
    "$sourceRepository" \
    "$workingDirectory/source" \
    && git -c http.extraHeader="$authorizationHeader" clone \
      --depth 1 \
      --branch master \
      "$deployRepository" \
      "$workingDirectory/deploy"; then
    sourceCommit=$(git -C "$workingDirectory/source" rev-parse HEAD)

    rsync -a --delete \
      --exclude='.git/' \
      --exclude='.github/' \
      --exclude='sync/' \
      "$workingDirectory/source/" \
      "$workingDirectory/deploy/"

    git -C "$workingDirectory/deploy" add -A

    if ! git -C "$workingDirectory/deploy" diff --cached --quiet; then
      git -C "$workingDirectory/deploy" commit \
        -m "Sync tabarak21 master at $sourceCommit"
      git -C "$workingDirectory/deploy" \
        -c http.extraHeader="$authorizationHeader" \
        push origin master
    fi
  fi

  rm -rf "$workingDirectory"
  sleep "$intervalSeconds"
done
