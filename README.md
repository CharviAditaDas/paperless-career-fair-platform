# Kiosk — Paperless Career Fair Platform

Run a university career fair without paper résumés. A candidate carries a
six-character code; a recruiter types it in and the full candidate profile
opens on their screen. Every interaction that follows — shortlists, notes,
pipeline stages — is recorded and becomes the report Career Services publishes
after the event.

No QR codes, no scanners, no camera permissions, no app to install.

---

## Problem statement

A traditional career fair produces a pile of paper and very little data. Students
print thirty résumés and hand them out; recruiters carry a stack home and cannot
remember which conversation went with which sheet; Career Services has no
reliable count of who met whom, and reconstructs the day afterwards from
spreadsheets and guesswork.

Digital fair platforms usually solve this with QR badges, which introduces its
own friction: printed badges to distribute, cameras that fail under venue
lighting, and a scanning app on every recruiter's phone.

Kiosk removes the paper without adding hardware. The candidate's identifier is
six characters they can read aloud across a booth counter. Everything after
identification — profile, résumé, shortlist, notes, analytics — is the same
end-to-end digital workflow.

---

## Key features

**Candidates**
- Structured profile: education, experience, projects, certifications, skills, links
- One résumé, always the current version; previous uploads stop being served immediately
- A permanent six-character code that works at every fair
- Register for fairs and check in from their own phone
- Aggregate engagement only — recruiter assessments of them are never exposed

**Recruiters**
- Candidate lookup as the hero interaction: type six characters, profile opens
- Favourite, stage and annotate a candidate without leaving the profile
- Server-side filtered pipeline (name, code, skill, programme, stage, favourites)
- CSV export of their own pipeline
- Private notes, scoped to the authoring recruiter

**Career Services**
- Multi-event: fairs are independent, with their own registration windows and booths
- Live check-in desk that works from a code, operable by a volunteer
- Dashboard and analytics computed from real interaction data, scoped per fair
- Employer, recruiter and candidate directories
- Seven CSV reports, none of which expose recruiter notes
- Audit trail of every meaningful action

---

## User roles

| Role | Lands on | Can do |
| --- | --- | --- |
| `STUDENT` | `/student` | Own profile, résumé, event registration, self check-in |
| `RECRUITER` | `/recruiter` | Candidate lookup, favourites, notes, statuses, own pipeline export |
| `ADMIN` | `/admin` | Full platform management, analytics, reports, audit trail |
| `COORDINATOR` | `/admin` | Same operational surface as admin |
| `VOLUNTEER` | `/desk` | Check-in desk only |

Authorization is enforced server-side in every page and route handler. The edge
middleware is a fast pre-filter so signed-out traffic never renders protected
chrome — it is not the access-control boundary.

---

## Candidate identification

Codes are six characters drawn from a 30-symbol alphabet:

```
ABCDEFGHJKMNPQRSTVWXYZ23456789
```

The excluded characters are deliberate:

- `O` / `0` and `I` / `1` / `L` — confused on screen and in handwriting
- `U` — unreliable read aloud in a noisy hall (heard as "you")

That leaves 30⁶ ≈ 729 million codes. They are generated with
`crypto.randomInt`, are not derived from email, student ID or the database row
id, and carry a `UNIQUE` constraint at the database level rather than only in
application code.

**A code is an identifier, not a credential.** Possessing one grants nothing.
To resolve a code the caller must be an authenticated recruiter whose employer
has a booth at the fair the candidate registered for. Unknown codes and
codes belonging to candidates registered at a *different* fair return an
identical response, so the API cannot be used to enumerate which codes exist.

---

## System architecture

```
Browser
  │
  ├── Edge middleware ......... session pre-filter, role prefix routing
  │
  ├── React Server Components . every page re-checks its own role
  │     └── Server Actions ..... profile edits, registration, check-in, events
  │
  └── Route handlers ........... /api/candidates/lookup, /api/interactions,
                                 /api/notes, /api/resumes/[id], /api/reports/[type]
        │
        ├── lib/auth.ts ........ requireRole / authorize
        ├── lib/candidate-lookup.ts ... the nine-step lookup pipeline
        ├── lib/rate-limit.ts .. database-backed, works across instances
        ├── lib/analytics.ts ... event-scoped aggregate queries
        └── lib/audit.ts ....... append-only action trail
              │
              └── Drizzle ORM ── PostgreSQL
```

The candidate lookup path, end to end:

1. Normalise the input (uppercase, strip separators people add)
2. Validate against the alphabet, with an error that names the offending character
3. Confirm a fair is selected
4. Check the rate limit for this recruiter
5. Verify the recruiter's employer has a booth at that fair
6. Single indexed query joining the code's unique index to the candidate's
   registration for that specific fair
