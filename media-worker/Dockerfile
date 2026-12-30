FROM docker.io/oven/bun:1.5.0-alpine AS builder
WORKDIR /build

# Before the sources, so that a change in them does not install the packages again.
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --ignore-scripts

COPY tsconfig.json ./
COPY src ./src
RUN bun build --check src/index.ts --minify --compile --trim --bytecode --format esm --no-compile-autoload-bunfig --outfile app --target bun

# The compiled application has its own Bun.
FROM docker.io/library/alpine:3.24

RUN apk add --no-cache libstdc++ && \
addgroup -S worker-group && \
adduser -S -D -H -G worker-group worker-user

WORKDIR /worker

COPY --chmod=555 --from=builder /build/app ./app

USER worker-user:worker-group

CMD ["/worker/app"]
