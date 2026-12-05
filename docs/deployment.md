# Deployment

The app keeps all of its state on one disk: the SQLite database (`data/itg.sqlite`) and
uploaded images (`data/uploads/`). That means it must run somewhere the filesystem
persists — a container host with a volume, or a VPS. Serverless platforms such as Vercel
give each instance its own throwaway `/tmp`-style filesystem, so writes made in the admin
or supplier console (tours, routes, bookings, uploads) are lost and never reach the public
pages. Do not deploy this app to Vercel without moving the data layer to a hosted database.

## What the image does

- `next.config.ts` builds in `output: "standalone"` mode, so the runtime image contains
  only the compiled server and the modules it needs (`node:sqlite` is built into Node).
- `DATABASE_PATH=/data/itg.sqlite` points both the database and uploads at the mounted
  volume (`/data/uploads`).
- On first boot the app creates the directory, migrates and seeds the database itself.
  Later boots reuse the existing file, so data survives restarts and redeploys.

## Environment variables

| Variable | Purpose |
|---|---|
| `DATABASE_PATH` | SQLite file path. Set by the image to `/data/itg.sqlite`; keep it on the volume. |
| `AUTH_SECRET` | Session-cookie signing key. Set a long random value; without it a random key is created and stored in the database (persisted, but rotating instances would log everyone out). |
| `PAYMENT_WEBHOOK_SECRET` | Webhook HMAC secret. Must stay stable across restarts. |
| `NEXT_PUBLIC_SITE_URL` | Public origin, e.g. `https://tours.example.com`. Required: same-origin checks and canonical links compare against it. |
| `SMTP_*` | Outbound email; optional, mail is queued without it. |
| `BLOB_READ_WRITE_TOKEN` | Optional. If set, uploads go to Vercel Blob instead of the disk. Leave it unset to keep everything on the volume. |

`NEXT_PUBLIC_*` values are inlined at build time, so pass `NEXT_PUBLIC_SITE_URL` as a
build argument when building the image for a real hostname, or keep it as a runtime
variable and set the same origin in the app's settings. Simplest: build the image on the
host where the variable is already configured.

## Fly.io

```bash
fly launch --no-deploy --name <app-name> --region sin
fly volumes create itg_data --size 1 --region sin
```

Add to the generated `fly.toml`:

```toml
[env]
  DATABASE_PATH = "/data/itg.sqlite"
  PORT = "3000"

[mounts]
  source = "itg_data"
  destination = "/data"

[http_service]
  internal_port = 3000
  force_https = true
  auto_stop_machines = "stop"
  min_machines_running = 1
```

`min_machines_running = 1` keeps a single machine attached to the volume (a volume can
only be mounted by one machine at a time, which is also why SQLite fits this setup).

```bash
fly secrets set AUTH_SECRET="$(openssl rand -hex 32)" NEXT_PUBLIC_SITE_URL="https://<app-name>.fly.dev"
fly deploy
fly open
```

## Railway

1. New project → Deploy from the GitHub repo; Railway detects the `Dockerfile`.
2. Add a volume to the service and mount it at `/data`.
3. Set the variables above (`DATABASE_PATH=/data/itg.sqlite` is already in the image).
4. Keep the service at **one replica** — the volume and SQLite are single-writer.

## Render

Create a Web Service from the repo with runtime **Docker**, add a disk mounted at `/data`
(1 GB is plenty), set the variables above, and keep the instance count at 1.

## VPS / docker compose

```bash
docker build -t indonesiatourguide .
docker run -d --name itg -p 3000:3000 \
  -v /srv/itg/data:/data \
  -e AUTH_SECRET="$(openssl rand -hex 32)" \
  -e NEXT_PUBLIC_SITE_URL="https://tours.example.com" \
  indonesiatourguide
```

Put a reverse proxy (Caddy, nginx) in front for TLS. Back up the volume by copying
`/data` — that single directory is the entire state of the site.

## Checks after deploying

```bash
curl -fsS https://<host>/api/health
```

Then log in at `/admin` (seeded: `admin@indonesiatourguide.com` / `admin1234` — change it),
edit a tour, restart the service, and confirm the edit is still there. Before going live,
change the seeded demo passwords and content.
