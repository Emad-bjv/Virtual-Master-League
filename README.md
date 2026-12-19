# Virtual Master League

A full-stack football league management platform with role-based dashboards, real-time match updates and an Android client. The project was previously deployed for a private league; it is not currently advertised as a live public service.

## Features

- Team, player and squad management
- League scheduling, standings and match events
- Coach and referee workflows with live notifications
- Transfer market and virtual club economy
- Real-time communication using WebSockets
- Android packaging using Capacitor

## Architecture

React/Vite frontend → Nginx reverse proxy → Django REST Framework and Channels ASGI server → PostgreSQL and Redis. Celery workers and Celery Beat handle background and scheduled tasks.

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS |
| API | Python, Django REST Framework, JWT |
| Data and realtime | PostgreSQL, Redis, Channels, Daphne |
| Background jobs | Celery, Celery Beat |
| Infrastructure | Docker Compose, Nginx |
| Mobile and CI | Capacitor, GitHub Actions |

## Local development

Prerequisites: Docker with Compose, Python and Node.js 22+ for native development.

1. Copy .env.production.example to .env.production. Supply a strong, unique Django secret and database password. Keep this file private.
2. Set local allowed hosts and CORS origins. Configure optional payment, messaging and error-monitoring services only when needed.
3. Validate configuration: `docker compose --env-file .env.production config --quiet`.
4. Start the stack: `docker compose --env-file .env.production up -d --build`.
5. Open http://localhost. Inspect logs: `docker compose --env-file .env.production logs -f backend`.
6. Create an administrator if needed: `docker compose --env-file .env.production exec backend python manage.py createsuperuser`.

Configure HTTPS, trusted hosts, backups and restricted administration before hosting publicly.

## Verification

Run Django's check and test commands in the backend container, and `npm ci` and `npm run build` in the frontend directory. See [TEST_INFRA.md](TEST_INFRA.md) for test design and [PROJECT.md](PROJECT.md) for implementation notes. Test results must be verified in the target environment.

## Android and deployment

The GitHub Actions workflow packages a debug APK using Capacitor. Configure the intended API and WebSocket endpoints for the environment; use HTTPS/WSS in production.

## Data and assets

Do not publish database backups, credentials, private user data or server diagnostics. Football branding and third-party assets may have separate rights; confirm permission before public distribution. No affiliation with a football club or game publisher is implied.
