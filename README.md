# Virtual Master League

I built Virtual Master League to run football competitions from the first draw to the final standings. Managers can organize squads, negotiate transfers and follow matches through a web client that also runs on Android via Capacitor.

**Stack** · Python, Django REST Framework, React, PostgreSQL, Redis, Celery and Django Channels

## How the fixture engine handles an odd team count

With five teams, each round has two matches and one team on a bye. A double round robin needs ten rounds, with every team playing four games at home and four away.

The [fixture engine](backend/matches/fixture_engine.py) shuffles active teams and adds an empty slot for an odd team count. It keeps one position fixed and rotates the others. A pairing with the empty slot gives that team a bye. The return leg swaps home and away.

| Active teams | Matches per round | Rounds with return leg | Total matches |
| ---: | ---: | ---: | ---: |
| 5 | 2 | 10 | 20 |
| 8 | 4 | 14 | 56 |
| 16 | 8 | 30 | 240 |

The calendar also reserves time for [cup fixtures](backend/matches/cup_engine.py). With daily rounds and a cup break every six rounds, a league starting on September 1 plays round six on September 6, leaves September 7 open for the cup and resumes on September 8.

See the [repository layout](docs/structure.md) for data sources and maintenance tools.

## Follow a season through the code

| Workflow | Where to look |
| --- | --- |
| Register teams and manage squads | [Teams](backend/teams/) and [player transfers](backend/transfers/) |
| Schedule matches and record results | [Fixture generation](backend/matches/fixture_engine.py) and [competition models](backend/matches/models.py) |
| Follow a live match | [WebSocket consumers](backend/realtime/consumers.py) and [match controls](backend/matches/views.py) |
| Review the table | [League standings in React](frontend/src/components/team/LeagueStandingsTable.jsx) |
| Track club finances | [Economy services](backend/economy/services.py) |

## What happens if a manager leaves a pack open?

The [pack service](backend/gacha/services.py) checks for an unfinished choice before charging the team. Returning to the same pack restores the original three cards. A manager must finish that choice before opening a different pack. There is no automatic refund or new draw after five minutes.

## Project guides

- [Web and Android setup](frontend/README.md) and [test instructions](docs/testing.md)
- [Dual-currency economy](docs/economy.md), [club facilities](docs/facilities.md) and [transfers](docs/transfers.md) — design notes in Persian
- [Double-elimination proposal](docs/double-elimination.md) and [legend positions](docs/legend-positions.md) — reference material in Persian
- [Sign-in screen](docs/images/login.png)

## Create accounts

From `backend/`, run `python manage.py createsuperuser` after migrations. Sign in with that account to register a club. Enter a password for a new coach or leave it blank to link an existing, unassigned coach. The server checks account permissions even in debug mode.

The optional roster setup creates coaches with password login disabled. Use `python manage.py changepassword USERNAME` to set an individual password before first sign-in. Existing passwords are preserved. Accounts that previously relied on a default password or legacy plaintext storage need a password reset.

## Verify the implementation

From `backend/`, use an isolated Python environment with [backend dependencies](backend/requirements.txt) installed. Use [the example configuration](backend/.env.example) with local development values. The [Django test configuration](backend/config/settings.py) selects SQLite for the test command. Live messaging uses Redis.

```sh
python manage.py test teams.test_registration matches.test_schedule economy.test_soft_cap
python manage.py test matches.tests.CupEngineTestCase
python manage.py test integration_tests.test_full_match_cycle
```

The [cup tests](backend/matches/tests.py) cover bracket generation and progression after penalties. The [match integration test](backend/integration_tests/test_full_match_cycle.py) checks that the final score updates the table and the club budget. [Load scenarios](backend/load_tests/) are available separately.

## Web and Android

From [frontend/](frontend/package.json), run `npm ci` and `npm run dev` to start Vite with a configured backend. Run `npm run build` to check the production bundle. The [Android workflow](.github/workflows/build-apk.yml) shows how the web client is packaged for mobile.