7. Project only recruiter-permitted fields
8. Upsert the interaction — repeat lookups increment `view_count` rather than duplicate
9. Write the audit entry

---

## Technology stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 15 (App Router), React 19 | Server components keep authorization on the server |
| Language | TypeScript (strict) | — |
| Styling | Tailwind CSS v4, CSS-first tokens | One design system, no per-page styling |
| Database | PostgreSQL | Relational integrity is the point of this schema |
| ORM | Drizzle | Pure TypeScript — no engine binary, fast serverless cold starts |
| Auth | `jose` JWT in an httpOnly cookie, `bcryptjs` at 12 rounds | No external auth dependency to configure |
| Validation | Zod | Same schemas guard actions and route handlers |
| Charts | Hand-written SVG | Four simple visualisations don't justify a 100 kB dependency |
| Icons | lucide-react | — |

**On Drizzle rather than Prisma.** Prisma was the default choice and the schema
was originally written for it. It was swapped because Prisma downloads a
platform-specific engine binary at install and generate time, which made the
build environment-dependent. Drizzle is plain TypeScript, generates readable SQL
migrations, and removes ~40 MB from the serverless bundle. The trade-off is a
slightly more verbose query API.

---

## Database

Twenty tables. The spine is `candidate_interactions`, one row per
`(candidate × recruiter × event)`, with a unique constraint on that triple — it
is what makes every analytic figure computable and prevents duplicate rows when
a recruiter re-opens a profile.

```
users ──┬── student_profiles ──┬── student_skills ── skills
        │                      ├── educations / experiences / projects / certifications
        │                      └── resumes
        └── recruiter_profiles ── employers

career_events ──┬── employer_events ── employers
                ├── recruiter_events ── recruiter_profiles
                ├── event_registrations ── student_profiles
                └── check_ins ── student_profiles

candidate_interactions (student × recruiter × employer × event)
        └── recruiter_notes

audit_logs · candidate_lookup_logs
```

Notable constraints and indexes:

- `student_profiles.candidate_code` — `UNIQUE`, `varchar(6)`
- `candidate_interactions` — `UNIQUE (student_id, recruiter_id, event_id)`
- `event_registrations` / `check_ins` — `UNIQUE (student_id, event_id)`; duplicate
  registration is prevented by the database, not by an application check
- Indexes on `(event_id, status)`, `(employer_id, event_id)`,
  `(recruiter_id, last_interaction_at)` and `(recruiter_id, is_favorite)` cover
  the dashboard and pipeline queries
- Soft deletion (`deleted_at`) where analytics need the history to survive

Résumé bytes live in Postgres (`bytea`) so the app is stateless and portable
across serverless hosts with no bucket to provision. To move to S3/R2, replace
`resumes.data` with an object key and swap the read in `/api/resumes/[id]`.

---

## Security

- Passwords hashed with bcrypt at 12 rounds; the schema is asserted in tests to
  contain no non-bcrypt hash
- Sessions are HS256 JWTs in `httpOnly`, `sameSite=lax`, `secure` cookies,
  expiring after eight hours — one fair day
- Sign-in returns a uniform failure message, so it cannot confirm whether an
  address is registered
- Every route handler calls `authorize()`; every page calls `requireRole()`
- Candidate lookup is rate limited to 30 attempts per minute per recruiter, and
  pauses after 10 failures in that window. The limiter is **database-backed** —
  in-memory counters are meaningless on serverless, where each instance keeps
  its own state
- Résumés are never served from a public path. Reads are authorized against the
  owning candidate, an administrator, or a recruiter with an existing
  interaction, and are returned `no-store` with `X-Content-Type-Options: nosniff`
- Résumé uploads are content-sniffed for the `%PDF-` magic bytes; a renamed file
  does not pass on extension alone
- CSV exports escape leading `= + - @` so an exported note cannot execute as a
  formula on open
- Security headers set globally: `X-Frame-Options: DENY`, `nosniff`,
  `Referrer-Policy`, and a `Permissions-Policy` that denies camera and microphone
- No secrets in the repository; everything sensitive is read from the environment

### Privacy

Recruiter notes are a company's private commercial assessment. They are visible
to the authoring recruiter, are not shared with competing employers, are never
rendered in the candidate's own portal, and are excluded from every
administrative report and export. Candidates see aggregate engagement only —
how many employers opened their profile, never who shortlisted or rejected them.

---

## Local setup

Requires Node 20+ and a PostgreSQL 14+ database.

```bash
git clone <your-repo-url>
cd paperless-career-fair-platform
npm install

cp .env.example .env      # then fill in DATABASE_URL and AUTH_SECRET

npm run db:migrate        # apply the SQL migration
npm run db:seed           # realistic synthetic demo data

npm run dev               # http://localhost:3000
```

Generate a session secret with:

```bash
openssl rand -base64 48
```

### Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run db:generate` | Regenerate SQL migrations from the schema |
| `npm run db:migrate` | Apply migrations |
| `npm run db:seed` | Reset and reseed demo data |
| `npm run db:studio` | Drizzle Studio |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test:integration` | Integration suite (needs a running server) |

---

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | Pooled Postgres connection string |
| `DIRECT_URL` | no | Non-pooled connection, used by migrations |
| `AUTH_SECRET` | yes | Session signing key, 32+ characters |
| `NEXT_PUBLIC_APP_URL` | no | Public base URL |
| `SEED_DEMO_PASSWORD` | no | Password applied to seeded accounts |
| `DB_POOL_MAX` | no | Pool size, defaults to 10 |

`.env` is gitignored. Only `.env.example` is committed.

| `DB_SSL_INSECURE` | no | Set to `true` only if your provider uses a self-signed certificate |

---

## Demo accounts

All seeded accounts share the password in `SEED_DEMO_PASSWORD`
(default `Demo#Fair2026` — **change this before any public deployment**).

| Role | Email |
| --- | --- |
| Administrator | `admin@careerservices.example.edu` |
| Coordinator | `coordinator@careerservices.example.edu` |
| Volunteer | `volunteer@careerservices.example.edu` |
| Recruiter | printed by `npm run db:seed` |
| Candidate | printed by `npm run db:seed` |

The seed prints six live candidate codes you can paste into recruiter lookup.

All demo data is synthetic. Names are assembled from separate given/family name
pools and every address lands on `example.edu` or `example.com`, so no real
person is described and no live mailbox can be reached.

### Suggested demo path

1. **Candidate** — sign in, look at the credential card, open the profile editor
2. **Recruiter** — sign in, type a candidate code, watch the profile open,
   favourite them, add a note, move them to Shortlisted
3. **Recruiter** — open the pipeline, filter by skill, export the CSV
4. **Administrator** — open the fair overview, then Analytics, then Reports
5. **Volunteer** — open the check-in desk and check a code in

Try a deliberately wrong code (`AOIL23`) to see the validation explain itself,
and an unknown one (`ZZZZZZ`) to see the enumeration-safe failure.

---

## Testing

```bash
npm run build && npm start &
npm run test:integration
```

83 assertions across ten groups: role-based access control, candidate lookup,
interaction recording, favourites and statuses, note privacy, résumé access
control, rate limiting, reports, page rendering against seeded data, and
database integrity.

The suite mints sessions with the app's own secret so it can exercise every role
without driving the sign-in form, and asserts negative cases directly — a
recruiter attempting another recruiter's interaction, an employer without a
booth attempting a lookup, a student attempting the recruiter API, a candidate
attempting another candidate's résumé.

Two defects were found and fixed this way: a schema helper that silently named
four columns `created_at`, and a candidate profile that 404'd when the default
event had moved on to the next fair.

---

## Deployment

Designed for Vercel plus a managed Postgres (Supabase, Neon or Railway).

1. Push the repository to GitHub.
2. Create the database and copy both connection strings — the **pooled** one for
   `DATABASE_URL` and the **direct** one for `DIRECT_URL`.
3. Import the repository into Vercel and set `DATABASE_URL`, `DIRECT_URL`,
   `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL` and `SEED_DEMO_PASSWORD`.
4. Deploy, then run migrations and the seed against the production database from
   your machine:

```bash
DATABASE_URL="<pooled>" DIRECT_URL="<direct>" npm run db:migrate
DATABASE_URL="<pooled>" SEED_DEMO_PASSWORD="<something-new>" npm run db:seed
```

There is no build-time database access, so the Vercel build succeeds before the
database exists. Nothing is written to the filesystem at runtime, so the app
works unchanged on any serverless host.

If you use Supabase, note that a free project pauses after a period of
inactivity — open the dashboard before a live demo.

---

## Known limitations

- Résumés are stored as `bytea` in Postgres. Fine at fair scale; move to object
  storage before tens of thousands of files.
- No password reset or email verification. Both need an email provider, which
  would be the next thing to add for real use.
- Recruiter and staff accounts are provisioned by seed or directly in the
  database; there is no admin-facing user-creation form yet.
- Notes are private to the authoring recruiter. Employer-wide note sharing is
  modelled in the schema (`recruiter_notes.employer_id`) but not exposed.
- Analytics are computed live. At much larger volumes these would want
  materialised views.
- The check-in desk requires connectivity; there is no offline queue.

---

## Future improvements

- Employer-wide note visibility, toggled per company
- Interview scheduling slots against a booth
- Candidate-facing post-fair summary of which employers they met
- Bulk recruiter onboarding by CSV
- Materialised analytics for multi-thousand-attendee events
- WebAuthn for staff accounts

---

## License

MIT. See `LICENSE`.
