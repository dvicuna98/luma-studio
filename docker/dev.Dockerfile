# Development image: Rust, Node and the Laravel CLI, so nothing has to be installed on the host.
FROM node:lts-bookworm-slim AS node

FROM rust:1-bookworm

# Node and npm, taken from the official image.
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
 && ln -s ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx

RUN apt-get update \
 && apt-get install -y --no-install-recommends git curl ca-certificates pkg-config libssl-dev sqlite3 libsqlite3-dev \
 && rm -rf /var/lib/apt/lists/*

# The Laravel CLI, from Laravel's own installer.
RUN rustup component add rustfmt clippy
RUN curl -fsSL https://laravel.com/install.sh | sh
ENV PATH="/root/.laravel/bin:${PATH}"

# Build output stays out of the project folder, which is a slow bind mount on Windows.
ENV CARGO_TARGET_DIR=/var/cache/luma-studio/target

WORKDIR /app
EXPOSE 8000 5173
