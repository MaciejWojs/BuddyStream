import { randomUUIDv7 } from 'bun';

import { db } from '@/infrastructure/db/client';
import { AuthorizationSeed } from '@/modules/authorization/application/seed/AuthorizationSeed';
import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { type User } from '@/modules/users/domain/entities/User';
import { Email } from '@/modules/users/domain/value-objects/Email';
import { Password } from '@/modules/users/domain/value-objects/Password';
import { Username } from '@/modules/users/domain/value-objects/Username';

import { loadUseCases, repositories } from './useCases';

const VIEWERS = Number(process.env.VIEWERS ?? 300);
const STREAMS = Number(process.env.STREAMS ?? 30);
/** Streams that go live during `notifications.ts`. Every viewer follows their owners. */
const ANNOUNCED = Number(process.env.ANNOUNCED ?? 10);

const { auth, channels, follows, streams } = loadUseCases({ publish: () => Promise.resolve() });
const run = Date.now().toString(36);
const rawPassword = `Aa1!${randomUUIDv7()}`;
const password = await Password.create(rawPassword);

const times = <T>(count: number, create: (index: number) => Promise<T>) =>
  Promise.all(Array.from({ length: count }, (_, index) => create(index)));

function register(name: string) {
  return auth.registerUser().execute(new Email(`${name}@example.com`), password, new Username(name));
}

async function createStream(name: string) {
  const owner = await register(`load_${run}_${name}`);
  const channel = await channels.createChannel().execute(owner.userId);
  const stream = await streams
    .createStream()
    .execute(owner.userId, channel.id, new StreamTitle(name), new StreamDescription('Load test'));
  return { owner, stream };
}

async function goLive(index: number) {
  const { owner, stream } = await createStream(`streamer_${index}`);
  await streams.markStreamLive().execute(stream.id, new Date(), new IvsStreamId(`load-${stream.id.value}`));
  await streams.publishStream().execute(owner.userId, stream.id);
  return { ownerId: owner.userId.value, streamId: stream.id.value };
}

async function signIn(user: User) {
  const { accessToken } = await auth.loginUser().execute(user.email, rawPassword);
  return { accessToken, email: user.email.value };
}

await new AuthorizationSeed(repositories).execute();
const live = await times(STREAMS, goLive);
const announced = await times(ANNOUNCED, (index) => createStream(`announced_${index}`));
const viewers = await times(VIEWERS, (index) => register(`load_${run}_viewer_${index}`));
for (const { owner } of announced) {
  await Promise.all(viewers.map((viewer) => follows.followUser().execute(viewer.userId, owner.userId)));
}

await Bun.write(
  `${import.meta.dir}/data.json`,
  JSON.stringify({
    announced: announced.map(({ owner, stream }) => ({ ownerId: owner.userId.value, streamId: stream.id.value })),
    password: rawPassword,
    streams: live,
    viewers: await Promise.all(viewers.map(signIn))
  })
);
await db.$client.close();
console.log(`${STREAMS} live streams and ${VIEWERS} signed-in viewers. The access tokens last 15 minutes.`);
