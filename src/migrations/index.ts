import * as migration_20261006_064647 from './20261006_064647';
import * as migration_20261006_084906 from './20261006_084906';
import * as migration_20261006_100246 from './20261006_100246';
import * as migration_20261006_101241 from './20261006_101241';
import * as migration_20261006_123658_add_jobs_queue from './20261006_123658_add_jobs_queue';
import * as migration_20261006_124435_add_deleted_by from './20261006_124435_add_deleted_by';
import * as migration_20261006_125014_add_lawsuit_category_period from './20261006_125014_add_lawsuit_category_period';
import * as migration_20261006_125536_add_notice_case_number from './20261006_125536_add_notice_case_number';
import * as migration_20261006_125718_add_versions_and_locks from './20261006_125718_add_versions_and_locks';
import * as migration_20261006_130709_add_legal_footer_fields from './20261006_130709_add_legal_footer_fields';
import * as migration_20261006_131113_add_popup_button_fields from './20261006_131113_add_popup_button_fields';
import * as migration_20261006_132032_add_assignee from './20261006_132032_add_assignee';

export const migrations = [
  {
    up: migration_20261006_064647.up,
    down: migration_20261006_064647.down,
    name: '20261006_064647',
  },
  {
    up: migration_20261006_084906.up,
    down: migration_20261006_084906.down,
    name: '20261006_084906',
  },
  {
    up: migration_20261006_100246.up,
    down: migration_20261006_100246.down,
    name: '20261006_100246',
  },
  {
    up: migration_20261006_101241.up,
    down: migration_20261006_101241.down,
    name: '20261006_101241',
  },
  {
    up: migration_20261006_123658_add_jobs_queue.up,
    down: migration_20261006_123658_add_jobs_queue.down,
    name: '20261006_123658_add_jobs_queue',
  },
  {
    up: migration_20261006_124435_add_deleted_by.up,
    down: migration_20261006_124435_add_deleted_by.down,
    name: '20261006_124435_add_deleted_by',
  },
  {
    up: migration_20261006_125014_add_lawsuit_category_period.up,
    down: migration_20261006_125014_add_lawsuit_category_period.down,
    name: '20261006_125014_add_lawsuit_category_period',
  },
  {
    up: migration_20261006_125536_add_notice_case_number.up,
    down: migration_20261006_125536_add_notice_case_number.down,
    name: '20261006_125536_add_notice_case_number',
  },
  {
    up: migration_20261006_125718_add_versions_and_locks.up,
    down: migration_20261006_125718_add_versions_and_locks.down,
    name: '20261006_125718_add_versions_and_locks',
  },
  {
    up: migration_20261006_130709_add_legal_footer_fields.up,
    down: migration_20261006_130709_add_legal_footer_fields.down,
    name: '20261006_130709_add_legal_footer_fields',
  },
  {
    up: migration_20261006_131113_add_popup_button_fields.up,
    down: migration_20261006_131113_add_popup_button_fields.down,
    name: '20261006_131113_add_popup_button_fields',
  },
  {
    up: migration_20261006_132032_add_assignee.up,
    down: migration_20261006_132032_add_assignee.down,
    name: '20261006_132032_add_assignee'
  },
];
