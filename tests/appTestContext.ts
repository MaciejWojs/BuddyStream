import { createAppTest } from './createAppTest';

type AppTest = ReturnType<typeof createAppTest>;

let current: AppTest | undefined;

export function appTest() {
  if (!current) {
    throw new Error('Test graph is missing');
  }
  return current;
}

export function beginAppTest() {
  current = createAppTest();
}

export function endAppTest() {
  current?.media.close();
  current = undefined;
}
