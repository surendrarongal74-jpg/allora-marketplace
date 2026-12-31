# ALLORA Game-Anything runner

This service runs the upstream HKUDS/Game-Anything creation harness in a disposable Docker container for each request. It is deliberately separate from the Next.js Marketplace process.

## Required environment

- `OPENAI_API_KEY`: server-side model key used by the agent loop. It is never passed into the game container.
- `OPENAI_MODEL`: exact model identifier available to the configured API key (required; there is no assumed default).
- `RUNNER_SHARED_TOKEN`: long random server-to-server bearer token. Configure the same value as `GAME_STUDIO_RUNNER_TOKEN` in the Marketplace deployment.
- `DOCKER_SOCKET`: Docker Engine socket path (default `/var/run/docker.sock`).
- `GAME_SANDBOX_IMAGE`: optional prebuilt sandbox image (default `allora-game-anything-sandbox:latest`).
- `PORT`: optional HTTP port (default `8787`).

## Run

Build this service image and deploy it on a dedicated Linux host with Docker Engine. The service needs access to the Docker socket to create per-job sandboxes. Build the offline sandbox image before starting the runner: Do not deploy this container on the same host as sensitive production workloads unless Docker access is isolated. Keep the runner endpoint private; only the Marketplace server should be able to reach it.

```sh
cd services/game-agent-runner
docker build -f sandbox.Dockerfile -t allora-game-anything-sandbox:latest .
docker build -f sandbox.Dockerfile -t allora-game-anything-sandbox:latest .
docker build -t allora-game-agent-runner .
docker run --rm -p 8787:8787 \
  -e OPENAI_API_KEY -e OPENAI_MODEL -e RUNNER_SHARED_TOKEN \
  -v /var/run/docker.sock:/var/run/docker.sock \
  allora-game-agent-runner
```

Configure the Marketplace server with `GAME_STUDIO_RUNNER_URL` and `GAME_STUDIO_RUNNER_TOKEN`. Also configure its ALLORA JWT verification settings. The browser never receives the runner URL token or model key.

## Execution model and limits

- Each request creates a fresh container from the prebuilt Game-Anything sandbox image with no host bind mounts, no network access, dropped Linux capabilities, no-new-privileges, 1.2 GiB memory, one CPU and a 128-process limit.
- The model API key remains in the runner process and is not injected into the game container.
- The disposable workspace is removed after the request; game HTML is returned to the authenticated Marketplace API. The runner allows up to three jobs per publisher per hour and at most two concurrent jobs per runner process.
- The sandbox image preinstalls the official `game-anything` package and its workspace guidance. The agent uses `ga start` and `ga verify` inside an offline disposable container.
- Output is limited to 1.5 MB and previewed in a sandboxed iframe by the Marketplace UI.

The sandbox image is prepared at build time with the official CLI and workspace guidance; generation containers run offline so generated code cannot make outbound requests. This first integration focuses on self-contained browser games; it does not claim that every upstream engine, asset pipeline, online/multiplayer feature or agent-training feature is supported. It produces self-contained browser games. Run the full upstream checks and security review before exposing the service publicly. The Docker socket is a high-privilege host interface; run this on a dedicated runner machine and restrict network access to the service.
