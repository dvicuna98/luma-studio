#!/bin/sh
# Starts the production server: the database is brought up to date first.
set -e

studio migrate --force
exec studio
