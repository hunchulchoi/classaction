import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "lawsuits" ADD COLUMN "deleted_by_id" integer;
  ALTER TABLE "notices" ADD COLUMN "deleted_by_id" integer;
  ALTER TABLE "faqs" ADD COLUMN "deleted_by_id" integer;
  ALTER TABLE "popups" ADD COLUMN "deleted_by_id" integer;
  ALTER TABLE "banners" ADD COLUMN "deleted_by_id" integer;
  ALTER TABLE "lawsuits" ADD CONSTRAINT "lawsuits_deleted_by_id_users_id_fk" FOREIGN KEY ("deleted_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notices" ADD CONSTRAINT "notices_deleted_by_id_users_id_fk" FOREIGN KEY ("deleted_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "faqs" ADD CONSTRAINT "faqs_deleted_by_id_users_id_fk" FOREIGN KEY ("deleted_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "popups" ADD CONSTRAINT "popups_deleted_by_id_users_id_fk" FOREIGN KEY ("deleted_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "banners" ADD CONSTRAINT "banners_deleted_by_id_users_id_fk" FOREIGN KEY ("deleted_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "lawsuits_deleted_by_idx" ON "lawsuits" USING btree ("deleted_by_id");
  CREATE INDEX "notices_deleted_by_idx" ON "notices" USING btree ("deleted_by_id");
  CREATE INDEX "faqs_deleted_by_idx" ON "faqs" USING btree ("deleted_by_id");
  CREATE INDEX "popups_deleted_by_idx" ON "popups" USING btree ("deleted_by_id");
  CREATE INDEX "banners_deleted_by_idx" ON "banners" USING btree ("deleted_by_id");`)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "lawsuits" DROP CONSTRAINT "lawsuits_deleted_by_id_users_id_fk";
  
  ALTER TABLE "notices" DROP CONSTRAINT "notices_deleted_by_id_users_id_fk";
  
  ALTER TABLE "faqs" DROP CONSTRAINT "faqs_deleted_by_id_users_id_fk";
  
  ALTER TABLE "popups" DROP CONSTRAINT "popups_deleted_by_id_users_id_fk";
  
  ALTER TABLE "banners" DROP CONSTRAINT "banners_deleted_by_id_users_id_fk";
  
  DROP INDEX "lawsuits_deleted_by_idx";
  DROP INDEX "notices_deleted_by_idx";
  DROP INDEX "faqs_deleted_by_idx";
  DROP INDEX "popups_deleted_by_idx";
  DROP INDEX "banners_deleted_by_idx";
  ALTER TABLE "lawsuits" DROP COLUMN "deleted_by_id";
  ALTER TABLE "notices" DROP COLUMN "deleted_by_id";
  ALTER TABLE "faqs" DROP COLUMN "deleted_by_id";
  ALTER TABLE "popups" DROP COLUMN "deleted_by_id";
  ALTER TABLE "banners" DROP COLUMN "deleted_by_id";`)
}
