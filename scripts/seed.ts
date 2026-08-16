/**
 * Seeds a realistic, entirely synthetic career-fair dataset.
 *
 * Nothing here describes a real person. Names are assembled from separate
 * given/family name pools, and every email lands on example.edu or the
 * employer's own example domain so no live mailbox can be reached.
 *
 *   npm run db:seed
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { randomInt } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "../src/db";
import {
  candidateInteractions,
  careerEvents,
  certifications,
  checkIns,
  educations,
  employerEvents,
  employers,
  eventRegistrations,
  experiences,
  projects,
  recruiterEvents,
  recruiterNotes,
  recruiterProfiles,
  resumes,
  skills,
  studentProfiles,
  studentSkills,
  users,
  auditLogs,
  candidateLookupLogs,
  type InteractionStatus,
} from "../src/db/schema";

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD ?? "Demo#Fair2026";
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTVWXYZ23456789";

const pick = <T,>(arr: readonly T[]): T => arr[randomInt(0, arr.length)]!;
const pickMany = <T,>(arr: readonly T[], n: number): T[] => {
  const copy = [...arr];
  const take = Math.min(n, copy.length);
  const out: T[] = [];
  for (let i = 0; i < take; i++) {
    out.push(copy.splice(randomInt(0, copy.length), 1)[0]!);
  }
  return out;
};
const chance = (p: number) => Math.random() < p;

const usedCodes = new Set<string>();
function code(): string {
  for (;;) {
    let c = "";
    for (let i = 0; i < 6; i++) c += CODE_ALPHABET[randomInt(0, CODE_ALPHABET.length)];
    if (!usedCodes.has(c)) {
      usedCodes.add(c);
      return c;
    }
  }
}

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/* -------------------------------------------------------------------------- */
/* Reference data                                                             */
/* -------------------------------------------------------------------------- */

const GIVEN = [
  "Aarav", "Ananya", "Rohan", "Meera", "Kabir", "Zoya", "Vikram", "Sana", "Arjun", "Nisha",
  "Faisal", "Layla", "Omar", "Hana", "Yusuf", "Amira", "Rayan", "Dina", "Tariq", "Leen",
  "Chloe", "Ethan", "Priya", "Daniel", "Aisha", "Marcus", "Ishaan", "Farah", "Noor", "Kiran",
  "Samir", "Tara", "Zain", "Maya", "Adil", "Rhea", "Hassan", "Divya", "Karim", "Sofia",
  "Nadia", "Imran", "Lina", "Rahul", "Yara", "Bilal", "Anika", "Jad", "Sara", "Varun",
];

const FAMILY = [
  "Sharma", "Nair", "Al Mansoori", "Khan", "Rahman", "Iyer", "Haddad", "Menon", "Siddiqui",
  "Fernandes", "Osman", "Bhatt", "Kapoor", "Zaman", "Reddy", "Farouk", "Chowdhury", "Sethi",
  "Aziz", "Pillai", "Ghosh", "Barakat", "Mehta", "Younis", "Dsouza", "Kulkarni", "Hakim",
  "Verma", "Salem", "Joshi",
];

const PROGRAMS = [
  { degree: "B.E.", program: "Computer Science", spec: "Machine Learning" },
  { degree: "B.E.", program: "Computer Science", spec: "Distributed Systems" },
  { degree: "B.E.", program: "Electronics & Communication", spec: "Embedded Systems" },
  { degree: "B.E.", program: "Mechanical Engineering", spec: "Robotics" },
  { degree: "B.E.", program: "Chemical Engineering", spec: "Process Design" },
  { degree: "B.E.", program: "Civil Engineering", spec: "Structures" },
  { degree: "M.Sc.", program: "Economics", spec: "Quantitative Finance" },
  { degree: "B.Sc.", program: "Data Science", spec: "Applied Statistics" },
  { degree: "MBA", program: "Business Administration", spec: "Operations" },
];

