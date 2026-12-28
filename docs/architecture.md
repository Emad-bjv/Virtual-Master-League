# From draw to standings · از قرعه تا جدول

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

### A five-club season

1. [generate_league_fixtures](../backend/matches/fixture_engine.py) shuffles active clubs. Five clubs plus one empty slot give three pairs per round. Skip the empty pairing and two matches remain.
2. Fix one slot and rotate the others through five positions. Reverse each fixture for the second leg. Ten rounds produce 20 [match records](../backend/matches/models.py). Each club has eight games and two byes.
3. [ScheduleTests](../backend/matches/test_schedule.py) compares the saved home and away IDs with every ordered pair of distinct IDs. Counting games alone would miss a duplicated pairing replacing a missing one. The test covers five and eight teams, not the exact calendar dates.
4. [TeamScheduleView](../frontend/src/components/team/TeamScheduleView.jsx) shows one club’s fixtures. [LeagueStandingsTable](../frontend/src/components/team/LeagueStandingsTable.jsx) orders clubs by points, goal difference, goals scored and name. See the [integration test](../backend/integration_tests/test_full_match_cycle.py) for the effect of a final result.

Run from `backend/` after [setup](../README.md#run-locally).

```sh
python manage.py test matches.test_schedule
```

### آزمون چه چیزی را ثابت می‌کند؟

پنج تیم با یک جای خالی سه جفت می‌سازند. جفت خالی کنار می‌رود و دو بازی باقی می‌ماند. پس از پنج چرخش و معکوس شدن میزبانی، ۲۰ بازی داریم. اگر یک بازی تکراری جای بازی دیگری را بگیرد، تعداد کل درست می‌ماند. تست به همین دلیل تمام جفت‌های مرتب را برای پنج و هشت تیم مقایسه می‌کند. تاریخ دقیق بازی‌ها در این تست بررسی نمی‌شود.

[Structure](structure.md) · [Testing](testing.md)

[English](../README.md) · [فارسی](../README.fa.md)
