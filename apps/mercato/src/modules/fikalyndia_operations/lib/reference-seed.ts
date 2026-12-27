import { createHash } from 'node:crypto'

type Scope = { tenantId: string; organizationId: string }
type ReferenceRow = Readonly<Record<string, unknown> & { code: string }>
type ReferenceList = { entityId: string; rows: readonly ReferenceRow[] }
export type ReferenceIdentity = Scope & { entityId: string; recordId: string }
export type ReferenceRecord = ReferenceIdentity & { values: Record<string, unknown> }

export function stableReferenceId(tenantId: string, organizationId: string, entityId: string, code: string): string {
  const hex = createHash('sha256').update(JSON.stringify([tenantId, organizationId, entityId, code])).digest('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

/**
 * For serial tenant initialization only. Never call concurrently with live writes.
 * A storage row, including a tombstone, means the reference has already been
 * initialized. A second seed must not reset edited fields or revive deleted rows.
 */
export async function seedMissingReferences(
  scope: Scope,
  lists: readonly ReferenceList[],
  storage: {
    exists: (record: ReferenceIdentity) => Promise<boolean>
    create: (record: ReferenceRecord) => Promise<void>
  },
): Promise<{ created: number; skipped: number }> {
  if (!scope.tenantId || !scope.organizationId) throw new Error('Reference seed requires tenant and organization')
  const seen = new Set<string>()
  const records: ReferenceRecord[] = []
  for (const { entityId, rows } of lists) {
    for (const row of rows) {
      if (!row.code.trim()) throw new Error('Reference code is required')
      const recordId = stableReferenceId(scope.tenantId, scope.organizationId, entityId, row.code)
      if (seen.has(recordId)) throw new Error('Duplicate reference code in seed')
      seen.add(recordId)
      const values = { ...row }
      // A quote-only product has no price; preserve the distinction from zero.
      if (values.price_eur === null) delete values.price_eur
      records.push({ ...scope, entityId, recordId, values })
    }
  }
  let created = 0
  let skipped = 0
  for (const record of records) {
    const { values, ...identity } = record
    if (await storage.exists(identity)) {
      skipped += 1
      continue
    }
    await storage.create({ ...identity, values })
    created += 1
  }
  return { created, skipped }
}
