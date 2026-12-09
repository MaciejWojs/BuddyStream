export function reconnectDelay(attempt: number) {
  return Math.min(100 * 2 ** (attempt - 1), 10_000);
}

export async function connectWithRetries(
  connect: () => Promise<void>,
  options: {
    attempts: number;
    delay: (attempt: number) => number;
    sleep?: (milliseconds: number) => Promise<void>;
  }
) {
  const sleep = options.sleep ?? wait;
  let last: unknown;
  for (let attempt = 1; attempt <= options.attempts; attempt += 1) {
    try {
      await connect();
      return;
    } catch (error) {
      last = error;
      if (attempt === options.attempts) {
        break;
      }
      await sleep(options.delay(attempt));
    }
  }
  throw last;
}

function wait(milliseconds: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}