const SKILL_CATALOGUE: { name: string; category: "TECHNICAL" | "BUSINESS" | "DESIGN" | "LANGUAGE" | "OTHER" }[] = [
  { name: "Python", category: "TECHNICAL" },
  { name: "SQL", category: "TECHNICAL" },
  { name: "JavaScript", category: "TECHNICAL" },
  { name: "TypeScript", category: "TECHNICAL" },
  { name: "React", category: "TECHNICAL" },
  { name: "Node.js", category: "TECHNICAL" },
  { name: "Java", category: "TECHNICAL" },
  { name: "C++", category: "TECHNICAL" },
  { name: "PostgreSQL", category: "TECHNICAL" },
  { name: "Docker", category: "TECHNICAL" },
  { name: "AWS", category: "TECHNICAL" },
  { name: "Machine Learning", category: "TECHNICAL" },
  { name: "PyTorch", category: "TECHNICAL" },
  { name: "Power BI", category: "TECHNICAL" },
  { name: "Tableau", category: "TECHNICAL" },
  { name: "MATLAB", category: "TECHNICAL" },
  { name: "AutoCAD", category: "TECHNICAL" },
  { name: "SolidWorks", category: "TECHNICAL" },
  { name: "Financial Modelling", category: "BUSINESS" },
  { name: "Market Research", category: "BUSINESS" },
  { name: "Project Management", category: "BUSINESS" },
  { name: "Business Development", category: "BUSINESS" },
  { name: "Stakeholder Communication", category: "BUSINESS" },
  { name: "Figma", category: "DESIGN" },
  { name: "User Research", category: "DESIGN" },
  { name: "Arabic", category: "LANGUAGE" },
  { name: "French", category: "LANGUAGE" },
  { name: "Mandarin", category: "LANGUAGE" },
];

const EMPLOYERS = [
  { name: "Meridian Capital Partners", industry: "Investment Banking", hq: "Dubai International Financial Centre", size: "1,000–5,000", desc: "Advisory and capital markets team covering the Gulf, with a structured two-year analyst programme." },
  { name: "Northwind Energy Systems", industry: "Renewable Energy", hq: "Abu Dhabi, UAE", size: "5,000–10,000", desc: "Utility-scale solar and storage developer operating across the GCC and North Africa." },
  { name: "Halcyon Logistics Group", industry: "Logistics & Supply Chain", hq: "Jebel Ali, Dubai", size: "10,000+", desc: "Regional freight and warehousing operator investing heavily in route optimisation." },
  { name: "Verity Analytics", industry: "Data & Analytics", hq: "Dubai Internet City", size: "200–1,000", desc: "Analytics consultancy building forecasting and pricing systems for retail and aviation clients." },
  { name: "Cobalt Semiconductor", industry: "Semiconductors", hq: "Dubai Silicon Oasis", size: "1,000–5,000", desc: "Design centre working on power management and RF front-end silicon." },
  { name: "Arcadia Health Sciences", industry: "Pharmaceuticals", hq: "Dubai Science Park", size: "5,000–10,000", desc: "Clinical operations and regulatory affairs hub for MENA markets." },
  { name: "Terrace Property Development", industry: "Real Estate", hq: "Business Bay, Dubai", size: "1,000–5,000", desc: "Mixed-use developer with an in-house structural and MEP engineering practice." },
  { name: "Lantern Consumer Brands", industry: "FMCG", hq: "Dubai, UAE", size: "10,000+", desc: "Regional FMCG group running graduate rotations across supply chain, finance and marketing." },
  { name: "Beacon Aerospace Services", industry: "Aviation", hq: "Dubai South", size: "5,000–10,000", desc: "MRO and engineering services provider for narrow-body and wide-body fleets." },
  { name: "Solstice Digital Studio", industry: "Software", hq: "Dubai Media City", size: "50–200", desc: "Product studio building customer platforms for banking and mobility clients." },
  { name: "Pinnacle Infrastructure", industry: "Construction", hq: "Sharjah, UAE", size: "10,000+", desc: "Civil contractor delivering transport and water infrastructure across the Emirates." },
  { name: "Quarry Lane Advisory", industry: "Management Consulting", hq: "DIFC, Dubai", size: "200–1,000", desc: "Strategy and operations consultancy with a public-sector transformation practice." },
  { name: "Ridgeway Insurance Group", industry: "Insurance", hq: "Dubai, UAE", size: "1,000–5,000", desc: "Commercial and specialty lines insurer expanding its actuarial graduate intake." },
  { name: "Almond Grove Foods", industry: "Food & Beverage", hq: "Al Quoz, Dubai", size: "1,000–5,000", desc: "Food manufacturing group with process engineering and quality assurance teams." },
];

