FROM docker.io/oven/bun:1.5.0-alpine AS builder
WORKDIR /build

# Before the sources, so that a change in them does not install the packages again.
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --ignore-scripts

COPY tsconfig.json ./
COPY src ./src
RUN bun build --check src/ --minify --compile --trim --bytecode --no-compile-autoload-bunfig --outfile app --target bun

# The compiled application has its own Bun.
FROM docker.io/library/alpine:3.24

RUN apk add --no-cache libstdc++ && \
addgroup -S backend-group && \
adduser -S -D -H -G backend-group backend-user

# From the least to the most often changed.
COPY --chmod=555 --from=docker.io/arigaio/atlas:1.3.0-distroless /atlas /usr/local/bin/atlas

WORKDIR /backend

COPY --chmod=555 atlas/migrations ./atlas/migrations
COPY --chmod=555 --from=builder /build/app ./app

USER backend-user:backend-group

CMD ["/backend/app"]
