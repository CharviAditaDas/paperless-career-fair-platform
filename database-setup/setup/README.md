# Database setup files

Paste these into your provider's SQL console, **in filename order**.
Nothing to install. Works on Neon, Supabase, Railway, Aiven or local PostgreSQL —
the application uses no provider-specific features.

| File | What it does |
|---|---|
| `01_schema.sql` | Creates all 20 tables, enums, indexes and constraints |
| `02_demo_data_1_of_7.sql` → `08_demo_data_7_of_7.sql` | Demo data, split into ~60 KB pieces so any web console handles them |
| `09_set_demo_password.sql` | Change the demo password to your own |
| `00_reset.sql` | Optional — wipes everything so you can start over |

**Demo password as shipped:** `KioskDemo#2026`
Change it with `09_set_demo_password.sql` before sharing a public URL.

The seven data parts are split at statement boundaries and must run in order —
later parts reference rows created by earlier ones.

Verified: every file was executed against a clean PostgreSQL 16 database and the
application's full 83-assertion suite was run against the result.
