import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_lawsuits_recruitment_status" AS ENUM('recruiting', 'recruitmentClosed', 'inProgress', 'concluded');
  CREATE TYPE "public"."enum_lawsuits_publication_status" AS ENUM('draft', 'published', 'private');
  CREATE TYPE "public"."enum_notices_publication_status" AS ENUM('draft', 'published', 'private');
  CREATE TYPE "public"."enum_faqs_publication_status" AS ENUM('draft', 'published', 'private');
  CREATE TYPE "public"."enum_popups_publication_status" AS ENUM('draft', 'published', 'private');
  CREATE TYPE "public"."enum_banners_position" AS ENUM('top', 'hero', 'bottom');
  CREATE TYPE "public"."enum_banners_publication_status" AS ENUM('draft', 'published', 'private');
  CREATE TYPE "public"."enum_audit_logs_action" AS ENUM('create', 'update');
  CREATE TABLE "users_sessions" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" varchar PRIMARY KEY NOT NULL,
      "created_at" timestamp(3) with time zone,
      "expires_at" timestamp(3) with time zone NOT NULL
  );

  CREATE TABLE "users" (
      "id" serial PRIMARY KEY NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "email" varchar NOT NULL,
      "reset_password_token" varchar,
      "reset_password_expiration" timestamp(3) with time zone,
      "salt" varchar,
      "hash" varchar,
      "reset_password_requested_at" timestamp(3) with time zone,
      "login_attempts" numeric DEFAULT 0,
      "lock_until" timestamp(3) with time zone
  );

  CREATE TABLE "lawsuits" (
      "id" serial PRIMARY KEY NOT NULL,
      "title" varchar NOT NULL,
      "slug" varchar NOT NULL,
      "summary" varchar,
      "recruitment_deadline" timestamp(3) with time zone,
      "recruitment_status" "enum_lawsuits_recruitment_status" DEFAULT 'recruiting' NOT NULL,
      "stage" numeric DEFAULT 1 NOT NULL,
      "content_blocks" jsonb DEFAULT '[]'::jsonb,
      "application_url" varchar,
      "show_c_t_a" boolean DEFAULT true,
      "cta_priority" numeric DEFAULT 0,
      "publication_status" "enum_lawsuits_publication_status" DEFAULT 'draft' NOT NULL,
      "published_at" timestamp(3) with time zone,
      "deleted_at" timestamp(3) with time zone,
      "audit_reason" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "notices" (
      "id" serial PRIMARY KEY NOT NULL,
      "title" varchar NOT NULL,
      "slug" varchar NOT NULL,
      "lawsuit_id" integer,
      "content_blocks" jsonb DEFAULT '[]'::jsonb,
      "publication_status" "enum_notices_publication_status" DEFAULT 'draft' NOT NULL,
      "published_at" timestamp(3) with time zone,
      "deleted_at" timestamp(3) with time zone,
      "audit_reason" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "faqs" (
      "id" serial PRIMARY KEY NOT NULL,
      "question" varchar NOT NULL,
      "answer" jsonb NOT NULL,
      "lawsuit_id" integer,
      "sort_order" numeric DEFAULT 0 NOT NULL,
      "publication_status" "enum_faqs_publication_status" DEFAULT 'draft' NOT NULL,
      "published_at" timestamp(3) with time zone,
      "deleted_at" timestamp(3) with time zone,
      "audit_reason" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "popups" (
      "id" serial PRIMARY KEY NOT NULL,
      "title" varchar NOT NULL,
      "body" varchar,
      "start_at" timestamp(3) with time zone NOT NULL,
      "end_at" timestamp(3) with time zone NOT NULL,
      "publication_status" "enum_popups_publication_status" DEFAULT 'draft' NOT NULL,
      "published_at" timestamp(3) with time zone,
      "deleted_at" timestamp(3) with time zone,
      "audit_reason" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "banners" (
      "id" serial PRIMARY KEY NOT NULL,
      "title" varchar NOT NULL,
      "body" varchar,
      "position" "enum_banners_position" NOT NULL,
      "sort_order" numeric DEFAULT 0 NOT NULL,
      "destination_url" varchar,
      "is_active" boolean DEFAULT true,
      "publication_status" "enum_banners_publication_status" DEFAULT 'draft' NOT NULL,
      "published_at" timestamp(3) with time zone,
      "deleted_at" timestamp(3) with time zone,
      "audit_reason" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "audit_logs" (
      "id" serial PRIMARY KEY NOT NULL,
      "resource" varchar NOT NULL,
      "resource_id" varchar NOT NULL,
      "action" "enum_audit_logs_action" NOT NULL,
      "actor_id" integer,
      "occurred_at" timestamp(3) with time zone NOT NULL,
      "reason" varchar,
      "before_data" jsonb,
      "after_data" jsonb,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "payload_kv" (
      "id" serial PRIMARY KEY NOT NULL,
      "key" varchar NOT NULL,
      "data" jsonb NOT NULL
  );

  CREATE TABLE "payload_locked_documents" (
      "id" serial PRIMARY KEY NOT NULL,
      "global_slug" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "payload_locked_documents_rels" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "users_id" integer,
      "lawsuits_id" integer,
      "notices_id" integer,
      "faqs_id" integer,
      "popups_id" integer,
      "banners_id" integer,
      "audit_logs_id" integer
  );

  CREATE TABLE "payload_preferences" (
      "id" serial PRIMARY KEY NOT NULL,
      "key" varchar,
      "value" jsonb,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "payload_preferences_rels" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "users_id" integer
  );

  CREATE TABLE "payload_migrations" (
      "id" serial PRIMARY KEY NOT NULL,
      "name" varchar,
      "batch" numeric,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "site_settings" (
      "id" serial PRIMARY KEY NOT NULL,
      "site_title" varchar DEFAULT '집단소송센터' NOT NULL,
      "contact_phone" varchar,
      "contact_email" varchar,
      "main_cta_enabled" boolean DEFAULT true,
      "main_cta_label" varchar DEFAULT '참여 신청하기',
      "main_cta_url" varchar,
      "banner_display_limit" numeric DEFAULT 3 NOT NULL,
      "updated_at" timestamp(3) with time zone,
      "created_at" timestamp(3) with time zone
  );

  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "notices" ADD CONSTRAINT "notices_lawsuit_id_lawsuits_id_fk" FOREIGN KEY ("lawsuit_id") REFERENCES "public"."lawsuits"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "faqs" ADD CONSTRAINT "faqs_lawsuit_id_lawsuits_id_fk" FOREIGN KEY ("lawsuit_id") REFERENCES "public"."lawsuits"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_lawsuits_fk" FOREIGN KEY ("lawsuits_id") REFERENCES "public"."lawsuits"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notices_fk" FOREIGN KEY ("notices_id") REFERENCES "public"."notices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_faqs_fk" FOREIGN KEY ("faqs_id") REFERENCES "public"."faqs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_popups_fk" FOREIGN KEY ("popups_id") REFERENCES "public"."popups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_banners_fk" FOREIGN KEY ("banners_id") REFERENCES "public"."banners"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_audit_logs_fk" FOREIGN KEY ("audit_logs_id") REFERENCES "public"."audit_logs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE INDEX "lawsuits_title_idx" ON "lawsuits" USING btree ("title");
  CREATE UNIQUE INDEX "lawsuits_slug_idx" ON "lawsuits" USING btree ("slug");
  CREATE INDEX "lawsuits_recruitment_status_idx" ON "lawsuits" USING btree ("recruitment_status");
  CREATE INDEX "lawsuits_publication_status_idx" ON "lawsuits" USING btree ("publication_status");
  CREATE INDEX "lawsuits_published_at_idx" ON "lawsuits" USING btree ("published_at");
  CREATE INDEX "lawsuits_deleted_at_idx" ON "lawsuits" USING btree ("deleted_at");
  CREATE INDEX "lawsuits_updated_at_idx" ON "lawsuits" USING btree ("updated_at");
  CREATE INDEX "lawsuits_created_at_idx" ON "lawsuits" USING btree ("created_at");
  CREATE INDEX "notices_title_idx" ON "notices" USING btree ("title");
  CREATE UNIQUE INDEX "notices_slug_idx" ON "notices" USING btree ("slug");
  CREATE INDEX "notices_lawsuit_idx" ON "notices" USING btree ("lawsuit_id");
  CREATE INDEX "notices_publication_status_idx" ON "notices" USING btree ("publication_status");
  CREATE INDEX "notices_published_at_idx" ON "notices" USING btree ("published_at");
  CREATE INDEX "notices_deleted_at_idx" ON "notices" USING btree ("deleted_at");
  CREATE INDEX "notices_updated_at_idx" ON "notices" USING btree ("updated_at");
  CREATE INDEX "notices_created_at_idx" ON "notices" USING btree ("created_at");
  CREATE INDEX "faqs_lawsuit_idx" ON "faqs" USING btree ("lawsuit_id");
  CREATE INDEX "faqs_sort_order_idx" ON "faqs" USING btree ("sort_order");
  CREATE INDEX "faqs_publication_status_idx" ON "faqs" USING btree ("publication_status");
  CREATE INDEX "faqs_published_at_idx" ON "faqs" USING btree ("published_at");
  CREATE INDEX "faqs_deleted_at_idx" ON "faqs" USING btree ("deleted_at");
  CREATE INDEX "faqs_updated_at_idx" ON "faqs" USING btree ("updated_at");
  CREATE INDEX "faqs_created_at_idx" ON "faqs" USING btree ("created_at");
  CREATE INDEX "popups_publication_status_idx" ON "popups" USING btree ("publication_status");
  CREATE INDEX "popups_published_at_idx" ON "popups" USING btree ("published_at");
  CREATE INDEX "popups_deleted_at_idx" ON "popups" USING btree ("deleted_at");
  CREATE INDEX "popups_updated_at_idx" ON "popups" USING btree ("updated_at");
  CREATE INDEX "popups_created_at_idx" ON "popups" USING btree ("created_at");
  CREATE INDEX "banners_sort_order_idx" ON "banners" USING btree ("sort_order");
  CREATE INDEX "banners_is_active_idx" ON "banners" USING btree ("is_active");
  CREATE INDEX "banners_publication_status_idx" ON "banners" USING btree ("publication_status");
  CREATE INDEX "banners_published_at_idx" ON "banners" USING btree ("published_at");
  CREATE INDEX "banners_deleted_at_idx" ON "banners" USING btree ("deleted_at");
  CREATE INDEX "banners_updated_at_idx" ON "banners" USING btree ("updated_at");
  CREATE INDEX "banners_created_at_idx" ON "banners" USING btree ("created_at");
  CREATE INDEX "audit_logs_resource_idx" ON "audit_logs" USING btree ("resource");
  CREATE INDEX "audit_logs_resource_id_idx" ON "audit_logs" USING btree ("resource_id");
  CREATE INDEX "audit_logs_actor_idx" ON "audit_logs" USING btree ("actor_id");
  CREATE INDEX "audit_logs_occurred_at_idx" ON "audit_logs" USING btree ("occurred_at");
  CREATE INDEX "audit_logs_updated_at_idx" ON "audit_logs" USING btree ("updated_at");
  CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs" USING btree ("created_at");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_lawsuits_id_idx" ON "payload_locked_documents_rels" USING btree ("lawsuits_id");
  CREATE INDEX "payload_locked_documents_rels_notices_id_idx" ON "payload_locked_documents_rels" USING btree ("notices_id");
  CREATE INDEX "payload_locked_documents_rels_faqs_id_idx" ON "payload_locked_documents_rels" USING btree ("faqs_id");
  CREATE INDEX "payload_locked_documents_rels_popups_id_idx" ON "payload_locked_documents_rels" USING btree ("popups_id");
  CREATE INDEX "payload_locked_documents_rels_banners_id_idx" ON "payload_locked_documents_rels" USING btree ("banners_id");
  CREATE INDEX "payload_locked_documents_rels_audit_logs_id_idx" ON "payload_locked_documents_rels" USING btree ("audit_logs_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");`)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "lawsuits" CASCADE;
  DROP TABLE "notices" CASCADE;
  DROP TABLE "faqs" CASCADE;
  DROP TABLE "popups" CASCADE;
  DROP TABLE "banners" CASCADE;
  DROP TABLE "audit_logs" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "site_settings" CASCADE;
  DROP TYPE "public"."enum_lawsuits_recruitment_status";
  DROP TYPE "public"."enum_lawsuits_publication_status";
  DROP TYPE "public"."enum_notices_publication_status";
  DROP TYPE "public"."enum_faqs_publication_status";
  DROP TYPE "public"."enum_popups_publication_status";
  DROP TYPE "public"."enum_banners_position";
  DROP TYPE "public"."enum_banners_publication_status";
  DROP TYPE "public"."enum_audit_logs_action";`)
}
