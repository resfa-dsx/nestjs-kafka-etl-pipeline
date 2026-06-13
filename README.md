# NestJS Kafka ETL Pipeline

A production-style ETL pipeline built as a NestJS monorepo with pnpm, Kafka, PostgreSQL, Prisma and official NestJS Kafka microservices.

The project is designed as a GitHub portfolio repository: it demonstrates clean module boundaries, shared contracts, idempotent consumers, dead-letter queues and an explicit at-least-once processing model.

## Architecture

```mermaid
flowchart LR
  Client[HTTP client] --> API[Ingestion API]
  API --> Raw[raw.activity-events.v1]
  Raw --> Normalizer[Normalizer Worker]
  Normalizer --> Normalized[normalized.activity-events.v1]
  Normalized --> Transformer[Transformer Worker]
  Transformer --> Enriched[enriched.activity-events.v1]
  Enriched --> Loader[Loader Worker]
  Loader --> Postgres[(PostgreSQL)]
  Normalizer --> DLQ[dead-letter.activity-events.v1]
  Transformer --> DLQ
  Loader --> DLQ
```

## Repository Layout

- `apps/api`: NestJS HTTP application exposing `POST /activity-events`.
- `apps/normalizer-worker`: NestJS Kafka microservice consuming raw events.
- `apps/transformer-worker`: NestJS Kafka microservice enriching normalized events.
- `apps/loader-worker`: NestJS Kafka microservice writing enriched events to PostgreSQL.
- `libs/contracts`: Zod schemas and TypeScript event contracts.
- `libs/kafka`: Kafka topics, NestJS Kafka client module, microservice options and offset commit helper.
- `libs/database`: Prisma schema, Prisma service and idempotency service.
- `libs/config`: shared environment validation.
- `libs/logger`: structured JSON logger.

## Kafka Topics

Topic names are centralized in `libs/kafka/src/kafka.constants.ts`.

- `raw.activity-events.v1`
- `normalized.activity-events.v1`
- `enriched.activity-events.v1`
- `dead-letter.activity-events.v1`

## Event Contract

The template intentionally keeps the domain generic, but `eventType` is strict to make contract validation explicit. Supported values are:

- `page.view`
- `user.signup`
- `button.click`

## Local Setup

```bash
pnpm install
cp .env.example .env
docker compose up -d
pnpm db:migrate
```

The local broker is Redpanda, exposed on `localhost:9092` and used through the Kafka protocol by NestJS.
PostgreSQL is exposed on `localhost:5433` to avoid conflicts with a local PostgreSQL server on the default port.
Kafka UI is available at `http://localhost:8080`.

## Running The Apps

Use one terminal per process:

```bash
pnpm dev:api
pnpm dev:normalizer
pnpm dev:transformer
pnpm dev:loader
```

Production-style start commands are also available:

```bash
pnpm start:api
pnpm start:normalizer
pnpm start:transformer
pnpm start:loader
```

## Example Request

```bash
curl -X POST http://localhost:3000/activity-events \
  -H 'Content-Type: application/json' \
  -H 'x-correlation-id: 53f94f5d-7fe9-4f72-bcb8-9d8e10ad47dd' \
  -d '{
    "userId": "user-123",
    "eventType": "page.view",
    "source": "web",
    "payload": { "path": "/pricing" },
    "metadata": { "userAgent": "curl" }
  }'
```

The API validates the body, generates missing identifiers, publishes to `raw.activity-events.v1`, and returns:

```json
{
  "eventId": "generated-uuid",
  "correlationId": "53f94f5d-7fe9-4f72-bcb8-9d8e10ad47dd",
  "status": "accepted"
}
```

## Verify The Pipeline

Follow these steps to verify the full pipeline end to end.

1. Start the local infrastructure:

```bash
docker compose up -d
```

2. Run database migrations:

```bash
pnpm db:migrate
```

3. Start the API:

```bash
pnpm dev:api
```

4. Start the normalizer worker in another terminal:

```bash
pnpm dev:normalizer
```

5. Start the transformer worker in another terminal:

```bash
pnpm dev:transformer
```

