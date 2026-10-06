import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "lawsuits" ADD COLUMN "assignee_id" integer;
  ALTER TABLE "_lawsuits_v" ADD COLUMN "version_assignee_id" integer;
  ALTER TABLE "notices" ADD COLUMN "assignee_id" integer;
  ALTER TABLE "_notices_v" ADD COLUMN "version_assignee_id" integer;
  ALTER TABLE "faqs" ADD COLUMN "assignee_id" integer;
  ALTER TABLE "_faqs_v" ADD COLUMN "version_assignee_id" integer;
  ALTER TABLE "lawsuits" ADD CONSTRAINT "lawsuits_assignee_id_users_id_fk" FOREIGN KEY ("assignee_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_lawsuits_v" ADD CONSTRAINT "_lawsuits_v_version_assignee_id_users_id_fk" FOREIGN KEY ("version_assignee_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notices" ADD CONSTRAINT "notices_assignee_id_users_id_fk" FOREIGN KEY ("assignee_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_notices_v" ADD CONSTRAINT "_notices_v_version_assignee_id_users_id_fk" FOREIGN KEY ("version_assignee_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "faqs" ADD CONSTRAINT "faqs_assignee_id_users_id_fk" FOREIGN KEY ("assignee_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_faqs_v" ADD CONSTRAINT "_faqs_v_version_assignee_id_users_id_fk" FOREIGN KEY ("version_assignee_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "lawsuits_assignee_idx" ON "lawsuits" USING btree ("assignee_id");
  CREATE INDEX "_lawsuits_v_version_version_assignee_idx" ON "_lawsuits_v" USING btree ("version_assignee_id");
  CREATE INDEX "notices_assignee_idx" ON "notices" USING btree ("assignee_id");
  CREATE INDEX "_notices_v_version_version_assignee_idx" ON "_notices_v" USING btree ("version_assignee_id");
  CREATE INDEX "faqs_assignee_idx" ON "faqs" USING btree ("assignee_id");
  CREATE INDEX "_faqs_v_version_version_assignee_idx" ON "_faqs_v" USING btree ("version_assignee_id");`)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "lawsuits" DROP CONSTRAINT "lawsuits_assignee_id_users_id_fk";
  
  ALTER TABLE "_lawsuits_v" DROP CONSTRAINT "_lawsuits_v_version_assignee_id_users_id_fk";
  
  ALTER TABLE "notices" DROP CONSTRAINT "notices_assignee_id_users_id_fk";
  
  ALTER TABLE "_notices_v" DROP CONSTRAINT "_notices_v_version_assignee_id_users_id_fk";
  
  ALTER TABLE "faqs" DROP CONSTRAINT "faqs_assignee_id_users_id_fk";
  
  ALTER TABLE "_faqs_v" DROP CONSTRAINT "_faqs_v_version_assignee_id_users_id_fk";
  
  DROP INDEX "lawsuits_assignee_idx";
  DROP INDEX "_lawsuits_v_version_version_assignee_idx";
  DROP INDEX "notices_assignee_idx";
  DROP INDEX "_notices_v_version_version_assignee_idx";
  DROP INDEX "faqs_assignee_idx";
  DROP INDEX "_faqs_v_version_version_assignee_idx";
  ALTER TABLE "lawsuits" DROP COLUMN "assignee_id";
  ALTER TABLE "_lawsuits_v" DROP COLUMN "version_assignee_id";
  ALTER TABLE "notices" DROP COLUMN "assignee_id";
  ALTER TABLE "_notices_v" DROP COLUMN "version_assignee_id";
  ALTER TABLE "faqs" DROP COLUMN "assignee_id";
  ALTER TABLE "_faqs_v" DROP COLUMN "version_assignee_id";`)
}
