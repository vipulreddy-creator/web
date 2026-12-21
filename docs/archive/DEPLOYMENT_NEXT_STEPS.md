> Historical project note: this document may describe an earlier version. For current setup, see [README](../../README.md).

# Wren website: enabling real requests

The public pages and forms are implemented in this repository. The current
static build writes `window.wrenForms = {}` and shows demo mode: it cannot save
requests. Do not claim a submission succeeded until the WSGI app has been
deployed and the page displays a server-generated reference.

## Live endpoints and private portals

- `/api/waitlist`: existing vehicle pre-booking / waitlist.
- `/api/enquiries`: existing contact and product enquiries.
- `/api/intake`: newsletter opt-in, battery / shock absorber booking interest,
  and career interest. `/api/intake/unsubscribe` accepts the email and receipt
  reference to stop newsletter updates.
- `/admin`: full lead dashboard, including the three new intake lists.
- `/founders`: a separate read-only founder account and view of vehicle,
  subscription, product-interest and career records.

The public product booking is an expression of interest. No orders, checkout,
money or guaranteed delivery slots are implemented. Team profiles have
  placeholder descriptions for founders and leads until Wren supplies names,
  roles and approved photos.

## Production checklist

1. Confirm that this repository is the source of the live Render service.
2. Approve a real privacy contact, retention period, and the privacy copy. The
   current privacy page explicitly says it is a draft. Do this before collecting
   real names, phone numbers and career submissions.
3. Choose persistent storage. This code currently uses SQLite and requires a
   persistent writable disk at one fixed `DATABASE_PATH`. Render's Free web
   service filesystem is ephemeral and cannot attach a persistent disk. Running
   the app there would lose leads when it sleeps, restarts or redeploys. A
   free external Postgres database requires a separate backend migration.
4. On a host with a persistent disk, set the build command to
   `pip install -r requirements.txt`, start command to
   `gunicorn server:application --bind 0.0.0.0:$PORT`, and set
   `DATABASE_PATH` to a `.sqlite3` file on the persistent volume. Keep one
   application instance. Do not expose the disk or database file publicly.
5. Set `APP_ENV=production`, `RATE_LIMIT_SECRET`, `ADMIN_USERNAME`,
   `ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET`, and optionally
   `FOUNDER_USERNAME`, `FOUNDER_PASSWORD_HASH`. Generate separate password
   hashes with `python3 admin_password.py`, and random secrets of at least 32
   characters. Do not put credentials in Git. Configure HTTPS and a trusted
   reverse proxy so the WSGI scheme reflects TLS requests.
   On Render, also set `FORWARDED_ALLOW_IPS=*` (so gunicorn trusts Render's
   proxy for HTTPS; without it admin login is refused as "not HTTPS") and
   `TRUSTED_PROXY_COUNT=1` (so rate limits apply per visitor instead of to
   everyone behind Render's proxy at once). Only use these behind a proxy
   that clients cannot bypass, as on Render.
6. Keep `EMAIL_ENABLED=false` until a verified sender and supported delivery
   provider are configured. New intake requests are stored without automatic
   email notifications; people see a receipt reference on the page.
7. Verify one fictional submission of each type and confirm it appears in
   the relevant private portal. Back up the database with
   `database_maintenance.py`; use the instructions in `PHASE6A_BACKEND.md`.

Do not deploy `build.py` as the production app if submissions must work. The
static output intentionally remains a safe demo and does not include private
portal pages. 
