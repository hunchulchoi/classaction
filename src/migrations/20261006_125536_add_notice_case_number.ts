import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "notices" ALTER COLUMN "lawsuit_id" SET NOT NULL;
  ALTER TABLE "notices" ADD COLUMN "case_number" varchar;
  CREATE INDEX "notices_case_number_idx" ON "notices" USING btree ("case_number");`)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "notices_case_number_idx";
  ALTER TABLE "notices" ALTER COLUMN "lawsuit_id" DROP NOT NULL;
  ALTER TABLE "notices" DROP COLUMN "case_number";`)
}
