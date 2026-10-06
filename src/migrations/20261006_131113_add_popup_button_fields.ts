import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "popups" ADD COLUMN "button_label" varchar DEFAULT '자세히 보기';
  ALTER TABLE "popups" ADD COLUMN "button_url" varchar;
  ALTER TABLE "popups" ADD COLUMN "is_active" boolean DEFAULT true;
  ALTER TABLE "popups" ADD COLUMN "sort_order" numeric DEFAULT 0;
  ALTER TABLE "_popups_v" ADD COLUMN "version_button_label" varchar DEFAULT '자세히 보기';
  ALTER TABLE "_popups_v" ADD COLUMN "version_button_url" varchar;
  ALTER TABLE "_popups_v" ADD COLUMN "version_is_active" boolean DEFAULT true;
  ALTER TABLE "_popups_v" ADD COLUMN "version_sort_order" numeric DEFAULT 0;
  CREATE INDEX "popups_is_active_idx" ON "popups" USING btree ("is_active");
  CREATE INDEX "popups_sort_order_idx" ON "popups" USING btree ("sort_order");
  CREATE INDEX "_popups_v_version_version_is_active_idx" ON "_popups_v" USING btree ("version_is_active");
  CREATE INDEX "_popups_v_version_version_sort_order_idx" ON "_popups_v" USING btree ("version_sort_order");`)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "popups_is_active_idx";
  DROP INDEX "popups_sort_order_idx";
  DROP INDEX "_popups_v_version_version_is_active_idx";
  DROP INDEX "_popups_v_version_version_sort_order_idx";
  ALTER TABLE "popups" DROP COLUMN "button_label";
  ALTER TABLE "popups" DROP COLUMN "button_url";
  ALTER TABLE "popups" DROP COLUMN "is_active";
  ALTER TABLE "popups" DROP COLUMN "sort_order";
  ALTER TABLE "_popups_v" DROP COLUMN "version_button_label";
  ALTER TABLE "_popups_v" DROP COLUMN "version_button_url";
  ALTER TABLE "_popups_v" DROP COLUMN "version_is_active";
  ALTER TABLE "_popups_v" DROP COLUMN "version_sort_order";`)
}
