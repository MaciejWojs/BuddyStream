# Working on buddy-stream-backend

The backend of BuddyStream, a live-streaming platform and an engineering thesis. [README.md](README.md) covers setup and configuration. This file says how the code is built and what to keep when changing it.

## Assumptions

- Amazon IVS takes in and plays the video. This service keeps only the application side and never handles video itself.
- The service runs in several instances. Anything that must be shared goes to PostgreSQL or Valkey, never only to process memory. Without `VALKEY_URL` it must still work as a single instance.
- PostgreSQL is the source of truth. Valkey holds what may be lost: caches with a TTL, rate limits and messages between instances.
- S3 holds images. The database keeps only their keys and small placeholders.
- `media-worker` is a separate application that makes the sizes of images, so that decoding them cannot take the memory of the API. The backend checks the header, stores the file in `incoming/` and sends a job to SQS (`ImageUploads`), then answers 202. The result comes back through a second queue. Any instance takes it (`finishImage`), saves the key and publishes `image.processed`, which reaches the user as the SSE event `image_processed`. A message may come twice or late, so saving must allow it.
- A user has at most one channel, and a channel at most one active stream (`ready` or `live`). The video makes a stream `live`, and creates it if the owner has not prepared one, but only the owner sees it until they publish it (`published_at`). Its recording is private too, until the owner publishes it (`recording_published_at`). The owner can choose in the channel to publish either of them at once. Chat messages and the live room are open only while the stream is live and public. Chat blocks belong to the channel and can be listed, placed and lifted over HTTP when no stream is live; those changes are published only when a live stream exists.
- Access and refresh tokens travel as HttpOnly cookies (`accessToken`, `refreshToken`). Socket.IO also accepts `auth:extend`.
- An access token works until it expires, unless its session has ended: `auth.session.ended` puts the session on a list in the memory of every instance (`endedSessions`), so that requests do not read the database.
- `BlockUser` blocks a whole account: it ends the sessions and takes the user off the air. A chat block is something else and belongs to one channel.
- The global role `admin` is given only in the database.
- Creating a channel also creates its IVS channel, when IVS is configured. The stream key is stored encrypted and only the channel owner can read or replace it. Clients never start a stream: every instance asks IVS every 5 s (`SyncLiveStreams`) and ends a stream after 30 s without a signal. The owner may cancel a stream that is `ready` and end one that is `live` (`EndStream`).
- OBS connects again as long as its stream key works. The owner ends a stream only in OBS. Whoever ends it with the permission `stream.end` replaces the key (`TakeOffAir`), and OBS cannot come back. The same happens to a stream that stays private longer than `max_private_seconds`.
- When a stream becomes public, `AnnounceStream` saves a notification for each follower and then publishes `stream.started`. The SSE event reaches those who are online, and `GET /notifications` has the last 30 days for everybody else. Followers with `notifies_streams` turned off get neither.
- `user_settings` has a row only for those who have changed something. `GET /auth/me` returns the settings with the user, and `PATCH /users/me/settings` changes some of them.
- A repeated `POST` with the same `Idempotency-Key` has one effect (`idempotency`). It is not mounted on `/auth`, because its responses set cookies. The other methods set a value or remove something. A chat message has the `id` chosen by its author instead.
- `Metrics` holds what Prometheus reads. Labels take only values from a short, fixed list, such as the pattern of a route, never an id.
- `AuthorizationSeed` is not run at process start, but by `bun run db-seed`, in the cluster by a job after the migrations. Registration looks up the global role named `user`, so that seed has to be in the database. `SampleSeed` runs after it only with `SEED_SAMPLE_PASSWORD`.

## Architecture

One process serves HTTP (Hono, `/api/v1`) and Socket.IO (`/socket.io/`). `src/index.ts` builds the key-value store, repositories, domain events, the realtime server and the HTTP app. `src/modules/<module>` is split into layers. Modules today: `alerts`, `auth`, `authorization`, `channels`, `chat`, `discovery`, `events`, `follows`, `notifications`, `settings`, `statistics`, `streams`, `system`, `users`.

| Layer            | Holds                                                                                     | May use                                                                                                       |
| ---------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `domain`         | entities, value objects, errors, events, repository interfaces                            | other domains, `shared`, `config`                                                                             |
| `application`    | use cases with `execute`, policies such as `ChatAccessPolicy`, seed                       | `domain`, use cases of other modules, `config`. `<Module>UseCases` and the seed take `IRepositoryFactory`     |
| `infrastructure` | DAOs (Drizzle rows), repositories (domain objects), factories, events, sockets, key-value | `domain`, `shared`, `config`, the database, S3, Valkey                                                        |
| `api`            | routes, socket handlers, Zod schemas, OpenAPI                                             | `application`, `domain`. Routes take `UseCaseFactory`; socket handlers take `SocketServer` and `DomainEvents` |

