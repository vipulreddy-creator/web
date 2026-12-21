> Historical project note: this document may describe an earlier version. For current setup, see [README](../../README.md).

# Wren Electric website
The homepage uses wren.css, wren.js and the supplied studio views and films in assets/.
Run python build.py to package the static site in dist/. Hosted forms validate in demo mode.
The Python application serves the website and lead APIs together when run with `gunicorn server:application --bind 0.0.0.0:$PORT` and a persistent SQLite disk. The static `build.py` output deliberately disables submissions and omits the private portals.
New public pages: `products.html`, `team.html`, `careers.html`, and `newsletter-preferences.html`. Private portals: `/admin` (full lead management) and `/founders` (separate read-only credentials, configured with `FOUNDER_USERNAME` and `FOUNDER_PASSWORD_HASH`).
See `DEPLOYMENT_NEXT_STEPS.md` before enabling live forms.
Legacy CAD frames remain in source for reference and are excluded from the public build.
