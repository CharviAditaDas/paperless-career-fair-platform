# Deployment — GitHub Codespaces, Neon, Netlify

No local installs. Everything happens in the browser.

| Step | Where | Time |
|---|---|---|
| 1. Database | Neon console, SQL Editor | ~10 min |
| 2. Code to GitHub | GitHub Codespaces | ~5 min |
| 3. Hosting | Netlify | ~5 min |

## 1. Database (Neon)

1. console.neon.tech → New Project → region Singapore
2. Copy the **Pooled connection** string immediately — the password shows once
3. SQL Editor → paste and run, in filename order:
   - `database-setup/setup/01_schema.sql`
   - `02_demo_data_1_of_7.sql` through `08_demo_data_7_of_7.sql`
   - `09_set_demo_password.sql` (change the password inside first)

Verify with:

```sql
select count(*) from student_profiles;  -- expect 42
```

## 2. Code (GitHub Codespaces)

Create an empty repository, open a Codespace on it, drag this zip into the file
explorer, then in the Codespace terminal:

```bash
unzip kiosk-codespaces.zip
rm kiosk-codespaces.zip
git add .
git commit -m "Kiosk: paperless career fair platform"
git push
```

Codespaces is already authenticated, so no token is needed.

## 3. Hosting (Netlify)

Import the repository, then set four environment variables:

| Key | Value |
|---|---|
| `DATABASE_URL` | Neon pooled string |
| `DIRECT_URL` | the same Neon string |
| `AUTH_SECRET` | 32+ random characters |
| `NEXT_PUBLIC_APP_URL` | your Netlify URL |

Build command `npm run build`, publish directory `.next` — both read from
`netlify.toml` automatically.

## Notes

- The application uses no provider-specific features. Any PostgreSQL works.
- Neon databases auto-suspend when idle and wake in under a second.
- Certificate verification is on by default. Set `DB_SSL_INSECURE=true` only for
  a provider using a self-signed certificate.
- To start the database over, run `database-setup/setup/00_reset.sql`.
