/**
 * Integration tests against a running server and a seeded database.
 *
 *   npx next start &   (or npm run dev)
 *   node scripts/test-integration.mjs
 *
 * Sessions are minted with the same secret the app uses, which lets the suite
 * exercise every role without driving the sign-in form.
 */
import "dotenv/config";
import { SignJWT } from "jose";
import pg from "pg";

const BASE = process.env.TEST_BASE_URL ?? "http://localhost:3000";
const secret = new TextEncoder().encode(process.env.AUTH_SECRET);

let pass = 0;
let fail = 0;
const failures = [];

function check(name, actual, expected) {
  const ok = String(actual) === String(expected);
  if (ok) {
    pass++;
    console.log(`  \x1b[32mPASS\x1b[0m  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`  \x1b[31mFAIL\x1b[0m  ${name} — got ${actual}, expected ${expected}`);
  }
}

function checkTrue(name, cond, detail = "") {
  check(name + (detail ? ` (${detail})` : ""), Boolean(cond), true);
}

async function session(payload) {
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setIssuer("paperless-career-fair")
    .setExpirationTime("2h")
    .sign(secret);
  return `cfp_session=${token}`;
}

const req = (path, cookie, init = {}) =>
  fetch(`${BASE}${path}`, {
    ...init,
    redirect: "manual",
    headers: {
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...(init.headers ?? {}),
    },
  });

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });

async function main() {
  await client.connect();

  const q = (text, params) => client.query(text, params).then((r) => r.rows);

  // ---- Fixtures from the seeded database --------------------------------
  const [admin] = await q(`select id, email, role from users where role='ADMIN' limit 1`);
  const [volunteer] = await q(`select id, email, role from users where role='VOLUNTEER' limit 1`);
  const [event] = await q(
    `select id, name from career_events where slug='annual-career-fair-2026'`,
  );

  // A recruiter with existing interactions at the annual fair
  const [rec] = await q(
    `select u.id as user_id, u.email, rp.id as recruiter_id, rp.employer_id
     from candidate_interactions ci
     join recruiter_profiles rp on rp.id = ci.recruiter_id
     join users u on u.id = rp.user_id
     where ci.event_id = $1
     group by u.id, u.email, rp.id, rp.employer_id
     having count(*) >= 3
     limit 1`,
    [event.id],
  );

  // A second recruiter at a *different* employer, for cross-tenant tests
  const [rec2] = await q(
    `select u.id as user_id, u.email, rp.id as recruiter_id, rp.employer_id
     from recruiter_profiles rp
     join users u on u.id = rp.user_id
     where rp.employer_id <> $1
       and exists (select 1 from recruiter_events re where re.recruiter_id = rp.id and re.event_id = $2)
     limit 1`,
    [rec.employer_id, event.id],
  );

  // An employer with NO booth at the annual fair
  const [outsider] = await q(
    `select u.id as user_id, rp.id as recruiter_id, rp.employer_id
     from recruiter_profiles rp
     join users u on u.id = rp.user_id
     where rp.employer_id not in (select employer_id from employer_events where event_id = $1)
     limit 1`,
    [event.id],
  );

  // A candidate checked in to the annual fair
  const [cand] = await q(
    `select sp.id, sp.candidate_code, u.id as user_id, u.email
     from check_ins ci
     join student_profiles sp on sp.id = ci.student_id
     join users u on u.id = sp.user_id
     where ci.event_id = $1
     limit 1`,
    [event.id],
  );

  // A candidate NOT registered for the annual fair
  const [unregistered] = await q(
    `select sp.candidate_code from student_profiles sp
     where sp.id not in (
       select student_id from event_registrations where event_id = $1 and cancelled_at is null
     ) limit 1`,
    [event.id],
  );

  const [resume] = await q(
    `select r.id, r.student_id from resumes r where r.is_current = true limit 1`,
  );

  const adminC = await session({ sub: admin.id, email: admin.email, role: "ADMIN", name: "Admin User" });
  const volC = await session({ sub: volunteer.id, email: volunteer.email, role: "VOLUNTEER", name: "Volunteer" });
  const recC = await session({
    sub: rec.user_id, email: rec.email, role: "RECRUITER", name: "Recruiter One",
    pid: rec.recruiter_id, eid: rec.employer_id,
  });
  const rec2C = await session({
    sub: rec2.user_id, email: rec2.email, role: "RECRUITER", name: "Recruiter Two",
    pid: rec2.recruiter_id, eid: rec2.employer_id,
  });
  const outC = await session({
    sub: outsider.user_id, email: "outsider@example.com", role: "RECRUITER", name: "Outside Recruiter",
    pid: outsider.recruiter_id, eid: outsider.employer_id,
  });
  const studC = await session({
    sub: cand.user_id, email: cand.email, role: "STUDENT", name: "Candidate", pid: cand.id,
  });

  /* ===================================================================== */
  console.log("\n\x1b[1m1. Role-based access control\x1b[0m");

  check("student cannot open /recruiter", (await req("/recruiter", studC)).status, 307);
  check("student cannot open /admin", (await req("/admin", studC)).status, 307);
  check("recruiter cannot open /admin", (await req("/admin", recC)).status, 307);
  check("recruiter cannot open /student", (await req("/student", recC)).status, 307);
  check("volunteer cannot open /admin", (await req("/admin", volC)).status, 307);
  check("volunteer cannot open /recruiter", (await req("/recruiter", volC)).status, 307);
  check("admin can open /admin", (await req("/admin", adminC)).status, 200);
  check("admin can open /desk", (await req("/desk", adminC)).status, 200);
  check("volunteer can open /desk", (await req("/desk", volC)).status, 200);
  check("recruiter can open /recruiter", (await req("/recruiter", recC)).status, 200);
  check("student can open /student", (await req("/student", studC)).status, 200);

  const denied = await req("/admin", recC);
  check("blocked role lands on /denied", denied.headers.get("location")?.endsWith("/denied"), true);

  /* ===================================================================== */
  console.log("\n\x1b[1m2. Candidate lookup\x1b[0m");

  const good = await req("/api/candidates/lookup", recC, {
    method: "POST",
    body: JSON.stringify({ code: cand.candidate_code, eventId: event.id }),
  });
  const goodBody = await good.json();
  check("valid code returns 200", good.status, 200);
  checkTrue("valid code resolves", goodBody.ok);

  const lower = await req("/api/candidates/lookup", recC, {
    method: "POST",
    body: JSON.stringify({ code: cand.candidate_code.toLowerCase(), eventId: event.id }),
  });
  check("lowercase code is normalised", lower.status, 200);

  const spaced = await req("/api/candidates/lookup", recC, {
    method: "POST",
    body: JSON.stringify({ code: cand.candidate_code.split("").join(" "), eventId: event.id }),
  });
  check("spaced code is normalised", spaced.status, 200);

  const badFormat = await req("/api/candidates/lookup", recC, {
    method: "POST",
    body: JSON.stringify({ code: "AB1", eventId: event.id }),
  });
  check("short code rejected as 400", badFormat.status, 400);

  const ambiguous = await req("/api/candidates/lookup", recC, {
    method: "POST",
    body: JSON.stringify({ code: "AOIL23", eventId: event.id }),
  });
  const ambBody = await ambiguous.json();
  check("code with excluded characters rejected", ambiguous.status, 400);
  checkTrue("error names the offending characters", /O|I|L/.test(ambBody.message ?? ""));

  const missing = await req("/api/candidates/lookup", recC, {
    method: "POST",
    body: JSON.stringify({ code: "ZZZZZZ", eventId: event.id }),
  });
  check("unknown code returns 404", missing.status, 404);

  const notReg = await req("/api/candidates/lookup", recC, {
    method: "POST",
    body: JSON.stringify({ code: unregistered.candidate_code, eventId: event.id }),
  });
  const notRegBody = await notReg.json();
  const missBody = await missing.json();
  check("candidate at another fair also returns 404", notReg.status, 404);
  checkTrue(
    "enumeration-safe: identical message for unknown vs unregistered",
    notRegBody.message === missBody.message,
  );

  const outsiderTry = await req("/api/candidates/lookup", outC, {
    method: "POST",
    body: JSON.stringify({ code: cand.candidate_code, eventId: event.id }),
  });
  checkTrue(
    "employer without a booth is refused",
    outsiderTry.status === 403 || outsiderTry.status === 400,
    `status ${outsiderTry.status}`,
  );

  const studentTry = await req("/api/candidates/lookup", studC, {
    method: "POST",
    body: JSON.stringify({ code: cand.candidate_code, eventId: event.id }),
  });
  check("student cannot use candidate lookup", studentTry.status, 403);

  /* ===================================================================== */
  console.log("\n\x1b[1m3. Interaction recording\x1b[0m");

  const [interaction] = await q(
    `select id, view_count, status, is_favorite from candidate_interactions
     where student_id=$1 and recruiter_id=$2 and event_id=$3`,
    [cand.id, rec.recruiter_id, event.id],
  );
  checkTrue("interaction row exists after lookup", Boolean(interaction));
  checkTrue("repeat lookups increment rather than duplicate", interaction.view_count >= 2,
    `viewCount=${interaction.view_count}`);

  const [dupes] = await q(
    `select count(*)::int as n from candidate_interactions
     where student_id=$1 and recruiter_id=$2 and event_id=$3`,
    [cand.id, rec.recruiter_id, event.id],
  );
  check("no duplicate interaction rows", dupes.n, 1);

  /* ===================================================================== */
  console.log("\n\x1b[1m4. Favourites and pipeline status\x1b[0m");

  const fav = await req("/api/interactions", recC, {
    method: "PATCH",
    body: JSON.stringify({ interactionId: interaction.id, isFavorite: true }),
  });
  const favBody = await fav.json();
  check("favourite succeeds", fav.status, 200);
  check("favourite persisted", favBody.isFavorite, true);

  const unfav = await req("/api/interactions", recC, {
    method: "PATCH",
    body: JSON.stringify({ interactionId: interaction.id, isFavorite: false }),
  });
  check("unfavourite persisted", (await unfav.json()).isFavorite, false);

  const stat = await req("/api/interactions", recC, {
    method: "PATCH",
    body: JSON.stringify({ interactionId: interaction.id, status: "SHORTLISTED" }),
  });
  check("status change persisted", (await stat.json()).status, "SHORTLISTED");

  const badStat = await req("/api/interactions", recC, {
    method: "PATCH",
    body: JSON.stringify({ interactionId: interaction.id, status: "PROMOTED" }),
  });
  check("invalid status rejected", badStat.status, 400);

  const crossPatch = await req("/api/interactions", rec2C, {
    method: "PATCH",
    body: JSON.stringify({ interactionId: interaction.id, status: "HIRED" }),
  });
  check("another recruiter cannot alter this interaction", crossPatch.status, 404);

  /* ===================================================================== */
  console.log("\n\x1b[1m5. Recruiter notes are private\x1b[0m");

  const note = await req("/api/notes", recC, {
    method: "POST",
    body: JSON.stringify({ interactionId: interaction.id, body: "Integration test note." }),
  });
  const noteBody = await note.json();
  check("note created", note.status, 200);

  const crossNote = await req("/api/notes", rec2C, {
    method: "POST",
    body: JSON.stringify({ interactionId: interaction.id, body: "Should not be allowed." }),
  });
  check("recruiter cannot write to another's interaction", crossNote.status, 404);

  const crossDelete = await req("/api/notes", rec2C, {
    method: "DELETE",
    body: JSON.stringify({ noteId: noteBody.note.id }),
  });
  check("recruiter cannot delete another's note", crossDelete.status, 404);

  const ownDelete = await req("/api/notes", recC, {
    method: "DELETE",
    body: JSON.stringify({ noteId: noteBody.note.id }),
  });
  check("recruiter can delete their own note", ownDelete.status, 200);

  const studentPortal = await req("/student", studC);
  const studentHtml = await studentPortal.text();
  checkTrue(
    "candidate portal never renders recruiter notes",
    !studentHtml.includes("Integration test note") && !/recruiter note/i.test(studentHtml),
  );

  const [noteInReport] = await q(`select count(*)::int as n from recruiter_notes where deleted_at is null`);
  checkTrue("notes exist in the database", noteInReport.n > 0, `${noteInReport.n} notes`);

  /* ===================================================================== */
  console.log("\n\x1b[1m6. Résumé access control\x1b[0m");

  const ownerRes = await req(`/api/resumes/${resume.id}`, await session({
    sub: (await q(`select user_id from student_profiles where id=$1`, [resume.student_id]))[0].user_id,
    email: "owner@example.edu", role: "STUDENT", name: "Owner", pid: resume.student_id,
  }));
  check("owning candidate can read their résumé", ownerRes.status, 200);
  check("résumé served as PDF", ownerRes.headers.get("content-type"), "application/pdf");
  check("résumé is not cacheable", ownerRes.headers.get("cache-control"), "private, no-store");

  const otherStudent = await req(`/api/resumes/${resume.id}`, studC);
  checkTrue(
    "another candidate is refused (unless they own it)",
    resume.student_id === cand.id ? otherStudent.status === 200 : otherStudent.status === 403,
    `status ${otherStudent.status}`,
  );

  const adminRes = await req(`/api/resumes/${resume.id}`, adminC);
  check("administrator can read résumés", adminRes.status, 200);

  const [linked] = await q(
    `select 1 from candidate_interactions where student_id=$1 and recruiter_id=$2 limit 1`,
    [resume.student_id, outsider.recruiter_id],
  );
  const outRes = await req(`/api/resumes/${resume.id}`, outC);
  checkTrue(
    "recruiter with no interaction is refused",
    linked ? outRes.status === 200 : outRes.status === 403,
    `status ${outRes.status}`,
  );

  /* ===================================================================== */
  console.log("\n\x1b[1m7. Rate limiting and enumeration defence\x1b[0m");

  let limited = null;
  for (let i = 0; i < 14; i++) {
    const r = await req("/api/candidates/lookup", rec2C, {
      method: "POST",
      body: JSON.stringify({ code: "QQQQQQ", eventId: event.id }),
    });
    if (r.status === 429) {
      limited = { at: i + 1, retry: r.headers.get("retry-after") };
      break;
    }
  }
  checkTrue("repeated failures trigger 429", Boolean(limited), limited ? `after ${limited.at} attempts` : "never");
  checkTrue("429 carries Retry-After", Boolean(limited?.retry), limited?.retry ?? "missing");

  const [logged] = await q(
    `select count(*)::int as n from candidate_lookup_logs where user_id=$1 and success=false`,
    [rec2.user_id],
  );
  checkTrue("failed lookups are logged", logged.n > 0, `${logged.n} logged`);

  /* ===================================================================== */
  console.log("\n\x1b[1m8. Reports and exports\x1b[0m");

  const csv = await req("/api/reports/candidates", adminC);
  const csvText = await csv.text();
  check("admin CSV export succeeds", csv.status, 200);
  checkTrue("CSV has a header row", csvText.includes("Candidate code"));
  checkTrue("CSV is an attachment", (csv.headers.get("content-disposition") ?? "").includes("attachment"));
  checkTrue("CSV excludes recruiter notes", !/recruiter note/i.test(csvText));

  const recCsv = await req("/api/reports/candidates", recC);
  check("recruiter cannot pull admin reports", recCsv.status, 403);

  const pipeline = await req(`/api/reports/recruiter-pipeline?event=${event.id}`, recC);
  const pipeText = await pipeline.text();
  check("recruiter can export their own pipeline", pipeline.status, 200);
  checkTrue("pipeline export omits note bodies", !pipeText.includes("Integration test note"));

  const unknownReport = await req("/api/reports/made-up", adminC);
  check("unknown report returns 404", unknownReport.status, 404);

  /* ===================================================================== */
  console.log("\n\x1b[1m9. Page rendering with real data\x1b[0m");

  const pages = [
    ["/admin", adminC],
    ["/admin/events", adminC],
    ["/admin/candidates", adminC],
    ["/admin/employers", adminC],
    ["/admin/recruiters", adminC],
    ["/admin/analytics", adminC],
    ["/admin/reports", adminC],
    ["/admin/audit", adminC],
    ["/desk", volC],
    ["/recruiter", recC],
    ["/recruiter/favorites", recC],
    ["/recruiter/pipeline", recC],
    ["/recruiter/company", recC],
    ["/student", studC],
    ["/student/profile", studC],
    ["/student/resume", studC],
    ["/student/events", studC],
    [`/admin/events/${event.id}`, adminC],
    [`/recruiter/candidate/${cand.candidate_code}`, recC],
  ];
  for (const [path, cookie] of pages) {
    const r = await req(path, cookie);
    check(`GET ${path}`, r.status, 200);
  }

  const notMine = await req(`/recruiter/candidate/${unregistered.candidate_code}`, recC);
  check("candidate page 404s for a code never looked up", notMine.status, 404);

  /* ===================================================================== */
  console.log("\n\x1b[1m10. Data integrity\x1b[0m");

  const [codes] = await q(
    `select count(*)::int as total, count(distinct candidate_code)::int as distinct_codes from student_profiles`,
  );
  check("all candidate codes are unique", codes.total, codes.distinct_codes);

  const [badChars] = await q(
    `select count(*)::int as n from student_profiles where candidate_code ~ '[OIL01U]'`,
  );
  check("no code contains an excluded character", badChars.n, 0);

  const [len] = await q(`select count(*)::int as n from student_profiles where length(candidate_code) <> 6`);
  check("every code is exactly six characters", len.n, 0);

  const [orphans] = await q(
    `select count(*)::int as n from candidate_interactions ci
     left join student_profiles sp on sp.id = ci.student_id
     left join recruiter_profiles rp on rp.id = ci.recruiter_id
     left join career_events e on e.id = ci.event_id
     where sp.id is null or rp.id is null or e.id is null`,
  );
  check("no orphaned interactions", orphans.n, 0);

  const [mismatch] = await q(
    `select count(*)::int as n from candidate_interactions ci
     join recruiter_profiles rp on rp.id = ci.recruiter_id
     where ci.employer_id <> rp.employer_id`,
  );
  check("interaction employer always matches the recruiter's employer", mismatch.n, 0);

  const [audits] = await q(`select count(*)::int as n from audit_logs`);
  checkTrue("audit trail is being written", audits.n > 0, `${audits.n} entries`);

  const [plaintext] = await q(
    `select count(*)::int as n from users where password_hash not like '$2%'`,
  );
  check("no password stored outside bcrypt", plaintext.n, 0);

  /* ===================================================================== */
  console.log("\n" + "─".repeat(56));
  console.log(`\x1b[1mPassed ${pass}   Failed ${fail}\x1b[0m`);
  if (failures.length) {
    console.log("\nFailures:");
    for (const f of failures) console.log(`  · ${f}`);
  }
  await client.end();
  process.exit(fail === 0 ? 0 : 1);
}

main().catch(async (e) => {
  console.error(e);
  await client.end().catch(() => {});
  process.exit(1);
});
