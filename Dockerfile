FROM php:8.3-cli

WORKDIR /app

ENV DEBIAN_FRONTEND=noninteractive

# System deps + PHP extensions needed by Laravel 12 (sqlite + pgsql so
# Railway can use SQLite with a Volume, or Postgres later without rebuilding)
RUN apt-get update && apt-get install -y --no-install-recommends \
    git curl unzip zip \
    libsqlite3-dev libpq-dev libonig-dev libzip-dev \
    && docker-php-ext-install pdo_sqlite pdo_pgsql pgsql mbstring zip bcmath pcntl \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

# Node 20 for Vite build
RUN curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && apt-get clean && rm -rf /var/lib/apt/lists/* \
    && node --version && npm --version

# Composer
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# App source
COPY . .

# PHP deps (no dev) + frontend build
RUN composer install --no-dev --optimize-autoloader --no-interaction --prefer-dist \
    && npm ci \
    && npm run build \
    && mkdir -p database storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && touch database/database.sqlite \
    && chown -R www-data:www-data storage bootstrap/cache database \
    && chmod -R 775 storage bootstrap/cache database

COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

EXPOSE 8000

ENTRYPOINT ["docker-entrypoint.sh"]
