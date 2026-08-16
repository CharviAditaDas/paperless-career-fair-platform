/**
 * Paperless Career Fair Platform — relational schema (PostgreSQL).
 *
 * Design notes
 * - Every recruitment fact is modelled as (candidate x recruiter x employer x event).
 * - `candidate_code` carries a database-level UNIQUE constraint, not just app logic.
 * - Soft deletion (`deleted_at`) is used where history matters for analytics.
 * - Indexes target the two hot paths: candidate lookup by code, and event analytics.
 */
import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  varchar,
  customType,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

const bytea = customType<{ data: Buffer; default: false }>({
  dataType: () => "bytea",
});

/* -------------------------------------------------------------------------- */
/* Enums                                                                      */
/* -------------------------------------------------------------------------- */

export const roleEnum = pgEnum("role", [
  "STUDENT",
  "RECRUITER",
  "ADMIN",
  "COORDINATOR",
  "VOLUNTEER",
]);

export const interactionStatusEnum = pgEnum("interaction_status", [
  "VIEWED",
  "INTERESTED",
  "SHORTLISTED",
  "INTERVIEW",
  "FOLLOW_UP",
  "OFFER",
  "HIRED",
  "REJECTED",
]);

export const eventStatusEnum = pgEnum("event_status", ["DRAFT", "PUBLISHED", "ARCHIVED"]);

export const skillCategoryEnum = pgEnum("skill_category", [
  "TECHNICAL",
  "BUSINESS",
  "DESIGN",
  "LANGUAGE",
  "OTHER",
]);

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/* -------------------------------------------------------------------------- */
/* Identity                                                                   */
/* -------------------------------------------------------------------------- */