const RECRUITER_TITLES = [
  "Campus Recruitment Lead", "Talent Acquisition Partner", "Early Careers Manager",
  "Engineering Recruiter", "Graduate Programme Manager", "Head of Talent",
  "Technical Recruiter", "HR Business Partner",
];

const PROJECT_IDEAS = [
  { title: "Route optimisation for last-mile delivery", desc: "Built a solver that sequences delivery stops under time-window constraints, cutting simulated route distance by roughly a fifth against the naive baseline.", tech: ["Python", "OR-Tools", "PostgreSQL"] },
  { title: "Campus energy consumption dashboard", desc: "Instrumented building meter feeds and surfaced anomalies in a live dashboard used by the facilities team during a pilot semester.", tech: ["React", "TimescaleDB", "D3"] },
  { title: "Résumé parsing and role matching", desc: "Fine-tuned a transformer to extract structured skills from résumés and rank them against job descriptions.", tech: ["PyTorch", "spaCy", "FastAPI"] },
  { title: "Structural load simulation toolkit", desc: "Wrote a finite-element utility for teaching beam and truss analysis, validated against published worked examples.", tech: ["MATLAB", "Python"] },
  { title: "Retail demand forecasting pipeline", desc: "Compared gradient-boosted trees against seasonal ARIMA on two years of transaction data and productionised the winner.", tech: ["Python", "XGBoost", "Airflow"] },
  { title: "Peer-to-peer study group platform", desc: "Full-stack app matching students by course and availability; reached a few hundred sign-ups within a term.", tech: ["Next.js", "PostgreSQL", "Prisma"] },
  { title: "Low-power sensor node", desc: "Designed a battery-powered environmental sensor with a duty-cycled radio, achieving multi-month runtime on a coin cell.", tech: ["C", "STM32", "LoRa"] },
  { title: "Portfolio backtesting engine", desc: "Event-driven backtester supporting transaction costs and slippage, used to evaluate momentum strategies on regional indices.", tech: ["Python", "Pandas", "NumPy"] },
];

const CERTS = [
  { name: "AWS Certified Cloud Practitioner", issuer: "Amazon Web Services" },
  { name: "Google Data Analytics Professional Certificate", issuer: "Google" },
  { name: "Bloomberg Market Concepts", issuer: "Bloomberg" },
  { name: "Six Sigma Green Belt", issuer: "ASQ" },
  { name: "Certified SolidWorks Associate", issuer: "Dassault Systèmes" },
  { name: "Financial Modelling & Valuation Analyst", issuer: "CFI" },
  { name: "Professional Scrum Master I", issuer: "Scrum.org" },
];

const INTERN_ORGS = [
  "Northwind Energy Systems", "Verity Analytics", "Halcyon Logistics Group",
  "Solstice Digital Studio", "Quarry Lane Advisory", "Cobalt Semiconductor",
  "Almond Grove Foods", "Beacon Aerospace Services",
];