6. Start the loader worker in another terminal:

```bash
pnpm dev:loader
```

7. Send a valid activity event:

```bash
curl -X POST http://localhost:3000/activity-events \
  -H 'Content-Type: application/json' \
  -H 'x-correlation-id: 53f94f5d-7fe9-4f72-bcb8-9d8e10ad47dd' \
  -d '{
    "userId": "user-123",
    "eventType": "page.view",
    "source": "web",
    "payload": { "path": "/pricing" },
    "metadata": { "userAgent": "curl" }
  }'
```

8. Open Kafka UI at `http://localhost:8080` and check that the event flows through:

- `raw.activity-events.v1`
- `normalized.activity-events.v1`
- `enriched.activity-events.v1`

9. Open Prisma Studio or query PostgreSQL to verify that the event was inserted into `activity_events`:

```bash
pnpm db:studio
```

```bash
docker compose exec postgres psql -U postgres -d etl \
  -c 'select event_id, correlation_id, user_id, event_type, event_category, source from activity_events order by created_at desc limit 5;'
```

10. Send an invalid event and verify that it appears in `dead-letter.activity-events.v1`:

```bash
curl -X POST http://localhost:3000/activity-events \
  -H 'Content-Type: application/json' \
  -d '{
    "userId": "user-123",
    "eventType": "order.created",
    "source": "web"
  }'
```

This request is rejected by the API because `eventType` is not part of the supported contract. To verify worker-level DLQ behavior directly, produce an invalid raw Kafka message:

```bash
printf '{"eventId":"not-a-uuid"}\n' | docker compose exec -T redpanda \
  rpk topic produce raw.activity-events.v1 --brokers localhost:9092
```

Then consume one DLQ message:

```bash
docker compose exec -T redpanda \
  rpk topic consume dead-letter.activity-events.v1 --brokers localhost:9092 -n 1
```

## Processing Guarantees

This project claims at-least-once processing with idempotent consumers. It does not claim exactly-once processing.

Each worker validates the incoming Kafka payload, checks `processed_kafka_messages` for `(consumerName, eventId)`, processes the event if it has not been handled by that consumer, records the processed message, and only then commits the Kafka offset.

The loader uses Prisma `upsert` on `activity_events.eventId`, so repeated delivery of the same enriched event is retry-safe.

## Offset Commit Strategy

Workers are created with `NestFactory.createMicroservice` and `Transport.KAFKA`. Kafka auto-commit is disabled in the shared microservice options.

Each controller receives `KafkaContext`, delegates processing to its service, then calls the shared `commitKafkaOffset` helper. The committed offset is `message.offset + 1`, so the next poll starts after the successfully handled message.

If processing fails and the event cannot be sent to the DLQ, the offset is not committed and Kafka can redeliver the message.

## Dead-Letter Queue

Invalid or failed events are published to `dead-letter.activity-events.v1` using the shared NestJS Kafka producer service. DLQ payloads include:

- `eventId` when available
- `correlationId` when available
- `originalTopic`
- `consumerName`
- `reason`
- `failedAt`
- `originalPayload`

No invalid event is silently ignored.

## Database

Prisma models:

- `activity_events`: final loaded activity events.
- `processed_kafka_messages`: idempotency ledger with a unique constraint on `(consumerName, eventId)`.

Useful commands:

```bash
pnpm db:migrate
pnpm db:studio
pnpm db:generate
```

## Quality Checks

```bash
pnpm format
pnpm lint
pnpm typecheck
pnpm test
```

## Production Considerations

- Create topics explicitly with partitions and retention policies instead of relying on auto-creation.
- Add schema registry or contract compatibility checks for event evolution.
- Add retry policies with backoff and alerting around DLQ volume.
- Use secrets management for database and Kafka credentials.
- Add OpenTelemetry traces keyed by `correlationId`.
- Add integration tests with Testcontainers or a dedicated CI Kafka/PostgreSQL environment.

## Possible Improvements

- Add a replay command for DLQ events.
- Add a read API for loaded activity events.
- Add consumer lag dashboards.
- Add transactional outbox patterns for stronger producer consistency.
