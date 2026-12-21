# Wren Electric website

This repository contains the Wren Electric website, its Python WSGI application, lead-management APIs, and private administration pages. Read [PROJECT_RULES.md](PROJECT_RULES.md) before changing the project.

## Where to find things

| Location | Purpose |
| --- | --- |
| `*.html` | Public pages and the admin interface. |
| `*.css`, `*.js` | Page styles, browser code, and bundled animation libraries. |
| `assets/` | Website imagery, video, and vehicle animation assets. |
| `Product_disassembly_animation_c250bee6-ezgif-split/` | Legacy animation frames referenced by `script.js`. |
| `server.py` | WSGI entry point, static file serving, and API routes. |
| `db_postgres.py`, `schema.sql`, `pg_schema.sql` | Database adapter and schemas. |
| `email_service.py` | Email rendering and delivery. |
| `admin_password*.py`, `database_maintenance.py` | Account and database utilities. |
| `build.py` | Static demo build, written to `dist/`. |
| `tests/` | Python and JavaScript tests. |
| [docs/](docs/README.md) | Documentation and historical project notes. |

The public files remain at the repository root because page URLs, the server, and the static build refer to those paths. `server:application` remains the deployment entry point.

## Run locally

From the repository root, install Python dependencies and start the development server:

```bash
python3 -m pip install -r requirements.txt
python3 server.py
```

Open `http://127.0.0.1:8000/`. Optional settings are documented in `.env.example`; copy it to `.env` and adjust settings when needed. Local development defaults to SQLite; keep the generated database and credentials out of Git.

## Render commands

For the Python web service, use:

```text
Build: pip install -r requirements.txt
Start: gunicorn server:application --bind 0.0.0.0:$PORT
```

Set the required production environment variables for the current code, including `APP_ENV=production`, `DATABASE_URL`, `RATE_LIMIT_SECRET`, and the administrator credentials and session secret. Review `validate_startup_configuration()` in `server.py` and `.env.example` before deploying. The production application requires PostgreSQL; the historical deployment notes may refer to an earlier SQLite-only version.

`python3 build.py` instead produces a static demo in `dist/`. That build disables form submissions and does not include the private portals; it is not a replacement for the Python service when leads must be saved.

## Tests

```bash
python3 -m unittest discover -s tests -v
node --test tests/*.test.js
```

Run tests from the repository root. Some tests need the full repository, including image frames and the files they import.
