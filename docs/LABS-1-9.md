# Semester implementation: shipping

## Lab 1 – architecture context
Shipment creation, tracking and transition. The service owns its data and communicates through documented interfaces, not direct cross-service database queries. The precise Lab 1 handout was not available; see the team architecture analysis for the original design context.

## Labs 2–3 – independent service and API
The active implementation is `index.mjs`, with runtime and security modules alongside it. The API contract is in `contracts/`; the REST paths remain available through the gateway.

## Lab 4 – communication
REST over mutually authenticated TLS remains available. Orders orchestrates the stock reservation and payment lifecycle; the Inventory stock check additionally supports gRPC when enabled. Database changes for business services are written to a PostgreSQL outbox and published to Kafka; Analytics consumes the event stream. Authentication data is intentionally excluded from Kafka. Orders can publish shipment preparation commands to a durable RabbitMQ queue, and Shipping acknowledges idempotent preparation and returns a correlated reply. Without the broker configuration, the original mTLS REST path remains available.

## Lab 5 – discovery
`discovery.mjs` registers a short-lived lease every five seconds when the registry is configured. The team registry returns live instances; clients use the registry with DNS fallback and verify the TLS service name. Kubernetes uses its native Service DNS for discovery.

## Lab 6 – containers
The root Dockerfile builds only this service. It uses Node 24, a non-root account and one separate database. `compose.yaml` runs this service and PostgreSQL independently using identity files provisioned by the team. The complete broker, gateway and service integration is in the team repository.

## Lab 7 – orchestration
`kubernetes/deployment.yaml` defines three replicas with 200m CPU and 80Mi memory requests, limits 500m/256Mi, rolling update and TCP readiness/liveness checks. The ClusterIP service supplies a stable endpoint. These are classroom starting estimates, not measured capacity. Apply the database and secret prerequisites first; then apply deployment/service. The NGINX script obtains three live Pod IPs and weights them 1:2:3; regenerate after Pod replacement. Kubernetes reconciles the desired three replicas after deletion. Rolling updates use limited extra capacity; blue/green uses two full versions with rapid switchback; canary progressively exposes a subset of traffic. Rolling is the baseline resource-efficient choice; canary is preferable for high-risk changes.

## Lab 8 – data and distributed transactions
shipment status and order association; public tracking can lag. PostgreSQL is selected in the integrated runtime for ACID and independent ownership. Single-leader replication with synchronous replication for critical writes is a production design option; the supplied demo runs one primary, not a replication cluster. Do not allow contradictory state transitions; tracking projections may be eventual. Under a network partition critical writes favor consistency, while read projections may be eventually consistent. PostgreSQL has no automatic cross-service transaction; Orders coordinates compensations. SQLite migration is supported for the final document layout with MIGRATE_SQLITE; other historical schemas need an explicit mapping, not blind copying. Data is persisted using a PostgreSQL volume. The demo stores JSON documents plus outbox in PostgreSQL and does not claim a normalized schema or MongoDB migration.

## Lab 9 – security and resilience
HPA targets 70% CPU, minimum 1 and maximum 6. Regular CPU utilization: 40/200 = 20%, desired ceil(3*20/70)=1. Flash-sale utilization: 180/200=90%, desired ceil(3*90/70)=4. JWT permissions and mTLS are enforced by the shared security module; consult team verification for OAuth and cross-service tests. Do not use local classroom keys in production. No fresh cluster measurements are claimed by this document.

## Validation
`npm test` checks the current source and contract structure. The team runs `node tools/verify-compose.mjs` for genuine HTTP, authorization, and checkout integration. Kubernetes validation requires a live cluster with Metrics Server. 
