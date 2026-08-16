CREATE TYPE "public"."event_status" AS ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED');--> statement-breakpoint
CREATE TYPE "public"."interaction_status" AS ENUM('VIEWED', 'INTERESTED', 'SHORTLISTED', 'INTERVIEW', 'FOLLOW_UP', 'OFFER', 'HIRED', 'REJECTED');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('STUDENT', 'RECRUITER', 'ADMIN', 'COORDINATOR', 'VOLUNTEER');--> statement-breakpoint
CREATE TYPE "public"."skill_category" AS ENUM('TECHNICAL', 'BUSINESS', 'DESIGN', 'LANGUAGE', 'OTHER');--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"actor_id" text,
	"actor_email" text,
	"action" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text,
	"summary" text,
	"ip_address" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "candidate_interactions" (
	"id" text PRIMARY KEY NOT NULL,
	"student_id" text NOT NULL,
	"recruiter_id" text NOT NULL,
	"employer_id" text NOT NULL,
	"event_id" text NOT NULL,
	"status" "interaction_status" DEFAULT 'VIEWED' NOT NULL,
	"is_favorite" boolean DEFAULT false NOT NULL,
	"view_count" integer DEFAULT 1 NOT NULL,
	"first_viewed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_interaction_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "candidate_lookup_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"code" varchar(6) NOT NULL,
	"success" boolean NOT NULL,
	"ip_address" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "career_events" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text,
	"venue" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"registration_opens_at" timestamp with time zone NOT NULL,
	"registration_closes_at" timestamp with time zone NOT NULL,
	"capacity" integer,
	"status" "event_status" DEFAULT 'DRAFT' NOT NULL,
	"created_by_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "certifications" (
	"id" text PRIMARY KEY NOT NULL,
	"student_id" text NOT NULL,
	"name" text NOT NULL,
	"issuer" text NOT NULL,
	"issued_on" timestamp with time zone,
	"credential_url" text
);
--> statement-breakpoint
CREATE TABLE "check_ins" (
	"id" text PRIMARY KEY NOT NULL,
	"student_id" text NOT NULL,
	"event_id" text NOT NULL,
	"checked_in_at" timestamp with time zone DEFAULT now() NOT NULL,
	"operator_id" text
);
--> statement-breakpoint
CREATE TABLE "educations" (
	"id" text PRIMARY KEY NOT NULL,
	"student_id" text NOT NULL,
	"institution" text NOT NULL,
	"degree" text NOT NULL,
	"field_of_study" text,
	"start_year" integer NOT NULL,
	"end_year" integer,
	"grade" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "employer_events" (
	"employer_id" text NOT NULL,
	"event_id" text NOT NULL,
	"booth_number" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "employer_events_employer_id_event_id_pk" PRIMARY KEY("employer_id","event_id")
);
--> statement-breakpoint
CREATE TABLE "employers" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"industry" text NOT NULL,
	"website" text,
	"description" text,
	"headquarters" text,
	"company_size" text,
	"contact_email" text,
	"contact_phone" text,
	"logo_initials" varchar(3),
	"brand_color" varchar(9),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "event_registrations" (
	"id" text PRIMARY KEY NOT NULL,
	"student_id" text NOT NULL,
	"event_id" text NOT NULL,
	"registered_at" timestamp with time zone DEFAULT now() NOT NULL,
	"cancelled_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "experiences" (
	"id" text PRIMARY KEY NOT NULL,
	"student_id" text NOT NULL,
	"organisation" text NOT NULL,
	"title" text NOT NULL,
	"location" text,
	"start_date" timestamp with time zone NOT NULL,
	"end_date" timestamp with time zone,
	"is_current" boolean DEFAULT false NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" text PRIMARY KEY NOT NULL,
	"student_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"technologies" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"link" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recruiter_events" (
	"recruiter_id" text NOT NULL,
	"event_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recruiter_events_recruiter_id_event_id_pk" PRIMARY KEY("recruiter_id","event_id")
);
--> statement-breakpoint
CREATE TABLE "recruiter_notes" (
	"id" text PRIMARY KEY NOT NULL,
	"interaction_id" text NOT NULL,
	"student_id" text NOT NULL,
	"recruiter_id" text NOT NULL,
	"employer_id" text NOT NULL,
	"event_id" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "recruiter_profiles" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"employer_id" text NOT NULL,
	"title" text,
	"phone" text,
	"is_primary" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "resumes" (
	"id" text PRIMARY KEY NOT NULL,
	"student_id" text NOT NULL,
	"filename" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"data" "bytea" NOT NULL,
	"is_current" boolean DEFAULT true NOT NULL,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "skills" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"category" "skill_category" DEFAULT 'TECHNICAL' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "student_profiles" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"candidate_code" varchar(6) NOT NULL,
	"phone" text,
	"location" text,
	"headline" text,
	"summary" text,
	"university" text,
	"degree" text,
	"program" text,
	"specialization" text,
	"graduation_year" integer,
	"cgpa" double precision,
	"linkedin_url" text,
	"github_url" text,
	"portfolio_url" text,
	"open_to_relocate" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "student_skills" (
	"student_id" text NOT NULL,
	"skill_id" text NOT NULL,
	CONSTRAINT "student_skills_student_id_skill_id_pk" PRIMARY KEY("student_id","skill_id")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" "role" NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"last_login_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "candidate_interactions" ADD CONSTRAINT "candidate_interactions_student_id_student_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "candidate_interactions" ADD CONSTRAINT "candidate_interactions_recruiter_id_recruiter_profiles_id_fk" FOREIGN KEY ("recruiter_id") REFERENCES "public"."recruiter_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "candidate_interactions" ADD CONSTRAINT "candidate_interactions_employer_id_employers_id_fk" FOREIGN KEY ("employer_id") REFERENCES "public"."employers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "candidate_interactions" ADD CONSTRAINT "candidate_interactions_event_id_career_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."career_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "candidate_lookup_logs" ADD CONSTRAINT "candidate_lookup_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_events" ADD CONSTRAINT "career_events_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "certifications" ADD CONSTRAINT "certifications_student_id_student_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "check_ins" ADD CONSTRAINT "check_ins_student_id_student_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "check_ins" ADD CONSTRAINT "check_ins_event_id_career_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."career_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "check_ins" ADD CONSTRAINT "check_ins_operator_id_users_id_fk" FOREIGN KEY ("operator_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "educations" ADD CONSTRAINT "educations_student_id_student_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "employer_events" ADD CONSTRAINT "employer_events_employer_id_employers_id_fk" FOREIGN KEY ("employer_id") REFERENCES "public"."employers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "employer_events" ADD CONSTRAINT "employer_events_event_id_career_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."career_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_student_id_student_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_event_id_career_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."career_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiences" ADD CONSTRAINT "experiences_student_id_student_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_student_id_student_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recruiter_events" ADD CONSTRAINT "recruiter_events_recruiter_id_recruiter_profiles_id_fk" FOREIGN KEY ("recruiter_id") REFERENCES "public"."recruiter_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recruiter_events" ADD CONSTRAINT "recruiter_events_event_id_career_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."career_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recruiter_notes" ADD CONSTRAINT "recruiter_notes_interaction_id_candidate_interactions_id_fk" FOREIGN KEY ("interaction_id") REFERENCES "public"."candidate_interactions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recruiter_notes" ADD CONSTRAINT "recruiter_notes_student_id_student_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recruiter_notes" ADD CONSTRAINT "recruiter_notes_recruiter_id_recruiter_profiles_id_fk" FOREIGN KEY ("recruiter_id") REFERENCES "public"."recruiter_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recruiter_notes" ADD CONSTRAINT "recruiter_notes_employer_id_employers_id_fk" FOREIGN KEY ("employer_id") REFERENCES "public"."employers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recruiter_notes" ADD CONSTRAINT "recruiter_notes_event_id_career_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."career_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recruiter_profiles" ADD CONSTRAINT "recruiter_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recruiter_profiles" ADD CONSTRAINT "recruiter_profiles_employer_id_employers_id_fk" FOREIGN KEY ("employer_id") REFERENCES "public"."employers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resumes" ADD CONSTRAINT "resumes_student_id_student_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_skills" ADD CONSTRAINT "student_skills_student_id_student_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_skills" ADD CONSTRAINT "student_skills_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_logs_created_idx" ON "audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "audit_logs_entity_idx" ON "audit_logs" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "audit_logs_actor_idx" ON "audit_logs" USING btree ("actor_id");--> statement-breakpoint
CREATE UNIQUE INDEX "candidate_interactions_unique" ON "candidate_interactions" USING btree ("student_id","recruiter_id","event_id");--> statement-breakpoint
CREATE INDEX "candidate_interactions_event_status_idx" ON "candidate_interactions" USING btree ("event_id","status");--> statement-breakpoint
CREATE INDEX "candidate_interactions_employer_event_idx" ON "candidate_interactions" USING btree ("employer_id","event_id");--> statement-breakpoint
CREATE INDEX "candidate_interactions_recruiter_recent_idx" ON "candidate_interactions" USING btree ("recruiter_id","last_interaction_at");--> statement-breakpoint
CREATE INDEX "candidate_interactions_student_idx" ON "candidate_interactions" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "candidate_interactions_favorite_idx" ON "candidate_interactions" USING btree ("recruiter_id","is_favorite");--> statement-breakpoint
CREATE INDEX "candidate_lookup_logs_user_time_idx" ON "candidate_lookup_logs" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "candidate_lookup_logs_time_idx" ON "candidate_lookup_logs" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "career_events_slug_key" ON "career_events" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "career_events_status_starts_idx" ON "career_events" USING btree ("status","starts_at");--> statement-breakpoint
CREATE INDEX "certifications_student_idx" ON "certifications" USING btree ("student_id");--> statement-breakpoint
CREATE UNIQUE INDEX "check_ins_student_event_key" ON "check_ins" USING btree ("student_id","event_id");--> statement-breakpoint
CREATE INDEX "check_ins_event_idx" ON "check_ins" USING btree ("event_id","checked_in_at");--> statement-breakpoint
CREATE INDEX "educations_student_idx" ON "educations" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "employer_events_event_idx" ON "employer_events" USING btree ("event_id");--> statement-breakpoint
CREATE UNIQUE INDEX "employers_name_key" ON "employers" USING btree ("name");--> statement-breakpoint
CREATE UNIQUE INDEX "employers_slug_key" ON "employers" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "employers_industry_idx" ON "employers" USING btree ("industry");--> statement-breakpoint
CREATE UNIQUE INDEX "event_registrations_student_event_key" ON "event_registrations" USING btree ("student_id","event_id");--> statement-breakpoint
CREATE INDEX "event_registrations_event_idx" ON "event_registrations" USING btree ("event_id","cancelled_at");--> statement-breakpoint
CREATE INDEX "experiences_student_idx" ON "experiences" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "projects_student_idx" ON "projects" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "recruiter_events_event_idx" ON "recruiter_events" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "recruiter_notes_interaction_idx" ON "recruiter_notes" USING btree ("interaction_id","created_at");--> statement-breakpoint
CREATE INDEX "recruiter_notes_employer_idx" ON "recruiter_notes" USING btree ("employer_id");--> statement-breakpoint
CREATE UNIQUE INDEX "recruiter_profiles_user_id_key" ON "recruiter_profiles" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "recruiter_profiles_employer_idx" ON "recruiter_profiles" USING btree ("employer_id");--> statement-breakpoint
CREATE INDEX "resumes_student_current_idx" ON "resumes" USING btree ("student_id","is_current");--> statement-breakpoint
CREATE UNIQUE INDEX "skills_name_key" ON "skills" USING btree ("name");--> statement-breakpoint
CREATE INDEX "skills_category_idx" ON "skills" USING btree ("category");--> statement-breakpoint
CREATE UNIQUE INDEX "student_profiles_user_id_key" ON "student_profiles" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "student_profiles_candidate_code_key" ON "student_profiles" USING btree ("candidate_code");--> statement-breakpoint
CREATE INDEX "student_profiles_graduation_year_idx" ON "student_profiles" USING btree ("graduation_year");--> statement-breakpoint
CREATE INDEX "student_profiles_program_idx" ON "student_profiles" USING btree ("program");--> statement-breakpoint
CREATE INDEX "student_skills_skill_idx" ON "student_skills" USING btree ("skill_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_key" ON "users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "users_role_idx" ON "users" USING btree ("role");