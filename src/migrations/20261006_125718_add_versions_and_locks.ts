import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_lawsuits_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__lawsuits_v_version_category" AS ENUM('securities', 'derivative', 'consumer', 'privacy', 'etc');
  CREATE TYPE "public"."enum__lawsuits_v_version_recruitment_status" AS ENUM('recruiting', 'recruitmentClosed', 'inProgress', 'concluded');
  CREATE TYPE "public"."enum__lawsuits_v_version_publication_status" AS ENUM('draft', 'published', 'private');
  CREATE TYPE "public"."enum__lawsuits_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_notices_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__notices_v_version_publication_status" AS ENUM('draft', 'published', 'private');
  CREATE TYPE "public"."enum__notices_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_faqs_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__faqs_v_version_publication_status" AS ENUM('draft', 'published', 'private');
  CREATE TYPE "public"."enum__faqs_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_popups_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__popups_v_version_publication_status" AS ENUM('draft', 'published', 'private');
  CREATE TYPE "public"."enum__popups_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_banners_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__banners_v_version_position" AS ENUM('top', 'hero', 'bottom');
  CREATE TYPE "public"."enum__banners_v_version_publication_status" AS ENUM('draft', 'published', 'private');
  CREATE TYPE "public"."enum__banners_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "_lawsuits_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_category" "enum__lawsuits_v_version_category",
  	"version_summary" varchar,
  	"version_featured_image_id" integer,
  	"version_recruitment_start" timestamp(3) with time zone,
  	"version_recruitment_deadline" timestamp(3) with time zone,
  	"version_recruitment_status" "enum__lawsuits_v_version_recruitment_status" DEFAULT 'recruiting',
  	"version_stage" numeric DEFAULT 1,
  	"version_content_blocks" jsonb,
  	"version_application_url" varchar,
  	"version_show_c_t_a" boolean DEFAULT true,
  	"version_cta_priority" numeric DEFAULT 0,
  	"version_publication_status" "enum__lawsuits_v_version_publication_status" DEFAULT 'draft',
  	"version_published_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version_deleted_by_id" integer,
  	"version_audit_reason" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__lawsuits_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_lawsuits_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "_notices_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_case_number" varchar,
  	"version_featured_image_id" integer,
  	"version_lawsuit_id" integer,
  	"version_content_blocks" jsonb,
  	"version_publication_status" "enum__notices_v_version_publication_status" DEFAULT 'draft',
  	"version_published_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version_deleted_by_id" integer,
  	"version_audit_reason" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__notices_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_notices_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "_faqs_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_question" varchar,
  	"version_answer" jsonb,
  	"version_lawsuit_id" integer,
  	"version_sort_order" numeric DEFAULT 0,
  	"version_publication_status" "enum__faqs_v_version_publication_status" DEFAULT 'draft',
  	"version_published_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version_deleted_by_id" integer,
  	"version_audit_reason" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__faqs_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_faqs_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "_popups_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_body" varchar,
  	"version_image_id" integer,
  	"version_start_at" timestamp(3) with time zone,
  	"version_end_at" timestamp(3) with time zone,
  	"version_publication_status" "enum__popups_v_version_publication_status" DEFAULT 'draft',
  	"version_published_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version_deleted_by_id" integer,
  	"version_audit_reason" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__popups_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_banners_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_body" varchar,
  	"version_image_id" integer,
  	"version_position" "enum__banners_v_version_position",
  	"version_sort_order" numeric DEFAULT 0,
  	"version_destination_url" varchar,
  	"version_is_active" boolean DEFAULT true,
  	"version_publication_status" "enum__banners_v_version_publication_status" DEFAULT 'draft',
  	"version_published_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version_deleted_by_id" integer,
  	"version_audit_reason" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__banners_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  ALTER TABLE "lawsuits" ALTER COLUMN "title" DROP NOT NULL;
  ALTER TABLE "lawsuits" ALTER COLUMN "slug" DROP NOT NULL;
  ALTER TABLE "lawsuits" ALTER COLUMN "category" DROP NOT NULL;
  ALTER TABLE "lawsuits" ALTER COLUMN "recruitment_status" DROP NOT NULL;
  ALTER TABLE "lawsuits" ALTER COLUMN "stage" DROP NOT NULL;
  ALTER TABLE "lawsuits" ALTER COLUMN "publication_status" DROP NOT NULL;
  ALTER TABLE "notices" ALTER COLUMN "title" DROP NOT NULL;
  ALTER TABLE "notices" ALTER COLUMN "slug" DROP NOT NULL;
  ALTER TABLE "notices" ALTER COLUMN "lawsuit_id" DROP NOT NULL;
  ALTER TABLE "notices" ALTER COLUMN "publication_status" DROP NOT NULL;
  ALTER TABLE "faqs" ALTER COLUMN "question" DROP NOT NULL;
  ALTER TABLE "faqs" ALTER COLUMN "answer" DROP NOT NULL;
  ALTER TABLE "faqs" ALTER COLUMN "sort_order" DROP NOT NULL;
  ALTER TABLE "faqs" ALTER COLUMN "publication_status" DROP NOT NULL;
  ALTER TABLE "popups" ALTER COLUMN "title" DROP NOT NULL;
  ALTER TABLE "popups" ALTER COLUMN "start_at" DROP NOT NULL;
  ALTER TABLE "popups" ALTER COLUMN "end_at" DROP NOT NULL;
  ALTER TABLE "popups" ALTER COLUMN "publication_status" DROP NOT NULL;
  ALTER TABLE "banners" ALTER COLUMN "title" DROP NOT NULL;
  ALTER TABLE "banners" ALTER COLUMN "position" DROP NOT NULL;
  ALTER TABLE "banners" ALTER COLUMN "sort_order" DROP NOT NULL;
  ALTER TABLE "banners" ALTER COLUMN "publication_status" DROP NOT NULL;
  ALTER TABLE "lawsuits" ADD COLUMN "_status" "enum_lawsuits_status" DEFAULT 'draft';
  ALTER TABLE "notices" ADD COLUMN "_status" "enum_notices_status" DEFAULT 'draft';
  ALTER TABLE "faqs" ADD COLUMN "_status" "enum_faqs_status" DEFAULT 'draft';
  ALTER TABLE "popups" ADD COLUMN "_status" "enum_popups_status" DEFAULT 'draft';
  ALTER TABLE "banners" ADD COLUMN "_status" "enum_banners_status" DEFAULT 'draft';
  UPDATE "lawsuits" SET "_status" = 'published' WHERE "publication_status" = 'published';
  UPDATE "notices" SET "_status" = 'published' WHERE "publication_status" = 'published';
  UPDATE "faqs" SET "_status" = 'published' WHERE "publication_status" = 'published';
  UPDATE "popups" SET "_status" = 'published' WHERE "publication_status" = 'published';
  UPDATE "banners" SET "_status" = 'published' WHERE "publication_status" = 'published';
  ALTER TABLE "_lawsuits_v" ADD CONSTRAINT "_lawsuits_v_parent_id_lawsuits_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."lawsuits"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_lawsuits_v" ADD CONSTRAINT "_lawsuits_v_version_featured_image_id_media_id_fk" FOREIGN KEY ("version_featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_lawsuits_v" ADD CONSTRAINT "_lawsuits_v_version_deleted_by_id_users_id_fk" FOREIGN KEY ("version_deleted_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_lawsuits_v_rels" ADD CONSTRAINT "_lawsuits_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_lawsuits_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_lawsuits_v_rels" ADD CONSTRAINT "_lawsuits_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_notices_v" ADD CONSTRAINT "_notices_v_parent_id_notices_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."notices"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_notices_v" ADD CONSTRAINT "_notices_v_version_featured_image_id_media_id_fk" FOREIGN KEY ("version_featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_notices_v" ADD CONSTRAINT "_notices_v_version_lawsuit_id_lawsuits_id_fk" FOREIGN KEY ("version_lawsuit_id") REFERENCES "public"."lawsuits"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_notices_v" ADD CONSTRAINT "_notices_v_version_deleted_by_id_users_id_fk" FOREIGN KEY ("version_deleted_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_notices_v_rels" ADD CONSTRAINT "_notices_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_notices_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_notices_v_rels" ADD CONSTRAINT "_notices_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_faqs_v" ADD CONSTRAINT "_faqs_v_parent_id_faqs_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."faqs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_faqs_v" ADD CONSTRAINT "_faqs_v_version_lawsuit_id_lawsuits_id_fk" FOREIGN KEY ("version_lawsuit_id") REFERENCES "public"."lawsuits"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_faqs_v" ADD CONSTRAINT "_faqs_v_version_deleted_by_id_users_id_fk" FOREIGN KEY ("version_deleted_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_faqs_v_rels" ADD CONSTRAINT "_faqs_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_faqs_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_faqs_v_rels" ADD CONSTRAINT "_faqs_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_popups_v" ADD CONSTRAINT "_popups_v_parent_id_popups_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."popups"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_popups_v" ADD CONSTRAINT "_popups_v_version_image_id_media_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_popups_v" ADD CONSTRAINT "_popups_v_version_deleted_by_id_users_id_fk" FOREIGN KEY ("version_deleted_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_banners_v" ADD CONSTRAINT "_banners_v_parent_id_banners_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."banners"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_banners_v" ADD CONSTRAINT "_banners_v_version_image_id_media_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_banners_v" ADD CONSTRAINT "_banners_v_version_deleted_by_id_users_id_fk" FOREIGN KEY ("version_deleted_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "_lawsuits_v_parent_idx" ON "_lawsuits_v" USING btree ("parent_id");
  CREATE INDEX "_lawsuits_v_version_version_title_idx" ON "_lawsuits_v" USING btree ("version_title");
  CREATE INDEX "_lawsuits_v_version_version_slug_idx" ON "_lawsuits_v" USING btree ("version_slug");
  CREATE INDEX "_lawsuits_v_version_version_category_idx" ON "_lawsuits_v" USING btree ("version_category");
  CREATE INDEX "_lawsuits_v_version_version_featured_image_idx" ON "_lawsuits_v" USING btree ("version_featured_image_id");
  CREATE INDEX "_lawsuits_v_version_version_recruitment_status_idx" ON "_lawsuits_v" USING btree ("version_recruitment_status");
  CREATE INDEX "_lawsuits_v_version_version_publication_status_idx" ON "_lawsuits_v" USING btree ("version_publication_status");
  CREATE INDEX "_lawsuits_v_version_version_published_at_idx" ON "_lawsuits_v" USING btree ("version_published_at");
  CREATE INDEX "_lawsuits_v_version_version_deleted_at_idx" ON "_lawsuits_v" USING btree ("version_deleted_at");
  CREATE INDEX "_lawsuits_v_version_version_deleted_by_idx" ON "_lawsuits_v" USING btree ("version_deleted_by_id");
  CREATE INDEX "_lawsuits_v_version_version_updated_at_idx" ON "_lawsuits_v" USING btree ("version_updated_at");
  CREATE INDEX "_lawsuits_v_version_version_created_at_idx" ON "_lawsuits_v" USING btree ("version_created_at");
  CREATE INDEX "_lawsuits_v_version_version__status_idx" ON "_lawsuits_v" USING btree ("version__status");
  CREATE INDEX "_lawsuits_v_created_at_idx" ON "_lawsuits_v" USING btree ("created_at");
  CREATE INDEX "_lawsuits_v_updated_at_idx" ON "_lawsuits_v" USING btree ("updated_at");
  CREATE INDEX "_lawsuits_v_latest_idx" ON "_lawsuits_v" USING btree ("latest");
  CREATE INDEX "_lawsuits_v_autosave_idx" ON "_lawsuits_v" USING btree ("autosave");
  CREATE INDEX "_lawsuits_v_rels_order_idx" ON "_lawsuits_v_rels" USING btree ("order");
  CREATE INDEX "_lawsuits_v_rels_parent_idx" ON "_lawsuits_v_rels" USING btree ("parent_id");
  CREATE INDEX "_lawsuits_v_rels_path_idx" ON "_lawsuits_v_rels" USING btree ("path");
  CREATE INDEX "_lawsuits_v_rels_media_id_idx" ON "_lawsuits_v_rels" USING btree ("media_id");
  CREATE INDEX "_notices_v_parent_idx" ON "_notices_v" USING btree ("parent_id");
  CREATE INDEX "_notices_v_version_version_title_idx" ON "_notices_v" USING btree ("version_title");
  CREATE INDEX "_notices_v_version_version_slug_idx" ON "_notices_v" USING btree ("version_slug");
  CREATE INDEX "_notices_v_version_version_case_number_idx" ON "_notices_v" USING btree ("version_case_number");
  CREATE INDEX "_notices_v_version_version_featured_image_idx" ON "_notices_v" USING btree ("version_featured_image_id");
  CREATE INDEX "_notices_v_version_version_lawsuit_idx" ON "_notices_v" USING btree ("version_lawsuit_id");
  CREATE INDEX "_notices_v_version_version_publication_status_idx" ON "_notices_v" USING btree ("version_publication_status");
  CREATE INDEX "_notices_v_version_version_published_at_idx" ON "_notices_v" USING btree ("version_published_at");
  CREATE INDEX "_notices_v_version_version_deleted_at_idx" ON "_notices_v" USING btree ("version_deleted_at");
  CREATE INDEX "_notices_v_version_version_deleted_by_idx" ON "_notices_v" USING btree ("version_deleted_by_id");
  CREATE INDEX "_notices_v_version_version_updated_at_idx" ON "_notices_v" USING btree ("version_updated_at");
  CREATE INDEX "_notices_v_version_version_created_at_idx" ON "_notices_v" USING btree ("version_created_at");
  CREATE INDEX "_notices_v_version_version__status_idx" ON "_notices_v" USING btree ("version__status");
  CREATE INDEX "_notices_v_created_at_idx" ON "_notices_v" USING btree ("created_at");
  CREATE INDEX "_notices_v_updated_at_idx" ON "_notices_v" USING btree ("updated_at");
  CREATE INDEX "_notices_v_latest_idx" ON "_notices_v" USING btree ("latest");
  CREATE INDEX "_notices_v_autosave_idx" ON "_notices_v" USING btree ("autosave");
  CREATE INDEX "_notices_v_rels_order_idx" ON "_notices_v_rels" USING btree ("order");
  CREATE INDEX "_notices_v_rels_parent_idx" ON "_notices_v_rels" USING btree ("parent_id");
  CREATE INDEX "_notices_v_rels_path_idx" ON "_notices_v_rels" USING btree ("path");
  CREATE INDEX "_notices_v_rels_media_id_idx" ON "_notices_v_rels" USING btree ("media_id");
  CREATE INDEX "_faqs_v_parent_idx" ON "_faqs_v" USING btree ("parent_id");
  CREATE INDEX "_faqs_v_version_version_lawsuit_idx" ON "_faqs_v" USING btree ("version_lawsuit_id");
  CREATE INDEX "_faqs_v_version_version_sort_order_idx" ON "_faqs_v" USING btree ("version_sort_order");
  CREATE INDEX "_faqs_v_version_version_publication_status_idx" ON "_faqs_v" USING btree ("version_publication_status");
  CREATE INDEX "_faqs_v_version_version_published_at_idx" ON "_faqs_v" USING btree ("version_published_at");
  CREATE INDEX "_faqs_v_version_version_deleted_at_idx" ON "_faqs_v" USING btree ("version_deleted_at");
  CREATE INDEX "_faqs_v_version_version_deleted_by_idx" ON "_faqs_v" USING btree ("version_deleted_by_id");
  CREATE INDEX "_faqs_v_version_version_updated_at_idx" ON "_faqs_v" USING btree ("version_updated_at");
  CREATE INDEX "_faqs_v_version_version_created_at_idx" ON "_faqs_v" USING btree ("version_created_at");
  CREATE INDEX "_faqs_v_version_version__status_idx" ON "_faqs_v" USING btree ("version__status");
  CREATE INDEX "_faqs_v_created_at_idx" ON "_faqs_v" USING btree ("created_at");
  CREATE INDEX "_faqs_v_updated_at_idx" ON "_faqs_v" USING btree ("updated_at");
  CREATE INDEX "_faqs_v_latest_idx" ON "_faqs_v" USING btree ("latest");
  CREATE INDEX "_faqs_v_autosave_idx" ON "_faqs_v" USING btree ("autosave");
  CREATE INDEX "_faqs_v_rels_order_idx" ON "_faqs_v_rels" USING btree ("order");
  CREATE INDEX "_faqs_v_rels_parent_idx" ON "_faqs_v_rels" USING btree ("parent_id");
  CREATE INDEX "_faqs_v_rels_path_idx" ON "_faqs_v_rels" USING btree ("path");
  CREATE INDEX "_faqs_v_rels_media_id_idx" ON "_faqs_v_rels" USING btree ("media_id");
  CREATE INDEX "_popups_v_parent_idx" ON "_popups_v" USING btree ("parent_id");
  CREATE INDEX "_popups_v_version_version_image_idx" ON "_popups_v" USING btree ("version_image_id");
  CREATE INDEX "_popups_v_version_version_publication_status_idx" ON "_popups_v" USING btree ("version_publication_status");
  CREATE INDEX "_popups_v_version_version_published_at_idx" ON "_popups_v" USING btree ("version_published_at");
  CREATE INDEX "_popups_v_version_version_deleted_at_idx" ON "_popups_v" USING btree ("version_deleted_at");
  CREATE INDEX "_popups_v_version_version_deleted_by_idx" ON "_popups_v" USING btree ("version_deleted_by_id");
  CREATE INDEX "_popups_v_version_version_updated_at_idx" ON "_popups_v" USING btree ("version_updated_at");
  CREATE INDEX "_popups_v_version_version_created_at_idx" ON "_popups_v" USING btree ("version_created_at");
  CREATE INDEX "_popups_v_version_version__status_idx" ON "_popups_v" USING btree ("version__status");
  CREATE INDEX "_popups_v_created_at_idx" ON "_popups_v" USING btree ("created_at");
  CREATE INDEX "_popups_v_updated_at_idx" ON "_popups_v" USING btree ("updated_at");
  CREATE INDEX "_popups_v_latest_idx" ON "_popups_v" USING btree ("latest");
  CREATE INDEX "_popups_v_autosave_idx" ON "_popups_v" USING btree ("autosave");
  CREATE INDEX "_banners_v_parent_idx" ON "_banners_v" USING btree ("parent_id");
  CREATE INDEX "_banners_v_version_version_image_idx" ON "_banners_v" USING btree ("version_image_id");
  CREATE INDEX "_banners_v_version_version_sort_order_idx" ON "_banners_v" USING btree ("version_sort_order");
  CREATE INDEX "_banners_v_version_version_is_active_idx" ON "_banners_v" USING btree ("version_is_active");
  CREATE INDEX "_banners_v_version_version_publication_status_idx" ON "_banners_v" USING btree ("version_publication_status");
  CREATE INDEX "_banners_v_version_version_published_at_idx" ON "_banners_v" USING btree ("version_published_at");
  CREATE INDEX "_banners_v_version_version_deleted_at_idx" ON "_banners_v" USING btree ("version_deleted_at");
  CREATE INDEX "_banners_v_version_version_deleted_by_idx" ON "_banners_v" USING btree ("version_deleted_by_id");
  CREATE INDEX "_banners_v_version_version_updated_at_idx" ON "_banners_v" USING btree ("version_updated_at");
  CREATE INDEX "_banners_v_version_version_created_at_idx" ON "_banners_v" USING btree ("version_created_at");
  CREATE INDEX "_banners_v_version_version__status_idx" ON "_banners_v" USING btree ("version__status");
  CREATE INDEX "_banners_v_created_at_idx" ON "_banners_v" USING btree ("created_at");
  CREATE INDEX "_banners_v_updated_at_idx" ON "_banners_v" USING btree ("updated_at");
  CREATE INDEX "_banners_v_latest_idx" ON "_banners_v" USING btree ("latest");
  CREATE INDEX "_banners_v_autosave_idx" ON "_banners_v" USING btree ("autosave");
  CREATE INDEX "lawsuits__status_idx" ON "lawsuits" USING btree ("_status");
  CREATE INDEX "notices__status_idx" ON "notices" USING btree ("_status");
  CREATE INDEX "faqs__status_idx" ON "faqs" USING btree ("_status");
  CREATE INDEX "popups__status_idx" ON "popups" USING btree ("_status");
  CREATE INDEX "banners__status_idx" ON "banners" USING btree ("_status");`)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "_lawsuits_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_lawsuits_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_notices_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_notices_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_faqs_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_faqs_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_popups_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_banners_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "_lawsuits_v" CASCADE;
  DROP TABLE "_lawsuits_v_rels" CASCADE;
  DROP TABLE "_notices_v" CASCADE;
  DROP TABLE "_notices_v_rels" CASCADE;
  DROP TABLE "_faqs_v" CASCADE;
  DROP TABLE "_faqs_v_rels" CASCADE;
  DROP TABLE "_popups_v" CASCADE;
  DROP TABLE "_banners_v" CASCADE;
  DROP INDEX "lawsuits__status_idx";
  DROP INDEX "notices__status_idx";
  DROP INDEX "faqs__status_idx";
  DROP INDEX "popups__status_idx";
  DROP INDEX "banners__status_idx";
  ALTER TABLE "lawsuits" ALTER COLUMN "title" SET NOT NULL;
  ALTER TABLE "lawsuits" ALTER COLUMN "slug" SET NOT NULL;
  ALTER TABLE "lawsuits" ALTER COLUMN "category" SET NOT NULL;
  ALTER TABLE "lawsuits" ALTER COLUMN "recruitment_status" SET NOT NULL;
  ALTER TABLE "lawsuits" ALTER COLUMN "stage" SET NOT NULL;
  ALTER TABLE "lawsuits" ALTER COLUMN "publication_status" SET NOT NULL;
  ALTER TABLE "notices" ALTER COLUMN "title" SET NOT NULL;
  ALTER TABLE "notices" ALTER COLUMN "slug" SET NOT NULL;
  ALTER TABLE "notices" ALTER COLUMN "lawsuit_id" SET NOT NULL;
  ALTER TABLE "notices" ALTER COLUMN "publication_status" SET NOT NULL;
  ALTER TABLE "faqs" ALTER COLUMN "question" SET NOT NULL;
  ALTER TABLE "faqs" ALTER COLUMN "answer" SET NOT NULL;
  ALTER TABLE "faqs" ALTER COLUMN "sort_order" SET NOT NULL;
  ALTER TABLE "faqs" ALTER COLUMN "publication_status" SET NOT NULL;
  ALTER TABLE "popups" ALTER COLUMN "title" SET NOT NULL;
  ALTER TABLE "popups" ALTER COLUMN "start_at" SET NOT NULL;
  ALTER TABLE "popups" ALTER COLUMN "end_at" SET NOT NULL;
  ALTER TABLE "popups" ALTER COLUMN "publication_status" SET NOT NULL;
  ALTER TABLE "banners" ALTER COLUMN "title" SET NOT NULL;
  ALTER TABLE "banners" ALTER COLUMN "position" SET NOT NULL;
  ALTER TABLE "banners" ALTER COLUMN "sort_order" SET NOT NULL;
  ALTER TABLE "banners" ALTER COLUMN "publication_status" SET NOT NULL;
  ALTER TABLE "lawsuits" DROP COLUMN "_status";
  ALTER TABLE "notices" DROP COLUMN "_status";
  ALTER TABLE "faqs" DROP COLUMN "_status";
  ALTER TABLE "popups" DROP COLUMN "_status";
  ALTER TABLE "banners" DROP COLUMN "_status";
  DROP TYPE "public"."enum_lawsuits_status";
  DROP TYPE "public"."enum__lawsuits_v_version_category";
  DROP TYPE "public"."enum__lawsuits_v_version_recruitment_status";
  DROP TYPE "public"."enum__lawsuits_v_version_publication_status";
  DROP TYPE "public"."enum__lawsuits_v_version_status";
  DROP TYPE "public"."enum_notices_status";
  DROP TYPE "public"."enum__notices_v_version_publication_status";
  DROP TYPE "public"."enum__notices_v_version_status";
  DROP TYPE "public"."enum_faqs_status";
  DROP TYPE "public"."enum__faqs_v_version_publication_status";
  DROP TYPE "public"."enum__faqs_v_version_status";
  DROP TYPE "public"."enum_popups_status";
  DROP TYPE "public"."enum__popups_v_version_publication_status";
  DROP TYPE "public"."enum__popups_v_version_status";
  DROP TYPE "public"."enum_banners_status";
  DROP TYPE "public"."enum__banners_v_version_position";
  DROP TYPE "public"."enum__banners_v_version_publication_status";
  DROP TYPE "public"."enum__banners_v_version_status";`)
}
