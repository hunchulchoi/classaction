import type { Config, Payload, SanitizedConfig } from 'payload'

/** Payload may spawn its type-generation CLI (which loads .env) even with onInit disabled. */
export function prepareReindexConfig(config: SanitizedConfig): void {
  const logger: Config['logger'] = { options: { level: 'silent' } }
  config.logger = logger as typeof config.logger
  config.typescript.autoGenerate = false
  config.jobs.autoRun = []
}

/** Must run before the first connection; getPayload is called with disableDBConnect=true. */
export function prepareReindexDatabase(db: Pick<Payload['db'], 'disableCreateDatabase' | 'extensions' | 'push' | 'prodMigrations' | 'poolOptions'>): void {
  db.disableCreateDatabase = true
  db.extensions = {}
  db.push = false
  db.prodMigrations = undefined
  db.poolOptions.options = `${db.poolOptions.options ?? ''} -c default_transaction_read_only=on`.trim()
}
