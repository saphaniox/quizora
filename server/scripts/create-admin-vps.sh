#!/bin/sh
set -eu

container=${QUITECH_API_CONTAINER:-${1:-}}

if [ -z "$container" ]; then
  printf 'API container name or ID: '
  IFS= read -r container
fi

if [ -z "$container" ]; then
  echo "An API container name or ID is required." >&2
  exit 1
fi

if ! docker inspect "$container" >/dev/null 2>&1; then
  echo "Container '$container' was not found." >&2
  exit 1
fi

admin_email=${ADMIN_EMAIL:-"saptechug@gmail.com"}
admin_name=${ADMIN_NAME:-"Quitech Super Admin"}

if [ -n "${ADMIN_PASSWORD:-}" ]; then
  admin_password=$ADMIN_PASSWORD
else
  printf 'Admin password (at least 8 characters): '
  stty -echo
  IFS= read -r admin_password
  stty echo
  printf '\n'
fi

if [ ${#admin_password} -lt 8 ]; then
  echo "A password of at least 8 characters is required." >&2
  exit 1
fi

printf '%s\n' "$admin_password" |
  docker exec -i \
    -e "ADMIN_EMAIL=$admin_email" \
    -e "ADMIN_NAME=$admin_name" \
    "$container" \
    sh -c '
      set -eu
      IFS= read -r ADMIN_PASSWORD
      export ADMIN_PASSWORD
      if [ -f /app/package.json ]; then
        cd /app
      elif [ -f /package.json ]; then
        cd /
      else
        echo "Could not find the API package.json inside container." >&2
        exit 1
      fi
      npm run migrate
      npm run admin:create
    '

unset admin_password
