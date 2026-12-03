#!/bin/sh
set -eu

API_UPSTREAM="${API_UPSTREAM:-}"

if [ -z "$API_UPSTREAM" ]; then
  echo "API_UPSTREAM is required (origin only, e.g. https://staging-api.example.com)" >&2
  exit 1
fi

case "$API_UPSTREAM" in
  http://*|https://*) ;;
  *)
    echo "API_UPSTREAM must start with http:// or https://" >&2
    exit 1
    ;;
esac

API_UPSTREAM="${API_UPSTREAM%/}"

export API_UPSTREAM
envsubst '$API_UPSTREAM' \
  < /etc/nginx/templates/default.conf.template \
  > /etc/nginx/conf.d/default.conf

exec nginx -g 'daemon off;'
