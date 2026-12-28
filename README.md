# Virtual Master League

**English** · [فارسی](README.fa.md)　 |　 [Gallery](docs/gallery.md) · [Architecture & code](docs/architecture.md) · [Setup](#run-locally) · [Tests](#verify-the-implementation)

Manage football clubs, build home-and-away schedules and follow match results through a React dashboard and Android client.

![Django](https://img.shields.io/badge/Django-11563D?style=flat&logo=django&logoColor=white) ![React](https://img.shields.io/badge/React-17526A?style=flat&logo=react&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-335E84?style=flat&logo=postgresql&logoColor=white) ![Redis](https://img.shields.io/badge/Redis-AD302A?style=flat&logo=redis&logoColor=white) ![Celery](https://img.shields.io/badge/Celery-417327?style=flat&logo=celery&logoColor=white) ![Capacitor](https://img.shields.io/badge/Capacitor-226CAA?style=flat&logo=capacitor&logoColor=white)

**Tour** · Full application running locally with a sample SQLite database.

## Matchday walkthrough

### 01 · The next fixture

![The next fixture](docs/images/home.png)

Arsenal has beaten Barcelona 2–1. Bayern Munich is next. The coach can see the opponent, the lineup deadline and the fitness of an 18-player squad in one place.

### 02 · Review the opening match

![Review the opening match](docs/images/previous.png)

The match report records a home win. Compare the score with the next two screens to follow what happens after the administrator marks a match finished. Detailed player events were not seeded.

<details>
<summary>From the final whistle to the ledger</summary>

[AdminMatchUpdateView](backend/matches/views.py) persists the result. For league fixtures, [update_standings_and_rewards](backend/matches/signals.py) checks the match state and the `standings_processed` flag. A later save must not award the same win again. The [integration test](backend/integration_tests/test_full_match_cycle.py) follows a 2–1 result through standings and budget.

</details>

### 03 · Reconcile the standings

![Reconcile the standings](docs/images/table.png)

One win gives Arsenal **3 points**. Two goals scored and one conceded yield a **+1** goal difference. Every opening match in this fixture set ended 2–1, so multiple teams share those numbers.

<details>
<summary>What does the schedule test prove?</summary>

In a 16-club league, each club plays 15 home and 15 away games. Counting 240 games cannot detect one missing fixture replaced by a duplicate. [ScheduleTests](backend/matches/test_schedule.py) compares ordered pairs against permutations for five and eight clubs. The demo comes from a separate 16-club run.

</details>

### 04 · Follow the money

![Follow the money](docs/images/profile.png)

The club started with 1,000 budget units. The ledger records a 14,000 home-win reward and 10 gems separately. The profile now shows **15,000**. These amounts describe this club and its configuration.

### 05 · Prepare for Bayern

![Prepare for Bayern](docs/images/team.png)

Week two is an away fixture. The coach opens a draft for this particular game. The selected formation is 4-3-3. The draft can still change before submission.

### 06 · Inspect the starting eleven

![Inspect the starting eleven](docs/images/pitch.png)

The pitch places each player in a tactical slot. This view shows the same draft as the previous screen, scrolled to the field. It does not imply that a referee has accepted the lineup.

<details>
<summary>How a match update reaches a viewer</summary>

[The publisher](backend/realtime/events.py) sends a message to a group keyed by match ID. [MatchLiveConsumer](backend/realtime/consumers.py) joins that group on connection and forwards the JSON payload. The example below was received for week two after the status changed to LIVE. It is a single observed event, not a latency measurement.

</details>

### 07 · Explore the transfer market

![Explore the transfer market](docs/images/market.png)

The scouting view groups players by club. The coach can inspect another roster before negotiating a move. The season above uses the original squads throughout.

## Architecture & technology

```mermaid
flowchart LR
  T[Teams] --> F[Fixture engine]
  F --> M[(Matches)]
  M --> S[Result handler]
  S --> L[Standings]
  S --> B[Budget and rewards]
  M --> E[Channels via Redis]
  E --> W[WebSocket viewer]
  L --> A[Django REST]
  B --> A
  A --> R[React and Capacitor]
```

| Layer | Responsibility | Source |
|---|---|---|
| **React · Vite** | Squads, fixtures and standings | [`frontend/src/components/`](frontend/src/components/) |
| **Django REST** | Fixture and result endpoints | [`backend/matches/views.py`](backend/matches/views.py) |
| **Django ORM** | Persist matches and league standings | [`backend/matches/models.py`](backend/matches/models.py) |
| **Redis · Channels** | Distribute events by match ID | [`backend/realtime/consumers.py`](backend/realtime/consumers.py) |
| **Capacitor** | Package the web client for Android | [`.github/workflows/build-apk.yml`](.github/workflows/build-apk.yml) |

<details>
<summary>Data model · selected relationships</summary>

```mermaid
erDiagram
  TEAM ||--o{ MATCH : hosts
  TEAM ||--o{ MATCH : visits
  TOURNAMENT ||--o{ MATCH : schedules
  TOURNAMENT ||--o{ LEAGUESTANDING : ranks
  TEAM ||--o{ TRANSACTION : receives
```

</details>

<details>
<summary>API routes and captured data</summary>

```text
GET /api/teams/1/schedule/
GET /api/matches/standings/
WS  /ws/match/{match_id}/
```

The JSON below is the WebSocket event received after kickoff, separate from the two HTTP reads.

```json
{
  "type": "status_update",
  "half_status": "1ST_HALF",
  "status": "LIVE",
  "home_score": 0,
  "away_score": 0,
  "home_penalties": null,
  "away_penalties": null,
  "advance_result": null
}
```

</details>

<details>
<summary>Repository map</summary>

```text
backend/
  teams/        Clubs and players
  matches/      Fixtures and results
  realtime/     Socket routing and events
  economy/      Transactions
frontend/src/   Web client
docs/           Guides and gallery
```

</details>

<details>
<summary>Python · ordered pair assertion</summary>


```python
count = generate_league_fixtures(league, teams, timezone.now())
self.assertEqual(count, size * (size - 1))
pairs = Match.objects.filter(tournament=league).values_list('home_team_id', 'away_team_id')
self.assertCountEqual(pairs, permutations([team.pk for team in teams], 2))
```

</details>

## How the fixture engine handles an odd team count

The demo has 16 clubs. With five teams, each round has two matches and one team on a bye. A double round robin needs ten rounds, with every team playing four games at home and four away.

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

## Run locally

Use a fresh checkout, a virtual environment and Node.js 22. These examples use a POSIX shell. On Windows use `.venv\Scripts\Activate.ps1` in PowerShell.

```sh
cd backend
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

In [backend/.env](backend/.env.example), set `DJANGO_SECRET_KEY` to the generated value and `DEBUG=True` for local development. Keep secrets private. Set both local origins on port 3000 in `CORS_ALLOWED_ORIGINS`. Before migrating, check [database selection](backend/config/settings.py). Use a dedicated PostgreSQL database via `DATABASE_URL`. Without a URL, the app probes PostgreSQL and can fall back to SQLite. Start a local Redis instance for live updates and set `REDIS_URL` if it differs from `redis://127.0.0.1:6379/0`.

```sh
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

In another terminal, run `npm ci` and `npm run dev` from [frontend/](frontend/README.md). Open [localhost:3000](http://localhost:3000). Sign in as the administrator to register clubs.

## Create accounts

Enter a password for a new coach or leave it blank to link an existing, unassigned coach. The server checks account permissions even in debug mode.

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