const NOTE_TEMPLATES = [
  "Strong {skill} background and explained the trade-offs in their project clearly. Worth a first-round call.",
  "Good communicator, though {skill} exposure is lighter than the role needs. Keep warm for next cycle.",
  "Best conversation of the morning. Walked through their {skill} work without prompting. Fast-track.",
  "Solid fundamentals. Asked sensible questions about the graduate rotation. Follow up with the {skill} team.",
  "Interested in relocating, which helps for the regional roles. {skill} is the strongest area.",
  "Came prepared with questions about our work. {skill} experience is genuine, not just coursework.",
  "Quieter in conversation but the project detail held up under questioning. Recommend a technical screen on {skill}.",
  "Not a fit for this year's intake — {skill} depth isn't there yet. Encouraged them to apply for the internship.",
];

const STATUS_WEIGHTS: [InteractionStatus, number][] = [
  ["VIEWED", 38],
  ["INTERESTED", 24],
  ["SHORTLISTED", 16],
  ["INTERVIEW", 8],
  ["FOLLOW_UP", 7],
  ["OFFER", 3],
  ["HIRED", 2],
  ["REJECTED", 2],
];

function weightedStatus(): InteractionStatus {
  const total = STATUS_WEIGHTS.reduce((s, [, w]) => s + w, 0);
  let r = randomInt(0, total);
  for (const [status, w] of STATUS_WEIGHTS) {
    if (r < w) return status;
    r -= w;
  }
  return "VIEWED";
}

/** A tiny but genuinely valid PDF, so résumé download works in the demo. */
function samplePdf(name: string): Buffer {
  const text = `${name} - Curriculum Vitae (sample document)`;
  const content = `BT /F1 14 Tf 60 720 Td (${text}) Tj ET`;
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, "latin1");
}

const daysAgo = (n: number, hour = 10) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, randomInt(0, 60), 0, 0);
  return d;
};
const daysAhead = (n: number, hour = 10) => daysAgo(-n, hour);

/* -------------------------------------------------------------------------- */
/* Seed                                                                       */
/* -------------------------------------------------------------------------- */

