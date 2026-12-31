# buddy-stream-backend

BuddyStream is a social live-video platform. A person registers, follows other people, opens a channel, and goes live. Viewers play that broadcast and talk in its chat. Amazon IVS accepts the video and serves playback. This service keeps the application side: accounts, roles, channel and stream records, follows, avatars, thumbnails, and the chat.

One Bun process serves HTTP and Socket.IO. Hono handles HTTP under `/api/v1`. Socket.IO handles chat and session extension at `/socket.io/`. Access and refresh tokens travel as HttpOnly cookies (`accessToken`, `refreshToken`).

## Stack

- [Bun](https://bun.sh) 1.4
- [Hono](https://hono.dev) with Zod OpenAPI and [Scalar](https://scalar.com)
- PostgreSQL 18, Drizzle schema, [Atlas](https://atlasgo.io) migrations
- Socket.IO on `@socket.io/bun-engine`
- S3-compatible storage for avatars and stream thumbnails
- Amazon SQS and `media-worker`, a separate application that makes the sizes of images
- Optional [Valkey](https://valkey.io) for chat rate limits and fan-out across instances

## Requirements

- Bun 1.4
- PostgreSQL 18
- [mise](https://mise.jdx.dev) when generating or applying migrations (`atlas` is pinned in `mise.toml`)
- Docker when generating a migration (`atlas.hcl` boots a throwaway Postgres 18)

## Configuration

Copy `.env.example` to `.env` and change what you need. `.env` is gitignored. `bun run dev` loads it.

| Variable                          | Required        | Role                                                                         |
| --------------------------------- | --------------- | ---------------------------------------------------------------------------- |
| `DATABASE_URL`                    | yes             | PostgreSQL URL for the SQL client and Drizzle Kit                            |
| `ACCESS_TOKEN_SECRET`             | yes             | HMAC secret for access JWTs, 15–64 characters                                |
| `CLIENT_ORIGIN`                   | yes             | Frontend origin allowed by HTTP and Socket.IO CORS (`credentials: true`)     |
| `RECORDINGS_BUCKET`               | with recordings | Bucket that IVS writes to                                                    |
| `RECORDINGS_URL`                  | with recordings | Address of CloudFront in front of that bucket                                |
| `RECORDINGS_RETENTION_DAYS`       | no              | Has to match the lifecycle of the bucket. Defaults to `30`                   |
| `S3_ACCESS_KEY_ID`                | yes             | Object storage credentials                                                   |
| `S3_SECRET_ACCESS_KEY`            | yes             | Object storage credentials                                                   |
| `S3_BUCKET`                       | yes             | Bucket for avatars and thumbnails                                            |
| `S3_REGION`                       | yes             | Bucket region                                                                |
| `IMAGE_JOBS_QUEUE_URL`            | yes             | SQS queue read by `media-worker`                                             |
| `IMAGE_RESULTS_QUEUE_URL`         | yes             | SQS queue with its answers                                                   |
| `S3_ENDPOINT`                     | no              | Custom S3 endpoint                                                           |
| `ASSETS_URL`                      | no              | Public address of the bucket. Without it alerts in OBS have no files         |
| `S3_SESSION_TOKEN`                | no              | Temporary credentials                                                        |
| `IVS_RECORDING_CONFIGURATION_ARN` | no              | Lets IVS record the new channels. Needs the bucket and the address below     |
| `IVS_REGION`                      | no              | Region of Amazon IVS. Omitted, channels are created without video            |
| `SEED_SAMPLE_PASSWORD`            | no              | With it `db-seed` adds sample accounts, all with this password               |
| `STREAM_KEY_SECRET`               | with IVS        | 64 hex characters (`openssl rand -hex 32`) that encrypt the stream keys      |
| `VALKEY_URL`                      | no              | Shared rate limit and realtime fan-out. Omitted, both stay in process memory |
| `METRICS_PORT`                    | no              | Port of `/metrics` for Prometheus. Omitted, there are no metrics             |
| `PORT`                            | no              | Listen port. Defaults to `3000`                                              |

IVS and the search for recordings use the standard AWS credentials, locally for example `AWS_PROFILE`. Changing `STREAM_KEY_SECRET` makes the stored stream keys unreadable.

## Run locally

```sh
bun install
bun run db-apply
bun run db-seed
bun run dev
```

Postgres must already be reachable at `DATABASE_URL`. This one matches `.env.example` and keeps its data in a volume:

```sh
docker run -d --name buddystream-db -p 127.0.0.1:5432:5432 -v buddystream-db:/var/lib/postgresql \
  -e POSTGRES_USER=buddystream -e POSTGRES_PASSWORD=buddystream -e POSTGRES_DB=buddystream postgres:18.6-alpine
```

`db-seed` adds the roles, without which nobody can register. With `SEED_SAMPLE_PASSWORD` it also adds three streamers, six viewers, their streams and chats. Their names are in `src/bootstrap/sampleData.ts`. They have no video, and where IVS is configured their live streams soon end.

- API reference: http://localhost:3000/api/v1/docs/scalar
- OpenAPI document: http://localhost:3000/api/v1/docs

HTTP routes cover auth, the signed-in user, channels, streams, and follows. Chat is Socket.IO only. Notes for both live in `docs/api-endpoints.md` and `docs/ws-endpoints.md`.

### Repeating a request

A `POST` to `/channels`, `/streams` or `/users` can carry `Idempotency-Key: "<uuid>"`, with the quotes. The first successful response is kept for 24 hours and answers every repetition with the same key, marked with `Idempotency-Replayed: true`. A refused or failed request is not kept, so it can be repeated with the same key.

| Status | Code                      | When                                        |
| ------ | ------------------------- | ------------------------------------------- |
| 400    | `idempotency.key.invalid` | the key is not a UUID in quotes             |
| 409    | `idempotency.in_progress` | the first request has not finished          |
| 422    | `idempotency.key.reused`  | the path or the body differs from the first |
| 503    | `idempotency.unavailable` | Valkey does not answer                      |

In the chat the client can choose the `id` of a message in `chat:send`. Sent again with the same `id`, it is saved and broadcast once.

## Metrics

With `METRICS_PORT=9464` every instance answers Prometheus on `http://localhost:9464/metrics`. The port is separate, because everything on `PORT` is public.

| Metric                                | Meaning                                                                              |
| ------------------------------------- | ------------------------------------------------------------------------------------ |
| `http_request_duration_seconds`       | time to the response, by route and status; its count gives the share of errors       |
| `domain_event_delivery_seconds`       | from publishing an event to handling it, on this instance or on another one          |
| `socket_command_duration_seconds`     | from receiving a chat command to handling it, by event and `code`: `ok` or the error |
| `chat_connections`, `sse_connections` | open connections of this instance                                                    |
| `process_*`, `nodejs_*`               | CPU, memory and the event loop                                                       |

## Database

The Drizzle schema is `src/infrastructure/db/schema`. Atlas stores SQL in `atlas/migrations`.

```sh
bun run db-diff   # write a migration from the current schema
bun run db-apply  # apply atlas/migrations using DATABASE_URL from .env
```

`db-diff` needs a running Docker daemon. `db-apply` sources `.env` itself.

## Checks

```sh
bun run format:check
bun run lint
bun run typecheck
bun run test
bun test:integration  # on a real PostgreSQL, Valkey and S3, needs Docker
```

`bun run format` and `bun run lint:fix` rewrite files. CI runs format, lint, typecheck, `bun audit`, `bun run test` and `bun test:integration` (see `.github/workflows/check.yaml`).

## Layout

```
src/bootstrap     HTTP app and the Socket.IO server
src/config        compile-time app settings and runtime env
src/modules       auth, users, channels, streams, follows, chat, authorization
src/infrastructure  database, factories, sockets, object storage
docs              endpoint and authorization notes
atlas/migrations  SQL applied to Postgres
```

Each module splits into `api`, `application`, `domain`, and `infrastructure`.
