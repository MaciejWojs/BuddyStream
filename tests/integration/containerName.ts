/** Shown by Docker. The number lets a new run start before the containers of a broken one are gone. */
export function containerName(service: string) {
  return `buddystream-integration-${service}-${process.pid}`;
}