async function main() {
  console.log("Clearing existing data…");
  await db.execute(sql`
    truncate table
      audit_logs, candidate_lookup_logs, recruiter_notes, candidate_interactions,
      check_ins, event_registrations, recruiter_events, employer_events,
      resumes, certifications, projects, experiences, educations, student_skills,
      skills, student_profiles, recruiter_profiles, employers, career_events, users
    restart identity cascade
  `);

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  /* ---- Skills ------------------------------------------------------------ */
  const skillRows = await db.insert(skills).values(SKILL_CATALOGUE).returning();
  const skillByName = new Map(skillRows.map((s) => [s.name, s]));
  console.log(`  ${skillRows.length} skills`);

  /* ---- Staff ------------------------------------------------------------- */
  const staff = await db
    .insert(users)
    .values([
      { email: "admin@careerservices.example.edu", passwordHash, role: "ADMIN", firstName: "Priya", lastName: "Raghavan" },
      { email: "coordinator@careerservices.example.edu", passwordHash, role: "COORDINATOR", firstName: "Daniel", lastName: "Okafor" },
      { email: "volunteer@careerservices.example.edu", passwordHash, role: "VOLUNTEER", firstName: "Hana", lastName: "Suleiman" },
    ])
    .returning();
  const admin = staff[0]!;
  const volunteer = staff[2]!;
  console.log(`  ${staff.length} staff accounts`);

  /* ---- Events ------------------------------------------------------------ */
  const eventRows = await db
    .insert(careerEvents)
    .values([
      {
        name: "Annual Career Fair 2026",
        slug: "annual-career-fair-2026",
        description:
          "The flagship autumn fair. Engineering, finance, energy and consulting employers recruiting for graduate roles and final-year internships.",
        venue: "Main Atrium, Academic Block",
        startsAt: daysAgo(9, 9),
        endsAt: daysAgo(9, 17),
        registrationOpensAt: daysAgo(45, 9),
        registrationClosesAt: daysAgo(11, 23),
        capacity: 400,
        status: "PUBLISHED",
        createdById: admin.id,
      },
      {
        name: "Spring Internship Fair 2026",
        slug: "spring-internship-fair-2026",
        description:
          "Focused on summer internships and industrial training placements for penultimate-year students.",
        venue: "Sports Complex Hall B",
        startsAt: daysAhead(1, 9),
        endsAt: daysAhead(1, 16),
        registrationOpensAt: daysAgo(20, 9),
        registrationClosesAt: daysAhead(0, 20),
        capacity: 300,
        status: "PUBLISHED",
        createdById: admin.id,
      },
      {
        name: "Technology & Startup Fair 2027",
        slug: "technology-startup-fair-2027",
        description:
          "Smaller-format fair for product studios, deep-tech startups and venture-backed scale-ups.",
        venue: "Innovation Centre, Level 2",
        startsAt: daysAhead(75, 10),
        endsAt: daysAhead(75, 16),
        registrationOpensAt: daysAhead(30, 9),
        registrationClosesAt: daysAhead(72, 23),
        capacity: 180,
        status: "DRAFT",
        createdById: admin.id,
      },
    ])
    .returning();

  const [annual, spring, techFair] = eventRows as [typeof eventRows[0], typeof eventRows[0], typeof eventRows[0]];
  console.log(`  ${eventRows.length} career fairs`);

  /* ---- Employers and recruiters ------------------------------------------ */
  const employerRows = await db
    .insert(employers)
    .values(
      EMPLOYERS.map((e) => ({
        name: e.name,
        slug: slug(e.name),
        industry: e.industry,
        description: e.desc,
        headquarters: e.hq,
        companySize: e.size,
        website: `https://www.${slug(e.name).split("-")[0]}.example.com`,
        contactEmail: `campus@${slug(e.name).split("-")[0]}.example.com`,
        contactPhone: `+971 4 ${randomInt(200, 999)} ${randomInt(1000, 9999)}`,
        logoInitials: e.name
          .split(" ")
          .slice(0, 2)
          .map((w) => w[0])
          .join(""),
      })),
    )
    .returning();
  console.log(`  ${employerRows.length} employers`);

  const recruiterUsers: { userId: string; recruiterId: string; employerId: string; name: string }[] = [];
  let recruiterIndex = 0;

  for (const emp of employerRows) {
    const n = randomInt(1, 4); // 1–3 recruiters each
    for (let i = 0; i < n; i++) {
      const first = pick(GIVEN);
      const last = pick(FAMILY);
      const domain = slug(emp.name).split("-")[0];
      const [u] = await db
        .insert(users)
        .values({
          email: `${first.toLowerCase()}.${last.toLowerCase().replace(/\s+/g, "")}${recruiterIndex}@${domain}.example.com`,
          passwordHash,
          role: "RECRUITER",
          firstName: first,
          lastName: last,
          lastLoginAt: chance(0.8) ? daysAgo(randomInt(0, 12), randomInt(8, 19)) : null,
        })
        .returning();

      const [rp] = await db
        .insert(recruiterProfiles)
        .values({
          userId: u!.id,
          employerId: emp.id,
          title: pick(RECRUITER_TITLES),
          phone: `+971 5${randomInt(0, 9)} ${randomInt(100, 999)} ${randomInt(1000, 9999)}`,
          isPrimary: i === 0,
        })
        .returning();

      recruiterUsers.push({
        userId: u!.id,
        recruiterId: rp!.id,
        employerId: emp.id,
        name: `${first} ${last}`,
      });
      recruiterIndex++;
    }
  }
  console.log(`  ${recruiterUsers.length} recruiters`);

  /* ---- Employer booths --------------------------------------------------- */
  const annualEmployers = employerRows.slice(0, 12);
  const springEmployers = employerRows.slice(3, 11);

  for (const [idx, emp] of annualEmployers.entries()) {
    await db.insert(employerEvents).values({
      employerId: emp.id,
      eventId: annual.id,
      boothNumber: `A${String(idx + 1).padStart(2, "0")}`,
    });
  }
  for (const [idx, emp] of springEmployers.entries()) {
    await db.insert(employerEvents).values({
      employerId: emp.id,
      eventId: spring.id,
      boothNumber: `B${String(idx + 1).padStart(2, "0")}`,
    });
  }

  const annualEmployerIds = new Set(annualEmployers.map((e) => e.id));
  const springEmployerIds = new Set(springEmployers.map((e) => e.id));

  for (const r of recruiterUsers) {
    if (annualEmployerIds.has(r.employerId)) {
      await db.insert(recruiterEvents).values({ recruiterId: r.recruiterId, eventId: annual.id });
    }
    if (springEmployerIds.has(r.employerId)) {
      await db.insert(recruiterEvents).values({ recruiterId: r.recruiterId, eventId: spring.id });
    }
  }

  /* ---- Candidates -------------------------------------------------------- */
  const STUDENT_COUNT = 42;
  const students: { id: string; userId: string; code: string; name: string; skills: string[] }[] = [];

  for (let i = 0; i < STUDENT_COUNT; i++) {
    const first = pick(GIVEN);
    const last = pick(FAMILY);
    const prog = pick(PROGRAMS);
    const gradYear = pick([2026, 2026, 2027, 2027, 2028]);

    const [u] = await db
      .insert(users)
      .values({
        email: `f2022${String(1000 + i)}@student.example.edu`,
        passwordHash,
        role: "STUDENT",
        firstName: first,
        lastName: last,
        lastLoginAt: chance(0.85) ? daysAgo(randomInt(0, 20), randomInt(9, 22)) : null,
      })
      .returning();

    const studentCode = code();
    const [sp] = await db
      .insert(studentProfiles)
      .values({
        userId: u!.id,
        candidateCode: studentCode,
        phone: `+971 5${randomInt(0, 9)} ${randomInt(100, 999)} ${randomInt(1000, 9999)}`,
        location: pick(["Dubai, UAE", "Sharjah, UAE", "Abu Dhabi, UAE", "Dubai, UAE"]),
        headline: `${gradYear <= 2026 ? "Final-year" : "Penultimate-year"} ${prog.program} student focused on ${prog.spec.toLowerCase()}`,
        summary: `${prog.program} student at BITS Pilani Dubai Campus, specialising in ${prog.spec.toLowerCase()}. Comfortable owning a problem end to end — from framing it with stakeholders through to shipping and measuring the result. Looking for graduate roles where the work has a measurable operational impact.`,
        university: "BITS Pilani, Dubai Campus",
        degree: prog.degree,
        program: prog.program,
        specialization: prog.spec,
        graduationYear: gradYear,
        cgpa: Number((6.4 + Math.random() * 3.4).toFixed(2)),
        linkedinUrl: `https://www.linkedin.com/in/${first.toLowerCase()}-${last.toLowerCase().replace(/\s+/g, "")}-${randomInt(100, 999)}`,
        githubUrl: chance(0.6) ? `https://github.com/${first.toLowerCase()}${randomInt(10, 99)}` : null,
        portfolioUrl: chance(0.25) ? `https://${first.toLowerCase()}${last.toLowerCase().replace(/\s+/g, "")}.example.com` : null,
        openToRelocate: chance(0.45),
        createdAt: daysAgo(randomInt(12, 60)),
      })
      .returning();

    // Skills
    const chosen = pickMany(SKILL_CATALOGUE, randomInt(4, 9));
    for (const s of chosen) {
      const rec = skillByName.get(s.name);
      if (rec) {
        await db.insert(studentSkills).values({ studentId: sp!.id, skillId: rec.id }).onConflictDoNothing();
      }
    }

    // Education
    await db.insert(educations).values({
      studentId: sp!.id,
      institution: "BITS Pilani, Dubai Campus",
      degree: `${prog.degree} ${prog.program}`,
      fieldOfStudy: prog.spec,
      startYear: gradYear - 4,
      endYear: gradYear,
      grade: `${(6.4 + Math.random() * 3.4).toFixed(2)} CGPA`,
    });

    // Experience
    if (chance(0.72)) {
      const org = pick(INTERN_ORGS);
      const start = daysAgo(randomInt(320, 500));
      await db.insert(experiences).values({
        studentId: sp!.id,
        organisation: org,
        title: pick([
          "Engineering Intern", "Data Analytics Intern", "Business Development Intern",
          "Software Engineering Intern", "Operations Intern", "Research Intern",
        ]),
        location: "Dubai, UAE",
        startDate: start,
        endDate: daysAgo(randomInt(200, 300)),
        isCurrent: false,
        description: `Worked with the ${pick(["operations", "product", "analytics", "commercial"])} team on ${pick(["a reporting pipeline", "a customer-facing tool", "process improvement", "a market-sizing study"])}. Presented findings to the team lead at the end of the placement.`,
      });
    }

    // Projects
    for (const p of pickMany(PROJECT_IDEAS, randomInt(1, 4))) {
      await db.insert(projects).values({
        studentId: sp!.id,
        title: p.title,
        description: p.desc,
        technologies: p.tech,
        link: chance(0.55) ? `https://github.com/${first.toLowerCase()}${randomInt(10, 99)}/${slug(p.title).slice(0, 28)}` : null,
      });
    }

    // Certifications
    if (chance(0.5)) {
      for (const c of pickMany(CERTS, randomInt(1, 3))) {
        await db.insert(certifications).values({
          studentId: sp!.id,
          name: c.name,
          issuer: c.issuer,
          issuedOn: daysAgo(randomInt(60, 700)),
          credentialUrl: chance(0.4) ? `https://credentials.example.com/${randomInt(100000, 999999)}` : null,
        });
      }
    }

    // Résumé
    if (chance(0.82)) {
      const pdf = samplePdf(`${first} ${last}`);
      await db.insert(resumes).values({
        studentId: sp!.id,
        filename: `${first}_${last.replace(/\s+/g, "")}_Resume.pdf`,
        mimeType: "application/pdf",
        sizeBytes: pdf.byteLength,
        data: pdf,
        isCurrent: true,
        uploadedAt: daysAgo(randomInt(5, 40)),
      });
    }

    students.push({
      id: sp!.id,
      userId: u!.id,
      code: studentCode,
      name: `${first} ${last}`,
      skills: chosen.map((s) => s.name),
    });
  }
  console.log(`  ${students.length} candidates`);

  /* ---- Registrations and check-ins --------------------------------------- */
  const annualRegistrants = pickMany(students, 36);
  const springRegistrants = pickMany(students, 28);

  for (const s of annualRegistrants) {
    await db.insert(eventRegistrations).values({
      studentId: s.id,
      eventId: annual.id,
      registeredAt: daysAgo(randomInt(12, 44), randomInt(8, 22)),
    });
  }
  for (const s of springRegistrants) {
    await db.insert(eventRegistrations).values({
      studentId: s.id,
      eventId: spring.id,
      registeredAt: daysAgo(randomInt(1, 19), randomInt(8, 22)),
    });
  }

  const annualAttendees = annualRegistrants.filter(() => chance(0.83));
  for (const s of annualAttendees) {
    await db.insert(checkIns).values({
      studentId: s.id,
      eventId: annual.id,
      checkedInAt: daysAgo(9, randomInt(9, 15)),
      operatorId: volunteer.id,
    });
  }
  console.log(`  ${annualRegistrants.length} + ${springRegistrants.length} registrations, ${annualAttendees.length} check-ins`);

  /* ---- Interactions and notes (the completed fair) ----------------------- */
  const annualRecruiters = recruiterUsers.filter((r) => annualEmployerIds.has(r.employerId));
  let interactionCount = 0;
  let noteCount = 0;

  for (const recruiter of annualRecruiters) {
    const met = pickMany(annualAttendees, randomInt(4, 15));
    for (const s of met) {
      const status = weightedStatus();
      const favorite = ["SHORTLISTED", "INTERVIEW", "OFFER", "HIRED"].includes(status)
        ? chance(0.75)
        : chance(0.15);
      const at = daysAgo(9, randomInt(9, 16));

      const [interaction] = await db
        .insert(candidateInteractions)
        .values({
          studentId: s.id,
          recruiterId: recruiter.recruiterId,
          employerId: recruiter.employerId,
          eventId: annual.id,
          status,
          isFavorite: favorite,
          viewCount: randomInt(1, 4),
          firstViewedAt: at,
          lastInteractionAt: new Date(at.getTime() + randomInt(60, 3600) * 1000),
        })
        .onConflictDoNothing()
        .returning();

      if (!interaction) continue;
      interactionCount++;

      if (chance(0.55)) {
        const skill = s.skills.length ? pick(s.skills) : "their coursework";
        await db.insert(recruiterNotes).values({
          interactionId: interaction.id,
          studentId: s.id,
          recruiterId: recruiter.recruiterId,
          employerId: recruiter.employerId,
          eventId: annual.id,
          body: pick(NOTE_TEMPLATES).replace("{skill}", skill),
          createdAt: new Date(at.getTime() + randomInt(120, 1800) * 1000),
        });
        noteCount++;
      }
    }
  }
  console.log(`  ${interactionCount} interactions, ${noteCount} recruiter notes`);

  /* ---- Audit trail ------------------------------------------------------- */
  const auditSeed = [
    { action: "event.created", entityType: "career_event", entityId: annual.id, summary: "Annual Career Fair 2026 created as DRAFT", actorEmail: admin.email, actorId: admin.id, createdAt: daysAgo(50) },
    { action: "event.published", entityType: "career_event", entityId: annual.id, summary: "Status set to PUBLISHED", actorEmail: admin.email, actorId: admin.id, createdAt: daysAgo(45) },
    { action: "event.created", entityType: "career_event", entityId: spring.id, summary: "Spring Internship Fair 2026 created as DRAFT", actorEmail: admin.email, actorId: admin.id, createdAt: daysAgo(24) },
    { action: "event.published", entityType: "career_event", entityId: spring.id, summary: "Status set to PUBLISHED", actorEmail: admin.email, actorId: admin.id, createdAt: daysAgo(20) },
    { action: "report.exported", entityType: "report", entityId: "employer-engagement", summary: "Post-fair engagement export", actorEmail: admin.email, actorId: admin.id, createdAt: daysAgo(8) },
  ];
  await db.insert(auditLogs).values(auditSeed);

  console.log("\nSeed complete.\n");
  console.log("Demo accounts (password for all):", DEMO_PASSWORD);
  console.log("  Administrator  admin@careerservices.example.edu");
  console.log("  Coordinator    coordinator@careerservices.example.edu");
  console.log("  Volunteer      volunteer@careerservices.example.edu");

  const demoRecruiter = recruiterUsers.find((r) => annualEmployerIds.has(r.employerId))!;
  const [demoRecruiterUser] = await db
    .select({ email: users.email })
    .from(users)
    .where(sql`${users.id} = ${demoRecruiter.userId}`)
    .limit(1);
  console.log(`  Recruiter      ${demoRecruiterUser!.email}`);

  const demoStudent = annualAttendees[0]!;
  const [demoStudentUser] = await db
    .select({ email: users.email })
    .from(users)
    .where(sql`${users.id} = ${demoStudent.userId}`)
    .limit(1);
  console.log(`  Candidate      ${demoStudentUser!.email}  (code ${demoStudent.code})`);

  console.log("\nCodes you can try in recruiter lookup:");
  for (const s of annualAttendees.slice(0, 6)) console.log(`  ${s.code}  ${s.name}`);

  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
