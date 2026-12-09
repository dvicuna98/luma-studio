#!/bin/sh
# Starts the development servers inside the container.
set -e

[ -f .env ] || cp .env.example .env
grep -q "^APP_KEY=base64:" .env || laravel key:generate
[ -d node_modules/.bin ] || npm install

laravel migrate
exec laravel dev