export const users = pgTable(
  "users",
  {
    id: id(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: roleEnum("role").notNull(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("users_email_key").on(t.email), index("users_role_idx").on(t.role)],
);

/* -------------------------------------------------------------------------- */
/* Candidates                                                                 */
/* -------------------------------------------------------------------------- */

export const studentProfiles = pgTable(
  "student_profiles",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Recruiter-facing identifier: 6 chars, unambiguous alphabet, random. */
    candidateCode: varchar("candidate_code", { length: 6 }).notNull(),
    phone: text("phone"),
    location: text("location"),
    headline: text("headline"),
    summary: text("summary"),
    university: text("university"),
    degree: text("degree"),
    program: text("program"),
    specialization: text("specialization"),
    graduationYear: integer("graduation_year"),
    cgpa: doublePrecision("cgpa"),
    linkedinUrl: text("linkedin_url"),
    githubUrl: text("github_url"),
    portfolioUrl: text("portfolio_url"),
    openToRelocate: boolean("open_to_relocate").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("student_profiles_user_id_key").on(t.userId),
    uniqueIndex("student_profiles_candidate_code_key").on(t.candidateCode),
    index("student_profiles_graduation_year_idx").on(t.graduationYear),
    index("student_profiles_program_idx").on(t.program),
  ],
);

export const skills = pgTable(
  "skills",
  {
    id: id(),
    name: text("name").notNull(),
    category: skillCategoryEnum("category").notNull().default("TECHNICAL"),
  },
  (t) => [uniqueIndex("skills_name_key").on(t.name), index("skills_category_idx").on(t.category)],
);

export const studentSkills = pgTable(
  "student_skills",
  {
    studentId: text("student_id")
      .notNull()
      .references(() => studentProfiles.id, { onDelete: "cascade" }),
    skillId: text("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.studentId, t.skillId] }),
    index("student_skills_skill_idx").on(t.skillId),
  ],
);

export const educations = pgTable(
  "educations",
  {
    id: id(),
    studentId: text("student_id")
      .notNull()
      .references(() => studentProfiles.id, { onDelete: "cascade" }),
    institution: text("institution").notNull(),
    degree: text("degree").notNull(),
    fieldOfStudy: text("field_of_study"),
    startYear: integer("start_year").notNull(),
    endYear: integer("end_year"),
    grade: text("grade"),
    createdAt: createdAt(),
  },
  (t) => [index("educations_student_idx").on(t.studentId)],
);

export const experiences = pgTable(
  "experiences",
  {
    id: id(),
    studentId: text("student_id")
      .notNull()
      .references(() => studentProfiles.id, { onDelete: "cascade" }),
    organisation: text("organisation").notNull(),
    title: text("title").notNull(),
    location: text("location"),
    startDate: timestamp("start_date", { withTimezone: true }).notNull(),
    endDate: timestamp("end_date", { withTimezone: true }),
    isCurrent: boolean("is_current").notNull().default(false),
    description: text("description"),
    createdAt: createdAt(),
  },
  (t) => [index("experiences_student_idx").on(t.studentId)],
);

export const projects = pgTable(
  "projects",
  {
    id: id(),
    studentId: text("student_id")
      .notNull()
      .references(() => studentProfiles.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    technologies: text("technologies").array().notNull().default(sql`ARRAY[]::text[]`),
    link: text("link"),
    createdAt: createdAt(),
  },
  (t) => [index("projects_student_idx").on(t.studentId)],
);

export const certifications = pgTable(
  "certifications",
  {
    id: id(),
    studentId: text("student_id")
      .notNull()
      .references(() => studentProfiles.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    issuer: text("issuer").notNull(),
    issuedOn: timestamp("issued_on", { withTimezone: true }),
    credentialUrl: text("credential_url"),
  },
  (t) => [index("certifications_student_idx").on(t.studentId)],
);

/**
 * Resume bytes are stored in Postgres so the app stays stateless and portable
 * across serverless hosts. To move to S3/R2, replace `data` with an object key
 * and swap the read in `/api/resumes/[id]`.
 */
export const resumes = pgTable(
  "resumes",
  {
    id: id(),
    studentId: text("student_id")
      .notNull()
      .references(() => studentProfiles.id, { onDelete: "cascade" }),
    filename: text("filename").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    data: bytea("data").notNull(),
    isCurrent: boolean("is_current").notNull().default(true),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("resumes_student_current_idx").on(t.studentId, t.isCurrent)],
);

/* -------------------------------------------------------------------------- */
/* Employers & recruiters                                                     */
/* -------------------------------------------------------------------------- */

export const employers = pgTable(
  "employers",
  {
    id: id(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    industry: text("industry").notNull(),
    website: text("website"),
    description: text("description"),
    headquarters: text("headquarters"),
    companySize: text("company_size"),
    contactEmail: text("contact_email"),
    contactPhone: text("contact_phone"),
    logoInitials: varchar("logo_initials", { length: 3 }),
    brandColor: varchar("brand_color", { length: 9 }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("employers_name_key").on(t.name),
    uniqueIndex("employers_slug_key").on(t.slug),
    index("employers_industry_idx").on(t.industry),
  ],
);

export const recruiterProfiles = pgTable(
  "recruiter_profiles",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    employerId: text("employer_id")
      .notNull()
      .references(() => employers.id, { onDelete: "cascade" }),
    title: text("title"),
    phone: text("phone"),
    isPrimary: boolean("is_primary").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("recruiter_profiles_user_id_key").on(t.userId),
    index("recruiter_profiles_employer_idx").on(t.employerId),
  ],
);

/* -------------------------------------------------------------------------- */
/* Events                                                                     */
/* -------------------------------------------------------------------------- */

export const careerEvents = pgTable(
  "career_events",
  {
    id: id(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    venue: text("venue").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    registrationOpensAt: timestamp("registration_opens_at", { withTimezone: true }).notNull(),
    registrationClosesAt: timestamp("registration_closes_at", { withTimezone: true }).notNull(),
    capacity: integer("capacity"),
    status: eventStatusEnum("status").notNull().default("DRAFT"),
    createdById: text("created_by_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("career_events_slug_key").on(t.slug),
    index("career_events_status_starts_idx").on(t.status, t.startsAt),
  ],
);

export const employerEvents = pgTable(
  "employer_events",
  {
    employerId: text("employer_id")
      .notNull()
      .references(() => employers.id, { onDelete: "cascade" }),
    eventId: text("event_id")
      .notNull()
      .references(() => careerEvents.id, { onDelete: "cascade" }),
    boothNumber: text("booth_number"),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.employerId, t.eventId] }),
    index("employer_events_event_idx").on(t.eventId),
  ],
);

export const recruiterEvents = pgTable(
  "recruiter_events",
  {
    recruiterId: text("recruiter_id")
      .notNull()
      .references(() => recruiterProfiles.id, { onDelete: "cascade" }),
    eventId: text("event_id")
      .notNull()
      .references(() => careerEvents.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.recruiterId, t.eventId] }),
    index("recruiter_events_event_idx").on(t.eventId),
  ],
);

export const eventRegistrations = pgTable(
  "event_registrations",
  {
    id: id(),
    studentId: text("student_id")
      .notNull()
      .references(() => studentProfiles.id, { onDelete: "cascade" }),
    eventId: text("event_id")
      .notNull()
      .references(() => careerEvents.id, { onDelete: "cascade" }),
    registeredAt: timestamp("registered_at", { withTimezone: true }).notNull().defaultNow(),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("event_registrations_student_event_key").on(t.studentId, t.eventId),
    index("event_registrations_event_idx").on(t.eventId, t.cancelledAt),
  ],
);

export const checkIns = pgTable(
  "check_ins",
  {
    id: id(),
    studentId: text("student_id")
      .notNull()
      .references(() => studentProfiles.id, { onDelete: "cascade" }),
    eventId: text("event_id")
      .notNull()
      .references(() => careerEvents.id, { onDelete: "cascade" }),
    checkedInAt: timestamp("checked_in_at", { withTimezone: true }).notNull().defaultNow(),
    operatorId: text("operator_id").references(() => users.id, { onDelete: "set null" }),
  },
  (t) => [
    uniqueIndex("check_ins_student_event_key").on(t.studentId, t.eventId),
    index("check_ins_event_idx").on(t.eventId, t.checkedInAt),
  ],
);

/* -------------------------------------------------------------------------- */
/* Recruitment activity                                                       */
/* -------------------------------------------------------------------------- */

/** One row per (candidate, recruiter, event). The spine of all analytics. */
export const candidateInteractions = pgTable(
  "candidate_interactions",
  {
    id: id(),
    studentId: text("student_id")
      .notNull()
      .references(() => studentProfiles.id, { onDelete: "cascade" }),
    recruiterId: text("recruiter_id")
      .notNull()
      .references(() => recruiterProfiles.id, { onDelete: "cascade" }),
    employerId: text("employer_id")
      .notNull()
      .references(() => employers.id, { onDelete: "cascade" }),
    eventId: text("event_id")
      .notNull()
      .references(() => careerEvents.id, { onDelete: "cascade" }),
    status: interactionStatusEnum("status").notNull().default("VIEWED"),
    isFavorite: boolean("is_favorite").notNull().default(false),
    viewCount: integer("view_count").notNull().default(1),
    firstViewedAt: timestamp("first_viewed_at", { withTimezone: true }).notNull().defaultNow(),
    lastInteractionAt: timestamp("last_interaction_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("candidate_interactions_unique").on(t.studentId, t.recruiterId, t.eventId),
    index("candidate_interactions_event_status_idx").on(t.eventId, t.status),
    index("candidate_interactions_employer_event_idx").on(t.employerId, t.eventId),
    index("candidate_interactions_recruiter_recent_idx").on(t.recruiterId, t.lastInteractionAt),
    index("candidate_interactions_student_idx").on(t.studentId),
    index("candidate_interactions_favorite_idx").on(t.recruiterId, t.isFavorite),
  ],
);

/** Private to the authoring recruiter's employer. Never surfaced to students. */
export const recruiterNotes = pgTable(
  "recruiter_notes",
  {
    id: id(),
    interactionId: text("interaction_id")
      .notNull()
      .references(() => candidateInteractions.id, { onDelete: "cascade" }),
    studentId: text("student_id")
      .notNull()
      .references(() => studentProfiles.id, { onDelete: "cascade" }),
    recruiterId: text("recruiter_id")
      .notNull()
      .references(() => recruiterProfiles.id, { onDelete: "cascade" }),
    employerId: text("employer_id")
      .notNull()
      .references(() => employers.id, { onDelete: "cascade" }),
    eventId: text("event_id")
      .notNull()
      .references(() => careerEvents.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("recruiter_notes_interaction_idx").on(t.interactionId, t.createdAt),
    index("recruiter_notes_employer_idx").on(t.employerId),
  ],
);

/* -------------------------------------------------------------------------- */
/* Governance                                                                 */
/* -------------------------------------------------------------------------- */

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: id(),
    actorId: text("actor_id").references(() => users.id, { onDelete: "set null" }),
    actorEmail: text("actor_email"),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    summary: text("summary"),
    ipAddress: text("ip_address"),
    createdAt: createdAt(),
  },
  (t) => [
    index("audit_logs_created_idx").on(t.createdAt),
    index("audit_logs_entity_idx").on(t.entityType, t.entityId),
    index("audit_logs_actor_idx").on(t.actorId),
  ],
);

/**
 * Backs rate limiting and enumeration detection for candidate lookup.
 * Database-backed so the limit holds across serverless instances.
 */
export const candidateLookupLogs = pgTable(
  "candidate_lookup_logs",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    code: varchar("code", { length: 6 }).notNull(),
    success: boolean("success").notNull(),
    ipAddress: text("ip_address"),
    createdAt: createdAt(),
  },
  (t) => [
    index("candidate_lookup_logs_user_time_idx").on(t.userId, t.createdAt),
    index("candidate_lookup_logs_time_idx").on(t.createdAt),
  ],
);

/* -------------------------------------------------------------------------- */
/* Relations                                                                  */
/* -------------------------------------------------------------------------- */

export const usersRelations = relations(users, ({ one }) => ({
  studentProfile: one(studentProfiles, {
    fields: [users.id],
    references: [studentProfiles.userId],
  }),
  recruiterProfile: one(recruiterProfiles, {
    fields: [users.id],
    references: [recruiterProfiles.userId],
  }),
}));

export const studentProfilesRelations = relations(studentProfiles, ({ one, many }) => ({
  user: one(users, { fields: [studentProfiles.userId], references: [users.id] }),
  skills: many(studentSkills),
  educations: many(educations),
  experiences: many(experiences),
  projects: many(projects),
  certifications: many(certifications),
  resumes: many(resumes),
  registrations: many(eventRegistrations),
  checkIns: many(checkIns),
  interactions: many(candidateInteractions),
}));

export const studentSkillsRelations = relations(studentSkills, ({ one }) => ({
  student: one(studentProfiles, {
    fields: [studentSkills.studentId],
    references: [studentProfiles.id],
  }),
  skill: one(skills, { fields: [studentSkills.skillId], references: [skills.id] }),
}));

export const skillsRelations = relations(skills, ({ many }) => ({
  students: many(studentSkills),
}));

export const educationsRelations = relations(educations, ({ one }) => ({
  student: one(studentProfiles, {
    fields: [educations.studentId],
    references: [studentProfiles.id],
  }),
}));

export const experiencesRelations = relations(experiences, ({ one }) => ({
  student: one(studentProfiles, {
    fields: [experiences.studentId],
    references: [studentProfiles.id],
  }),
}));

export const projectsRelations = relations(projects, ({ one }) => ({
  student: one(studentProfiles, {
    fields: [projects.studentId],
    references: [studentProfiles.id],
  }),
}));

export const certificationsRelations = relations(certifications, ({ one }) => ({
  student: one(studentProfiles, {
    fields: [certifications.studentId],
    references: [studentProfiles.id],
  }),
}));

export const resumesRelations = relations(resumes, ({ one }) => ({
  student: one(studentProfiles, {
    fields: [resumes.studentId],
    references: [studentProfiles.id],
  }),
}));

export const employersRelations = relations(employers, ({ many }) => ({
  recruiters: many(recruiterProfiles),
  events: many(employerEvents),
  interactions: many(candidateInteractions),
}));

export const recruiterProfilesRelations = relations(recruiterProfiles, ({ one, many }) => ({
  user: one(users, { fields: [recruiterProfiles.userId], references: [users.id] }),
  employer: one(employers, {
    fields: [recruiterProfiles.employerId],
    references: [employers.id],
  }),
  eventAssignments: many(recruiterEvents),
  interactions: many(candidateInteractions),
}));

export const careerEventsRelations = relations(careerEvents, ({ many }) => ({
  employers: many(employerEvents),
  recruiters: many(recruiterEvents),
  registrations: many(eventRegistrations),
  checkIns: many(checkIns),
  interactions: many(candidateInteractions),
}));

export const employerEventsRelations = relations(employerEvents, ({ one }) => ({
  employer: one(employers, { fields: [employerEvents.employerId], references: [employers.id] }),
  event: one(careerEvents, { fields: [employerEvents.eventId], references: [careerEvents.id] }),
}));

export const recruiterEventsRelations = relations(recruiterEvents, ({ one }) => ({
  recruiter: one(recruiterProfiles, {
    fields: [recruiterEvents.recruiterId],
    references: [recruiterProfiles.id],
  }),
  event: one(careerEvents, { fields: [recruiterEvents.eventId], references: [careerEvents.id] }),
}));

export const eventRegistrationsRelations = relations(eventRegistrations, ({ one }) => ({
  student: one(studentProfiles, {
    fields: [eventRegistrations.studentId],
    references: [studentProfiles.id],
  }),
  event: one(careerEvents, {
    fields: [eventRegistrations.eventId],
    references: [careerEvents.id],
  }),
}));

export const checkInsRelations = relations(checkIns, ({ one }) => ({
  student: one(studentProfiles, {
    fields: [checkIns.studentId],
    references: [studentProfiles.id],
  }),
  event: one(careerEvents, { fields: [checkIns.eventId], references: [careerEvents.id] }),
}));

export const candidateInteractionsRelations = relations(
  candidateInteractions,
  ({ one, many }) => ({
    student: one(studentProfiles, {
      fields: [candidateInteractions.studentId],
      references: [studentProfiles.id],
    }),
    recruiter: one(recruiterProfiles, {
      fields: [candidateInteractions.recruiterId],
      references: [recruiterProfiles.id],
    }),
    employer: one(employers, {
      fields: [candidateInteractions.employerId],
      references: [employers.id],
    }),
    event: one(careerEvents, {
      fields: [candidateInteractions.eventId],
      references: [careerEvents.id],
    }),
    notes: many(recruiterNotes),
  }),
);

export const recruiterNotesRelations = relations(recruiterNotes, ({ one }) => ({
  interaction: one(candidateInteractions, {
    fields: [recruiterNotes.interactionId],
    references: [candidateInteractions.id],
  }),
  recruiter: one(recruiterProfiles, {
    fields: [recruiterNotes.recruiterId],
    references: [recruiterProfiles.id],
  }),
  student: one(studentProfiles, {
    fields: [recruiterNotes.studentId],
    references: [studentProfiles.id],
  }),
}));

/* -------------------------------------------------------------------------- */
/* Inferred types                                                             */
/* -------------------------------------------------------------------------- */

export type Role = (typeof roleEnum.enumValues)[number];
export type InteractionStatus = (typeof interactionStatusEnum.enumValues)[number];
export type EventStatus = (typeof eventStatusEnum.enumValues)[number];
export type User = typeof users.$inferSelect;
export type StudentProfile = typeof studentProfiles.$inferSelect;
export type RecruiterProfile = typeof recruiterProfiles.$inferSelect;
export type Employer = typeof employers.$inferSelect;
export type CareerEvent = typeof careerEvents.$inferSelect;
export type CandidateInteraction = typeof candidateInteractions.$inferSelect;
export type RecruiterNote = typeof recruiterNotes.$inferSelect;
