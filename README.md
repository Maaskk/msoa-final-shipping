# Shipping microservice

Shipment creation, tracking and transition. One independently built service in the semester e-commerce architecture.

- [Lab 1–9 implementation and limitations](docs/LABS-1-9.md)
- [REST contract](contracts/shipping.openapi.json)
- [Kubernetes manifests](kubernetes/)
- [Team integration](https://github.com/Maaskk/msoa-final-team)
- [Docker Hub](https://hub.docker.com/r/silent884/msoa-final-shipping)

## Run
Use the team repository to generate identity certificates. For standalone Docker, set DB_PASSWORD and IDENTITY_DIR (the directory containing this service’s keys) then run `docker compose up --build`. Dependencies on other microservices and brokers require the team Compose stack.

Run `npm test` for static validation.
