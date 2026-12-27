import { createHash } from 'node:crypto'
import type { ModuleSetupConfig } from '@open-mercato/shared/modules/setup'
import type { DataEngine } from '@open-mercato/shared/lib/data/engine'
import { installCustomEntitiesFromModules } from '@open-mercato/core/modules/entities/lib/install-from-ce'
import { entities } from './ce'
import { productMaster, cropMaster } from './lib/master'

const entityIds = entities.map(e => e.id)
const recordGrants = entityIds.flatMap(id => [`entities.records.${id}.view`, `entities.records.${id}.manage`])
const viewGrants = entityIds.filter(id => id.endsWith(':product_reference') || id.endsWith(':crop_reference')).map(id => `entities.records.${id}.view`)

export function stableReferenceId(tenantId: string, organizationId: string, entityId: string, code: string): string {
  const hex = createHash('sha256').update(JSON.stringify([tenantId, organizationId, entityId, code])).digest('hex')
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-4${hex.slice(13,16)}-8${hex.slice(17,20)}-${hex.slice(20,32)}`
}

export const setup: ModuleSetupConfig = {
  defaultRoleFeatures: {
    superadmin: ['fikalyndia_operations.view', ...recordGrants],
    admin: ['fikalyndia_operations.view', ...recordGrants],
    employee: ['fikalyndia_operations.view', ...viewGrants],
  },
  async onTenantCreated({ em, tenantId }) {
    await installCustomEntitiesFromModules(em, null, { entityIds, tenantIds: [tenantId], includeGlobal: false })
  },
  async seedDefaults({ container, tenantId, organizationId }) {
    const dataEngine = container.resolve<DataEngine>('dataEngine')
    // Reference records only; no customers, orders, stock, actual lots, or release decisions.
    const lists = [
      { entityId: 'fikalyndia_operations:product_reference', rows: productMaster.map(({price_eur, ...row}) => ({...row, ...(price_eur === null ? {} : {price_eur})})) },
      { entityId: 'fikalyndia_operations:crop_reference', rows: cropMaster },
    ] as const
    for (const { entityId, rows } of lists) {
      for (const row of rows) {
        await dataEngine.createCustomEntityRecord({
          entityId, recordId: stableReferenceId(tenantId, organizationId, entityId, row.code), tenantId, organizationId, values: { ...row }, notify: false,
        })
      }
    }
  },
}

export default setup