- Dependencies come through the constructor. `DbDaoFactory`, `RepositoryFactory` and `UseCaseFactory` live in `src/infrastructure/factories`. `productionRepositories` wires Postgres, S3 and the optional chat-block cache. `<Module>UseCases` builds each use case.
- A DAO knows rows and a repository knows entities. The mappers in `infrastructure/mappers` of the module translate between them.
- Entities are immutable: a change returns a new one.
- A value object checks itself in the constructor and throws the error of its module, e.g. `StreamError('stream.title.invalid')`. Limits come from `APP_CONFIG`.
- Errors have a code from the catalog of their module. `asClientDomainError` in `src/shared/api/errors/mapDomainError.ts` turns their kind into an HTTP status. `invariant` has none, so the API has to map it, or it ends as 500. Chat maps `permission.denied` to 403 and several chat invariants to 409 in `chatHttpError` / `chatClientError`.
- A route for signed-in users starts with `requireSession(c)`, which answers 401 by itself.
- Authorization checks a permission code, never the name of a role. Roles are global or given by one streamer. The channel owner passes `ChatAccessPolicy` without a permission code.
- When a decision depends on the current row, make it under a lock and save in the same transaction, like `ChatMessageRepository.change`.

### Events

- A use case that notifies others saves first and then publishes a domain event. It does not know about sockets or other instances. Use cases receive `IDomainEvents`, which can only `publish`.
- Add an event to `domain/events/<module>.domain-events.ts`. Its name is `<module>.<thing>.<past tense>` and its schema is a Zod codec. Spread that catalog into `src/shared/domain/events/domainEvents.ts`.
- `DomainEvents.on` runs once, on the instance where it happened. `onEveryInstance` runs on all of them, so it may reach only its own clients. Production handlers today use `onEveryInstance`. All instances share one channel (`backend:domain-events`); do not add another.
- Events are not stored. One is lost if the process dies between saving and publishing. `publish` never rejects: a failing handler cannot undo what has happened.
- Client requests over the socket are commands (`chat:send`, `auth:extend`) and have acks. What the server broadcasts has the name of the domain event (`chat.message.sent`), with its own wire schema. Failures also go out as `chat:error`.

## Adding a feature

1. Domain: value objects, entity, errors.
2. Table in `src/infrastructure/db/schema`, then `bun run db-diff`. Apply with `bun run db-apply`. Never edit a migration that is already on `main`.
3. DAO, its double in `tests/<module>/dao`, mapper and repository. Register the DAO in `IDbDaoFactory` / `DbDaoFactory` (and `DbDaoFactoryTest`) and the repository in `IRepositoryFactory` / `RepositoryFactory`.
4. Use case, added to `<Module>UseCases`. A new module also goes on `UseCaseFactory`. Put new permission codes in `AuthorizationSeed`.
5. Route or socket event with its schemas. A new domain event also needs a wire schema if clients should see it.
6. Tests.

Copy the neighbouring module. Folder names already differ: `usecases`, `use-cases`, or use-case files directly under `application`.

## Style

Before adding a file, open a neighbouring one and copy its shape.

- Leave out return types that TypeScript infers. Declare one only when the inferred type would be wrong or too wide.
- Comment only what the code cannot show, such as a reason or a workaround.
- Use what Bun, Hono, Zod or Drizzle already offer before writing your own. Add an abstraction when it removes real duplication.
- Compile Zod schemas with `z.compile` when they are reused, and use `.validate()` when only correctness matters. `bunfig.toml` preloads `zod/compile`; `src/index.ts` imports it first for a compiled binary. See [the Zod rule](.cursor/rules/zod-compile-validate.mdc).
- `JSON.parse` of data from outside belongs in a `try`.

## Tests

- Module tests live in `tests/<module>/<layer>`. Doubles are classes in `tests/<module>/dao/*.dao.test.ts`. HTTP helpers and route tests also sit in `tests/api`. Shared doubles and infrastructure tests sit in `tests/shared` and `tests/infrastructure`.
- `tests/setup.ts` calls `createAppTest()` before each test. `appTest()` returns that graph of use cases on in-memory doubles. Prefer it to mocking.
- The doubles do not show races, constraints or SQL mistakes. SQL and constraints are tested in `tests/integration/database` on a PostgreSQL from Testcontainers, with the migrations from `atlas/migrations`. Wrap each of them in `rolledBack`. The behaviour of Valkey is tested in `tests/integration/key-value`, and of S3, with Floci, in `tests/integration/storage`. Only `bun test:integration` runs all of these. Its files share one container of each service, so use keys of your own. They do not replace the tests on doubles. Check races by hand, and realtime changes on two instances with Valkey.

## Before committing

```sh
bun fmt
bun run lint
bun run typecheck
bun run test
```

The pre-commit hook runs lint, format, typecheck, `bun run test` and `bun audit`. CI in `.github/workflows/check.yaml` runs the same checks and `bun test:integration`, the tests with the settings from `.env.example`. A new required variable has to be added there.

- Commits follow Conventional Commits, in English, one logical change each, signed and without attribution lines.
- Changing a socket event or a response breaks the [frontend](https://github.com/MaciejWojs/BuddyStream-Frontend). Change both and mark the commit with `!`.
- `trustedDependencies` stays empty: Bun crashes on the native module that `ssh2`, a dependency of Testcontainers, would build.
- Never commit `.env`. `docs/` and `TODO.md` are local notes and are not in the repository.
