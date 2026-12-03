#!/bin/sh
set -e

# .env is only a fallback — Railway injects real env vars directly.
# Laravel reads those first, so a missing .env is fine in production.
if [ ! -f .env ]; then
  cp .env.example .env
fi

# Generate APP_KEY only if neither env nor .env has one.
# In Railway, set APP_KEY as a persistent variable instead so it
# does not change on every redeploy.
if [ -z "$APP_KEY" ]; then
  if ! grep -q '^APP_KEY=.\+' .env 2>/dev/null; then
    php artisan key:generate --force
  fi
fi

# SQLite: make sure the file exists before migrate runs.
# With a Railway Volume mounted at /app/database, set
# DB_DATABASE=/app/database/database.sqlite so data survives redeploys.
if [ "${DB_CONNECTION:-sqlite}" = "sqlite" ]; then
  DB_FILE="${DB_DATABASE:-database/database.sqlite}"
  mkdir -p "$(dirname "$DB_FILE")"
  touch "$DB_FILE"
fi

php artisan migrate --force
php artisan config:clear
php artisan route:clear
php artisan view:clear

exec php artisan serve --host=0.0.0.0 --port="${PORT:-8000}"
