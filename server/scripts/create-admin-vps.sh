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

printf 'Admin email: '
IFS= read -r admin_email
printf 'Display name [Quitech Super Admin]: '
IFS= read -r admin_name
printf 'Admin password (at least 8 characters): '
stty -echo
IFS= read -r admin_password
stty echo
printf '\n'

admin_name=${admin_name:-"Quitech Super Admin"}

if [ -z "$admin_email" ] || [ ${#admin_password} -lt 8 ]; then
  echo "A valid email and a password of at least 8 characters are required." >&2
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
      npm run migrate
      npm run admin:create
    '

unset admin_password
