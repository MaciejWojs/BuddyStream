# Load tests

They measure the backend against the limits of the thesis: 95th percentile of the API below 500 ms and of the chat below 1000 ms, with 30 streams and 300 viewers. The video goes through Amazon IVS and is not part of them.

| Script             | Tool | What it does                                                                                          |
| ------------------ | ---- | ----------------------------------------------------------------------------------------------------- |
| `prepare.ts`       | Bun  | Creates the accounts, live streams and access tokens straight in the database, and writes `data.json` |
| `viewers.ts`       | k6   | 100, 200 and 300 viewers, 10 per stream. Each holds the chat, writes and reads the API every 10 s     |
| `api.ts`           | k6   | A growing number of requests per second. `KIND` is `read`, `write` or `login`                         |
| `notifications.ts` | Bun  | Holds an SSE connection for every viewer and lets 10 followed streams go live, one every 10 s         |

`notifications.ts` is not a k6 script, because the SSE extension of k6 (`xk6-sse` 0.2.0) cannot read the events. Run it next to `viewers.ts` to load both kinds of connections.

## Environment

`cluster.yaml` starts a separate copy of the backend, with its own database and Valkey, in the namespace `load`. Never point the tests at a database that you want to keep: they add hundreds of accounts. IVS has to stay switched off in the tested backend, because it would end the made-up streams.

```sh
docker build -t buddy-stream-backend:load .
docker save --platform linux/amd64 buddy-stream-backend:load |
  docker exec -i floci-aws-eks-eu-central-1.platforma-local ctr -n k8s.io images import --platform linux/amd64 -
kubectl apply -f load/cluster.yaml
```

The scripts must go through the Service. `kubectl port-forward` picks one pod, so it would hide the second replica. On Docker Desktop the node is reachable only from containers:

```sh
NODE=floci-aws-eks-eu-central-1.platforma-local
alias in-cluster-network='docker run --rm -u $(id -u) -e HOME=/tmp -v "$PWD:/app" -w /app --network infra-local-emulator_default \
  -e BASE_URL=http://$NODE:30300 -e VALKEY_URL=redis://$NODE:30379 \
  -e DATABASE_URL="postgresql://load:load@$NODE:30432/load?sslmode=disable" -e ACCESS_TOKEN_SECRET=only-for-load-tests'
```

## Running

The access tokens last 15 minutes, so run `load:prepare` before every longer test.

```sh
in-cluster-network oven/bun:1.4.5-slim bun run load:prepare
in-cluster-network grafana/k6:2.4.0 run load/viewers.ts
in-cluster-network oven/bun:1.4.5-slim bun run load:notifications
in-cluster-network -e KIND=login -e LEVELS=2,5,10 grafana/k6:2.4.0 run load/api.ts
```

Where the backend has a reachable address, `mise exec -- k6 run -e BASE_URL=… load/viewers.ts` is enough.

`LEVELS`, `RAMP` (30s) and `HOLD` (2m) set the steps. One replica: `kubectl -n load scale deploy/backend --replicas=1`. A failure: delete a pod during `viewers.ts` and read `chat_outage`.

## Results

Every run writes a CSV to `results/`, one row per metric and level, without the time of climbing to the level. The times are in milliseconds.

- `chat_delivery`: from sending a message to its arrival at another viewer of the stream.
- `chat_received` against `chat_sent`: with 10 viewers per stream each message has 9 receivers.
- `chat_outage`: from a lost connection to being back in the chat.
- `chat_refused`: share of joins and messages answered with an error.
- `notification_delivery`: from the start of the stream to its SSE event.

Locally the generator, the database and the backend share one computer. Use those numbers to compare versions, not as the results of the thesis.
