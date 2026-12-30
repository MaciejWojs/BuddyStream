FROM docker.io/oven/bun:1.5.0-alpine AS builder
WORKDIR /build

COPY package.json bun.lock ./
RUN bun pm fetch

COPY . .
RUN bun install --offline --frozen-lockfile --ignore-scripts
RUN bun build src/index.ts --minify --compile --bytecode --format esm --no-compile-autoload-bunfig --outfile app --target bun

FROM docker.io/oven/bun:1.5.0-alpine

RUN addgroup -S worker-group && \
adduser -S -D -H -G worker-group worker-user

WORKDIR /worker

COPY --chown=root:root --chmod=555 \
    --from=builder /build/app /worker/app

USER worker-user:worker-group

CMD ["/worker/app"]
