# Virtual Master League

A football management platform that connects season scheduling, team management, player transfers and league standings. A Django backend serves the web client and supports real-time updates. Capacitor packages the client for Android.

## Inside the fixture engine

The [fixture engine](backend/matches/fixture_engine.py) starts with active teams, shuffles the draw and rotates pairings around a fixed position. For an odd number of teams, one team sits out each round. A second leg reverses home and away assignments.

| Teams | Matches per round | Rounds with return leg | Total matches |
| ---: | ---: | ---: | ---: |
| 5 | 2 | 10 | 20 |
| 8 | 4 | 14 | 56 |
| 16 | 8 | 30 | 240 |

The calendar can reserve days for knockout fixtures. With daily rounds and a cup break every six rounds, a league starting on September 1 plays round six on September 6, leaves September 7 open for the cup and resumes on September 8.

## Code guide

| Component | Responsibility |
| --- | --- |
| [Competitions](backend/matches/) | Fixtures, cup draws, match records and standings |
| [Teams](backend/teams/) | Team and squad management |
| [Transfers](backend/transfers/) | Player movement and transfer workflows |
| [Economy](backend/economy/) | In-game financial operations |
| [Real-time services](backend/realtime/) | Live communication with connected clients |
| [Web client](frontend/) | User interface and mobile packaging |

## Architecture and verification

Django REST Framework provides the API. PostgreSQL stores league state, while Redis and Celery support asynchronous work. The repository includes [integration tests](backend/integration_tests/), [load-test scenarios](backend/load_tests/) and an [Android build workflow](.github/workflows/build-apk.yml).
