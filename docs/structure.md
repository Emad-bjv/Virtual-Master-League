# Repository layout

| Directory | Contents |
| --- | --- |
| `backend/` | Django apps, migrations, fixtures and served media |
| `frontend/` | React web client, Android project and public assets |
| `data/clubs/`, `data/legends/`, `data/logos/` | Original artwork used by import and seed scripts |
| `data/rosters/` | Roster tables for the team import and update scripts |
| `data/statistics/` | Source statistics, also bundled under `backend/data/` for Docker |
| `backend/scripts/analysis/` | Database checks, roster comparisons and reports |
| `backend/scripts/rosters/` | Player imports, attributes and squad maintenance |
| `backend/scripts/recovery/` | Roster and transfer recovery |
| `backend/scripts/seed/` | Demo setup, coaches and player packs |
| `backend/scripts/admin/` | User administration, season pass simulation and logo processing |
| `frontend/scripts/` | Browser diagnostics |
| `scripts/` | Server setup |
| `docs/design/` | Visual design guidelines |
| `e2e_tests/` | End-to-end scenarios |

Run Django utilities from `backend/` with the project environment activated.
For a read-only summary use `python scripts/analysis/check_db.py`.
The roster preview command is documented in [Testing](testing.md).
