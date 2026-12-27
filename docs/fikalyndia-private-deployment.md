# FIKALYNDIA — private deployment gate

Use a distinct PostgreSQL 17 database with pgvector available. Never migrate an unrelated database.
Keep the application bound to loopback and publish only over an authenticated private HTTPS network.
Do not use a public tunnel or embed passwords in Git, Pages, logs, or build artifacts.

Required runtime configuration: DATABASE_URL with TLS, distinct strong JWT_SECRET and AUTH_SECRET,
APP_URL and APP_ALLOWED_ORIGINS restricted to the private HTTPS origin, SELF_SERVICE_ONBOARDING_ENABLED=false,
DEMO_MODE=false, OM_FORCE_LOCALE=it, TENANT_DATA_ENCRYPTION=yes,
a strong TENANT_DATA_ENCRYPTION_FALLBACK_KEY and distinct LOOKUP_HASH_PEPPER.
Leave automatic login credentials unset. A single-instance deployment may use the SQLite cache
and a durable local queue directory. Preserve data encryption keys and backup the database.

For a new empty isolated database only, use the native bootstrap:
`yarn mercato init --no-examples --no-demo-users --org=FIKALYNDIA --skip-password-policy=false`.
Supply OM_INIT_SUPERADMIN_EMAIL and OM_INIT_SUPERADMIN_PASSWORD securely via the environment;
never use defaults or write credentials into tracked files. Do not use --reinstall.
Seed only validated master data; no demo users, orders, stock, or invented fiscal identity.

Before exposing any endpoint verify exact-SHA package build, generation, typecheck, application build,
database migration, account/role readbacks, unauthenticated access denial and a successful native
admin login, TLS, private network ACL, and persistent restart mechanism. The root and legacy /start
routes redirect to authentication rather than presenting installation diagnostics. Robots directives
are only search-indexing guidance, not access control. Publish a link on the public website only
after the private live endpoint is verified. Record actual deployment state separately, without secrets.
