# Testing Virtual Master League

Run the following from `backend/` in a fresh virtual environment using local configuration.

```sh
python -m pip install -r requirements.txt
python -m pip check
python manage.py test audit.tests transfers.test_wage_cap teams.test_registration matches.test_schedule economy.test_soft_cap matches.tests.CupEngineTestCase integration_tests.test_full_match_cycle
```

Django creates a test database using SQLite. These tests cover account creation, permission checks, weekly rewards, league pairings, cup progression and the side effects of recording a match. They do not exercise PostgreSQL concurrency, Android devices or an external message broker.

The [end-to-end harness](../e2e_tests/harness/vml_test_harness.py) and [load scenarios](../backend/load_tests/) are separate. Review their endpoints and use disposable data before running them. Never point load scenarios at a live league.

## Static files and player photos

Run `python manage.py collectstatic --noinput` before serving Django assets. The generated `backend/staticfiles/` directory stays out of Git.

From `frontend/`, run `npm run build` followed by `npm run check:players`. Each entry in [player-aliases.json](../frontend/player-aliases.json) maps a historical filename to a source PNG. [The Vite plugin](../frontend/player-assets.js) resolves requests in development and emits the same paths into the build for static hosting and Android. To give an alias its own photo, remove its mapping and add the new file under `public/players/`. Keep server uploads and seed inputs separate from these web assets.

## Roster maintenance

Use `python manage.py import_fc26_players --file path/to/roster.md` with a local Markdown table. Each row supplies the player name, age, overall, potential, position, club, contract, value and wage. Run imports against a disposable database first. The optional `--clear` flag deletes existing records.

Running `python scripts/rosters/update_player_stats_safe.py` previews changes using the bundled statistics. Supply `--source DIRECTORY` to use different statistics and `--apply` only when ready to write. Set `VML_LOGO_DIR` before using the logo optimizer with external source artwork.

## League and market regression checks

Run `python manage.py test` from `backend/` and `node --test tests/cache.test.mjs` from `frontend/` after installing dependencies. The parallel receipt test uses separate connections and requires PostgreSQL or a file-backed SQLite test database. Django's default in-memory SQLite test runner skips that one case.

Run `python manage.py migrate` before serving the new version. Migration 0007 checks existing market prices before adding the positive-price constraint. If the check fails, review listings with prices at or below zero and correct their prices before retrying. Migration 0008 synchronizes transfer log choices.
