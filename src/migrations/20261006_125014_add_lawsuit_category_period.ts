import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_lawsuits_category" AS ENUM('securities', 'derivative', 'consumer', 'privacy', 'etc');
  ALTER TABLE "lawsuits" ADD COLUMN "category" "enum_lawsuits_category" DEFAULT 'etc' NOT NULL;
  ALTER TABLE "lawsuits" ADD COLUMN "recruitment_start" timestamp(3) with time zone;
  CREATE INDEX "lawsuits_category_idx" ON "lawsuits" USING btree ("category");`)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "lawsuits_category_idx";
  ALTER TABLE "lawsuits" DROP COLUMN "category";
  ALTER TABLE "lawsuits" DROP COLUMN "recruitment_start";
  DROP TYPE "public"."enum_lawsuits_category";`)
}
